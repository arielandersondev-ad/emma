import Link from "next/link";
import { categories, photoUrl } from "../lib/categories";

export function StoreHeader({ active, home = false }) {
  return (
    <header id={home ? "inicio" : undefined}>
      <div className="shell header">
        <Link className="brand" href="/">Emma</Link>
        <nav aria-label="Categorías">
          {categories.map(({ id, label }) => (
            <Link key={id} href={`/${id}`} aria-current={active === id ? "page" : undefined}>{label}</Link>
          ))}
        </nav>
      </div>
    </header>
  );
}

export function CategoryPhoto({ category }) {
  return (
    <div className={`category-photo ${category.id}`} aria-hidden="true">
      {category.image_path && <img src={photoUrl(category.image_path)} alt="" />}
    </div>
  );
}
