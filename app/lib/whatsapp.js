import { productDetails, productPrice } from "./products";

export function whatsappNumber(value = process.env.EMMA_WHATSAPP) {
  const digits = (value ?? "").trim().replace(/^\+/, "").replace(/[\s().-]/g, "");
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : null;
}

export function whatsappUrl(number, message) {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function catalogMessage(category) {
  const collection = category ? ` tu catálogo de *${category}*` : " tus colecciones";
  return `Hola, Emma 👋\n\nMe gustaría recibir información sobre${collection}. ¿Podrías decirme qué productos tienes disponibles?\n\n¡Gracias!`;
}

export function productMessage(product) {
  const name = product.name.replace(/\s+/g, " ");
  const details = productDetails(product)
    .filter(({ key }) => key !== "propiedades")
    .map(({ label, value }) => `• ${label}: ${value.replace(/\s+/g, " ")}`);
  const price = productPrice(product.price_amount);
  if (price) details.push(`• Precio: ${price}`);

  const question = product.stock_quantity === 0
    ? "¿Cuándo volverá a estar disponible?"
    : "¿Sigue disponible? Me gustaría solicitarlo.";
  const summary = details.length ? `\n\n${details.join("\n")}` : "";
  return `Hola, Emma 👋\n\nMe interesa *${name}*.${summary}\n\n${question} ¡Gracias!`;
}
