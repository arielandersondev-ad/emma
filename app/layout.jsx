import "./globals.css";

export const metadata = {
  title: "Emma · Salud, ropa y perfumes",
  description: "Descubre las colecciones de salud y bienestar, ropa y perfumes de Emma.",
};

export default function Layout({ children }) {
  return <html lang="es"><body>{children}</body></html>;
}
