export const categories = [
  { id: "salud", label: "Salud", name: "Salud y bienestar", description: "Productos de cuidado personal para tu rutina diaria." },
  { id: "ropa", label: "Ropa", name: "Ropa", description: "Prendas para vestir a tu manera, del día a día a una ocasión especial." },
  { id: "perfumes", label: "Perfumes", name: "Perfumes", description: "Aromas para acompañarte cada día o regalar a alguien especial." },
];

export function findCategory(id) {
  return categories.find((category) => category.id === id);
}

export function photoUrl(path) {
  return `/foto/${path}`;
}

export const photoTypes = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const maxPhotoSize = 4 * 1024 * 1024;
