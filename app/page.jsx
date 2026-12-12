import Image from "next/image";
import Link from "next/link";
import { CategoryPhoto, StoreHeader } from "./components/storefront";
import { storefrontCategories } from "./lib/supabase";

export const dynamic = "force-dynamic";

export default async function Home() {
  const categories = await storefrontCategories();

  return (
    <>
      <StoreHeader home />
      <main className="shell">
        <section className="hero" aria-labelledby="bienvenida">
          <div className="hero-copy">
            <p className="eyebrow">Salud · Ropa · Perfumes</p>
            <h1 id="bienvenida">Bienestar y estilo <em>para cada día.</em></h1>
            <p>Encuentra productos para cuidarte, prendas que van contigo y fragancias para ti o para regalar.</p>
            <a className="button" href="#colecciones">Explorar colecciones <span aria-hidden="true">↘</span></a>
          </div>
          <div className="hero-photo">
            <Image
              src="/images/portada.png"
              alt="Girasoles y rosas rojas junto a un perfume y un tejido lila"
              fill
              sizes="(max-width: 760px) 92vw, 55vw"
              preload
            />
          </div>
        </section>
        <section className="collections" id="colecciones" aria-labelledby="colecciones-titulo">
          <h2 id="colecciones-titulo">Explora las colecciones</h2>
          <div className="grid">
            {categories.map((category) => (
              <article className="category" id={category.id} key={category.id}>
                <Link className="category-link" href={`/${category.id}`} aria-label={`Ver catálogo de ${category.name}`}>
                  <CategoryPhoto category={category} />
                  <div className="category-copy">
                    <h3>{category.name}</h3>
                    <p>{category.description}</p>
                    <span className="catalog-link">Ver catálogo <span aria-hidden="true">↗</span></span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>
        <figure className="verse">
          <blockquote>«Hagan todo con amor».</blockquote>
          <figcaption>1 Corintios 16:14</figcaption>
        </figure>
      </main>
      <footer className="shell footer">
        <a className="brand" href="#inicio">Emma</a>
        <a href="#inicio">Volver arriba ↑</a>
      </footer>
    </>
  );
}
