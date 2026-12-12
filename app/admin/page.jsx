import Link from "next/link";
import { CategoryPhoto } from "../components/storefront";
import { categories, findCategory, photoUrl } from "../lib/categories";
import { maxPresentationAmount, maxStockQuantity, productAttributes } from "../lib/products";
import { adminCatalogError, adminToken, productsIn, storefrontCategories, supabaseReady } from "../lib/supabase";
import { saveCategory, saveProduct, signIn } from "./actions";
import { ActionForm } from "./action-form";
import { AdminHeader } from "./admin-header";

export const metadata = { title: "Panel de Emma", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

function PhotoField({ label }) {
  return <label>{label}<input type="file" name="photo" accept="image/*" /></label>;
}

function ProductAttributeFields({ category, attributes }) {
  return productAttributes[category].map(({ key, label, unit, type, maxLength }) => {
    const name = `attribute_${key}`;
    const value = attributes?.[key] ?? "";
    const numeric = type === "integer" || type === "decimal";

    return (
      <label key={key}>
        {unit ? `${label} (${unit})` : label}
        {type === "multiline" ? (
          <textarea name={name} rows={3} maxLength={maxLength} defaultValue={value} />
        ) : numeric ? (
          <input type="number" name={name} min={type === "integer" ? 1 : 0.01} max={maxPresentationAmount} step={type === "integer" ? 1 : 0.01} defaultValue={value} />
        ) : (
          <input name={name} type="text" maxLength={120} defaultValue={value} />
        )}
      </label>
    );
  });
}

function ProductForm({ category, product }) {
  return (
    <ActionForm action={saveProduct} resetAfterSave={!product}>
      <input type="hidden" name="category" value={category.id} />
      {product && <input type="hidden" name="id" value={product.id} />}
      {product && <input type="hidden" name="version" value={product.updated_at} />}
      <label>Nombre<input type="text" name="name" required maxLength={120} defaultValue={product?.name} /></label>
      {product?.image_path && <img className="admin-photo" alt={product.name} src={photoUrl(product.image_path)} />}
      <PhotoField label={product?.image_path ? "Cambiar foto" : "Foto"} />
      <div className="admin-product-fields">
        <label>Unidades disponibles<input type="number" name="stock_quantity" min="0" max={maxStockQuantity} step="1" defaultValue={product?.stock_quantity ?? ""} /></label>
        <label>Precio (Bs)<input type="text" inputMode="decimal" name="price_amount" maxLength={13} defaultValue={product?.price_amount ?? ""} /></label>
      </div>
      <div className="admin-product-fields">
        <ProductAttributeFields category={category.id} attributes={product?.attributes} />
      </div>
      <label>Descripción y observaciones<textarea name="description" rows={5} maxLength={2000} defaultValue={product?.description} /></label>
      <div className="admin-actions">
        <button className="button secondary" name="visibility" value="draft">{product?.published ? "Pasar a borrador" : "Guardar borrador"}</button>
        <button className="button" name="visibility" value="published">{product?.published ? "Guardar cambios" : "Publicar"}</button>
      </div>
    </ActionForm>
  );
}

function AdminIntro({ children }) {
  return (
    <main className="shell admin admin-login">
      <Link className="brand" href="/">Emma</Link>
      <h1>Panel de Emma</h1>
      {children}
    </main>
  );
}

export default async function Admin({ searchParams }) {
  if (!supabaseReady) {
    return <AdminIntro><p>El panel estará disponible cuando se conecte Supabase.</p></AdminIntro>;
  }

  const selected = findCategory((await searchParams).seccion) ?? categories.at(-1);
  let token;
  let storedCategories;
  let products;
  try {
    [token, storedCategories] = await Promise.all([adminToken(), storefrontCategories({ allowFallback: false })]);
    if (token) products = await productsIn(selected.id, token);
  } catch (error) {
    return <AdminIntro><p>{adminCatalogError(error)}</p></AdminIntro>;
  }

  if (!token) {
    return (
      <AdminIntro>
        <ActionForm action={signIn}>
          <label>Correo<input type="email" name="email" autoComplete="username" required maxLength={254} /></label>
          <label>Contraseña<input type="password" name="password" autoComplete="current-password" required maxLength={1024} /></label>
          <button className="button">Iniciar sesión</button>
        </ActionForm>
      </AdminIntro>
    );
  }

  const category = storedCategories.find((item) => item.id === selected.id);

  return (
    <>
      <AdminHeader />
      <main className="shell admin">
        <h1>Panel de Emma</h1>
        <nav className="admin-tabs" aria-label="Secciones del catálogo">
          {[...categories].reverse().map(({ id, name }) => (
            <Link key={id} href={`/admin?seccion=${id}`} aria-current={id === category.id ? "page" : undefined}>{name}</Link>
          ))}
        </nav>
        <div className="admin-columns" key={category.id}>
          <section className="admin-card" aria-labelledby="editar-seccion">
            <h2 id="editar-seccion">{category.name}</h2>
            <p><Link className="back-link" href={`/${category.id}`}>Ver catálogo ↗</Link></p>
            <CategoryPhoto category={category} />
            <ActionForm action={saveCategory}>
              <input type="hidden" name="category" value={category.id} />
              <input type="hidden" name="version" value={category.updated_at ?? ""} />
              <PhotoField label="Cambiar foto de la sección" />
              <label>Descripción<textarea name="description" rows={4} defaultValue={category.description} required maxLength={600} /></label>
              <button className="button">Publicar sección</button>
            </ActionForm>
          </section>
          <div className="admin-products">
            <section className="admin-card" aria-labelledby="nuevo-producto">
              <h2 id="nuevo-producto">Agregar producto</h2>
              <ProductForm category={category} />
            </section>
            <section className="admin-card" aria-labelledby="productos">
              <h2 id="productos">Productos</h2>
              {products.length === 0 && <p>Todavía no hay productos en esta sección.</p>}
              {products.map((product) => (
                <details className="product-editor" key={product.id}>
                  <summary><span>{product.name}</span><span className="product-status">{product.published ? "Publicado" : "Borrador"}</span></summary>
                  <ProductForm category={category} product={product} />
                </details>
              ))}
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
