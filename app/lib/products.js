export const productAttributes = {
  ropa: [
    { key: "talla", label: "Talla" },
    { key: "color", label: "Color" },
  ],
  perfumes: [
    { key: "marca", label: "Marca" },
    { key: "aroma", label: "Aroma" },
    { key: "volumen_ml", label: "Volumen", unit: "ml", type: "decimal" },
  ],
  salud: [
    { key: "marca", label: "Marca" },
    { key: "unidades_por_caja", label: "Unidades por caja", type: "integer" },
    { key: "gramos_por_unidad", label: "Gramos por unidad", unit: "g", type: "decimal" },
    { key: "propiedades", label: "Propiedades", type: "multiline", maxLength: 500 },
  ],
};

export const maxStockQuantity = 2_147_483_647;
export const maxPresentationAmount = 1_000_000;
export const maxPriceAmount = 9_999_999_999.99;

const numberFormat = new Intl.NumberFormat("es-BO", { maximumFractionDigits: 2 });

export function productDetails(product) {
  return productAttributes[product.category_id].flatMap(({ key, label, unit }) => {
    const value = product.attributes?.[key];
    if (value == null || value === "") return [];

    const formatted = typeof value === "number" ? numberFormat.format(value) : value;
    return [{ key, label, value: unit ? `${formatted} ${unit}` : formatted }];
  });
}

export function productPrice(amount) {
  return amount == null ? null : `Bs ${numberFormat.format(amount)}`;
}

export function productAvailability(quantity) {
  if (quantity == null) return "Cantidad por confirmar";
  if (quantity === 0) return "Agotado";
  return quantity === 1 ? "1 unidad disponible" : `${numberFormat.format(quantity)} unidades disponibles`;
}
