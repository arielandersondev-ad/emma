import Link from "next/link";
import { notFound } from "next/navigation";
import { CategoryPhoto, StoreHeader } from "../components/storefront";
import { ProductCatalog } from "../components/product-catalog";
import { WhatsAppLink } from "../components/whatsapp-link";
import { findCategory } from "../lib/categories";
import { productsIn, storefrontCategories } from "../lib/supabase";
import { catalogMessage, whatsappNumber } from "../lib/whatsapp";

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
  const number = whatsappNumber();

  return (
    <>
      <StoreHeader active={id} />
      <main className="shell catalog">
        <Link className="back-link" href="/#colecciones">← Todas las colecciones</Link>
        <section className="catalog-hero" aria-labelledby="categoria-titulo">
          <div>
            <h1 id="categoria-titulo">{category.name}</h1>
            <p>{category.description}</p>
            <WhatsAppLink number={number} message={catalogMessage(category.name)} showNumber />
          </div>
          <CategoryPhoto category={category} />
        </section>
        <section className="collections" aria-labelledby="productos-titulo">
          <h2 id="productos-titulo">Productos</h2>
          {!products && <p>No pudimos cargar los productos. Vuelve a intentarlo más tarde.</p>}
          {products?.length === 0 && <p>Pronto encontrarás productos en esta colección.</p>}
          {products?.length > 0 && <ProductCatalog products={products} number={number} />}
        </section>
      </main>
    </>
  );
}
