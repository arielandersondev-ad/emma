begin;

create schema if not exists emma_private;
revoke all on schema emma_private from public, anon, authenticated;

create table emma_private.owner_account (
  singleton boolean primary key default true check (singleton),
  user_id uuid not null references auth.users (id) on delete cascade
);

create function public.emma_is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from emma_private.owner_account where user_id = (select auth.uid())
  );
$$;

revoke all on function public.emma_is_admin() from public, anon, authenticated;
grant execute on function public.emma_is_admin() to authenticated;

create table public.emma_categories (
  id text primary key check (id in ('salud', 'ropa', 'perfumes')),
  description text not null check (char_length(btrim(description)) between 1 and 600),
  image_path text check (image_path ~ '^categorias/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  updated_at timestamptz not null default now()
);

create table public.emma_products (
  id uuid primary key default gen_random_uuid(),
  category_id text not null references public.emma_categories (id),
  name text not null check (char_length(btrim(name)) between 1 and 120),
  description text not null default '' check (char_length(description) <= 2000),
  image_path text check (image_path ~ '^productos/[0-9a-f-]{36}\.(jpg|png|webp)$'),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (not published or (image_path is not null and length(btrim(description)) > 0))
);

create index emma_products_by_category on public.emma_products (category_id, created_at desc);
create index emma_products_by_image on public.emma_products (image_path) where image_path is not null;

create function emma_private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger emma_categories_updated before update on public.emma_categories
for each row execute function emma_private.set_updated_at();

create trigger emma_products_updated before update on public.emma_products
for each row execute function emma_private.set_updated_at();

insert into public.emma_categories (id, description) values
  ('salud', 'Productos de cuidado personal para tu rutina diaria.'),
  ('ropa', 'Prendas para vestir a tu manera, del día a día a una ocasión especial.'),
  ('perfumes', 'Aromas para acompañarte cada día o regalar a alguien especial.');

alter table public.emma_categories enable row level security;
alter table public.emma_products enable row level security;

revoke all on public.emma_categories, public.emma_products from public, anon, authenticated;
grant select on public.emma_categories, public.emma_products to anon, authenticated;
grant update (description, image_path) on public.emma_categories to authenticated;
grant insert (category_id, name, description, image_path, published),
      update (category_id, name, description, image_path, published) on public.emma_products to authenticated;

create policy "Leer secciones de Emma" on public.emma_categories
for select to anon, authenticated using (true);

create policy "Emma edita sus secciones" on public.emma_categories
for update to authenticated using ((select public.emma_is_admin())) with check ((select public.emma_is_admin()));

create policy "Leer productos publicados de Emma" on public.emma_products
for select to anon, authenticated using (published);

create policy "Emma lee sus productos" on public.emma_products
for select to authenticated using ((select public.emma_is_admin()));

create policy "Emma agrega sus productos" on public.emma_products
for insert to authenticated with check ((select public.emma_is_admin()));

create policy "Emma edita sus productos" on public.emma_products
for update to authenticated using ((select public.emma_is_admin())) with check ((select public.emma_is_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('emma-fotos', 'emma-fotos', false, 4194304, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Leer fotos publicadas de Emma" on storage.objects
for select to anon, authenticated using (
  bucket_id = 'emma-fotos' and (
    exists (select 1 from public.emma_categories where image_path = storage.objects.name)
    or exists (select 1 from public.emma_products where published and image_path = storage.objects.name)
  )
);

create policy "Emma lee sus fotos" on storage.objects
for select to authenticated using (bucket_id = 'emma-fotos' and (select public.emma_is_admin()));

create policy "Emma sube sus fotos" on storage.objects
for insert to authenticated with check (
  bucket_id = 'emma-fotos' and (select public.emma_is_admin())
  and name ~ '^(categorias|productos)/[0-9a-f-]{36}\.(jpg|png|webp)$'
);

create policy "Emma elimina fotos sin uso" on storage.objects
for delete to authenticated using (
  bucket_id = 'emma-fotos' and (select public.emma_is_admin())
  and not exists (select 1 from public.emma_categories where image_path = storage.objects.name)
  and not exists (select 1 from public.emma_products where image_path = storage.objects.name)
);

commit;
