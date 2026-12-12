import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryPhoto, StoreHeader } from "../components/storefront";
import { findCategory, photoUrl } from "../lib/categories";
import { productsIn, storefrontCategories } from "../lib/supabase";

export async function generateMetadata({ params }) {
  const category = findCategory((await params).category);
  if (!category) notFound();
  return { title: `${category.name} · Emma` };
}

export default async function Catalog({ params }) {
  const id = (await params).category;
  if (!findCategory(id)) notFound();

  const [categories, products] = await Promise.all([storefrontCategories(), productsIn(id)]);
  const category = categories.find((item) => item.id === id);
  const phone = process.env.EMMA_WHATSAPP?.trim() ?? "";
  const hasContact = /^[1-9]\d{7,14}$/.test(phone);

  return (
    <>
      <StoreHeader active={id} />
      <main className="shell catalog">
        <Link className="back-link" href="/#colecciones">← Todas las colecciones</Link>
        <section className="catalog-hero" aria-labelledby="categoria-titulo">
          <div>
            <h1 id="categoria-titulo">{category.name}</h1>
            <p>{category.description}</p>
          </div>
          <CategoryPhoto category={category} />
        </section>
        <section className="collections" aria-labelledby="productos-titulo">
          <h2 id="productos-titulo">Productos</h2>
          {!products && <p>No pudimos cargar los productos. Vuelve a intentarlo más tarde.</p>}
          {products?.length === 0 && <p>Pronto encontrarás productos en esta colección.</p>}
          {products?.length > 0 && (
            <div className="grid">
              {products.map((product) => (
                <article className="category" key={product.id}>
                  <img className="product-photo" src={photoUrl(product.image_path)} alt={product.name} loading="lazy" />
                  <div className="category-copy">
                    <h3>{product.name}</h3>
                    <p className="description">{product.description}</p>
                    {hasContact && (
                      <a href={`https://wa.me/${phone}?text=${encodeURIComponent(`Hola, Emma. Quisiera consultar por ${product.name}.`)}`}>
                        Consultar por WhatsApp <span aria-hidden="true">↗</span>
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  );
}
