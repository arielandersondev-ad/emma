begin;

create function emma_private.valid_product_attributes(section_id text, details jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  detail record;
  allowed_keys text[];
begin
  if jsonb_typeof(details) is distinct from 'object' then
    return false;
  end if;

  allowed_keys := case section_id
    when 'ropa' then array['talla', 'color']
    when 'perfumes' then array['marca', 'aroma', 'volumen_ml']
    when 'salud' then array['marca', 'propiedades', 'unidades_por_caja', 'gramos_por_unidad']
    else array[]::text[]
  end;

  for detail in select key, value from jsonb_each(details) loop
    if not (detail.key = any(allowed_keys)) then
      return false;
    end if;

    case detail.key
      when 'unidades_por_caja', 'volumen_ml', 'gramos_por_unidad' then
        if jsonb_typeof(detail.value) <> 'number'
          or detail.value <= '0'::jsonb or detail.value > '1000000'::jsonb then
          return false;
        end if;
        if detail.key = 'unidades_por_caja' then
          if detail.value::text !~ '^[0-9]+$' then return false; end if;
        elsif detail.value::text !~ '^[0-9]+(\.[0-9]{1,2})?$' then
          return false;
        end if;
      else
        if jsonb_typeof(detail.value) <> 'string'
          or char_length(btrim(detail.value #>> '{}')) not between 1 and
            (case when detail.key = 'propiedades' then 500 else 120 end) then
          return false;
        end if;
    end case;
  end loop;

  return true;
end;
$$;

revoke all on function emma_private.valid_product_attributes(text, jsonb) from public, anon, authenticated;
grant execute on function emma_private.valid_product_attributes(text, jsonb) to authenticated, service_role;

alter table public.emma_products
  add column stock_quantity integer check (stock_quantity >= 0),
  add column price_amount numeric(12, 2) check (price_amount >= 0 and price_amount <> 'NaN'::numeric),
  add column price_currency text not null default 'BOB' check (price_currency = 'BOB'),
  add column attributes jsonb not null default '{}'::jsonb,
  add constraint emma_products_valid_attributes check (emma_private.valid_product_attributes(category_id, attributes)),
  drop constraint emma_products_check,
  add constraint emma_products_publishable_details check (
    not published or (image_path is not null and (description ~ '[^[:space:]]' or attributes <> '{}'::jsonb))
  );

-- Preserve published rows that existed before stock was introduced.
alter table public.emma_products
  add constraint emma_products_published_stock check (not published or stock_quantity is not null) not valid;

grant insert (stock_quantity, price_amount, attributes),
      update (stock_quantity, price_amount, attributes) on public.emma_products to authenticated;

commit;
