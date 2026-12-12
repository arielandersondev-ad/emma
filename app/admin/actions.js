"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { findCategory, maxPhotoSize, photoTypes } from "../lib/categories";
import {
  isOwner, passwordSession, photoBucket, requireAdmin, revokeAuthSession, sessionCookie,
  storeAdminSession, supabaseFetch, supabaseJson, supabaseReady,
} from "../lib/supabase";

class FormError extends Error {}

function field(data, name, maxLength) {
  const value = data.get(name);
  if (typeof value !== "string" || value.trim().length > maxLength) {
    throw new FormError("Revisa la longitud de los campos.");
  }
  return value.trim();
}

export async function signIn(data) {
  if (!supabaseReady) return { error: "Primero hay que configurar Supabase." };

  try {
    const email = field(data, "email", 254);
    const password = data.get("password");
    if (!email || typeof password !== "string" || !password || password.length > 1024) {
      return { error: "Escribe tu correo y contraseña." };
    }
    const session = await passwordSession(email, password);
    if (!session.access_token || !await isOwner(session.access_token)) {
      return { error: "La cuenta no tiene acceso al panel." };
    }

    await storeAdminSession(session);
  } catch (error) {
    if (error.status === 400 || error.status === 401) return { error: "Revisa tu correo y contraseña." };
    if (error.status === 429) return { error: "Hubo varios intentos. Espera un momento y vuelve a intentar." };
    return { error: "No pudimos iniciar sesión. Intenta de nuevo." };
  }
  redirect("/admin");
}

export async function signOut() {
  const jar = await cookies();
  const token = jar.get(sessionCookie)?.value;
  if (token && supabaseReady) {
    await revokeAuthSession(token);
  }
  jar.delete(sessionCookie);
  redirect("/admin");
}

async function uploadPhoto(data, folder, token) {
  const file = data.get("photo");
  if (!(file instanceof File) || !file.size) return undefined;

  if (!Object.hasOwn(photoTypes, file.type)) throw new FormError("Elige una foto JPG, PNG o WebP.");
  const ext = photoTypes[file.type];
  if (file.size > maxPhotoSize) throw new FormError("La foto debe pesar como máximo 4 MB.");

  const start = Buffer.from(await file.slice(0, 12).arrayBuffer());
  const valid = {
    jpg: start.subarray(0, 3).toString("hex") === "ffd8ff",
    png: start.subarray(0, 8).toString("hex") === "89504e470d0a1a0a",
    webp: start.toString("ascii", 0, 4) === "RIFF" && start.toString("ascii", 8, 12) === "WEBP",
  };
  if (!valid[ext]) throw new FormError("El archivo no coincide con el formato de la foto.");

  const path = `${folder}/${randomUUID()}.${ext}`;
  const response = await supabaseFetch(`/storage/v1/object/${photoBucket}/${path}`, {
    method: "POST", token, headers: { "Content-Type": file.type }, body: file,
  });
  if (!response.ok) throw new FormError("No pudimos subir la foto. Intenta de nuevo.");
  return path;
}

function removePhoto(path, token) {
  return supabaseJson(`/storage/v1/object/${photoBucket}`, {
    method: "DELETE", token, body: { prefixes: [path] },
  }).catch((error) => console.error("No se pudo limpiar una foto de Emma", error.message));
}

async function saveRow(endpoint, { token, previous, image, body }) {
  let rows;
  try {
    rows = await supabaseJson(endpoint, {
      method: previous ? "PATCH" : "POST",
      token,
      headers: { Prefer: "return=representation" },
      body: { ...body, image_path: image },
    });
  } catch (error) {
    if (image && error.status >= 400 && error.status < 500) await removePhoto(image, token);
    throw error;
  }
  if (!rows.length) {
    if (image) await removePhoto(image, token);
    throw new FormError("Este registro cambió en otro dispositivo. Recarga el panel antes de guardarlo.");
  }
  if (image && previous?.image_path) await removePhoto(previous.image_path, token);
}

function refreshCatalog(category) {
  revalidatePath("/");
  revalidatePath(`/${category}`);
  revalidatePath("/admin");
}

async function existingRow(endpoint, data, token) {
  const [row] = await supabaseJson(endpoint, { token });
  if (!row || data.get("version") !== row.updated_at) {
    throw new FormError("Este registro cambió en otro dispositivo. Recarga el panel antes de guardarlo.");
  }
  return row;
}

export async function saveCategory(data) {
  const token = await requireAdmin();
  try {
    const category = findCategory(data.get("category"));
    if (!category) throw new FormError("Elige una sección.");
    const description = field(data, "description", 600);
    if (!description) throw new FormError("Escribe una descripción para la sección.");
    const endpoint = `/rest/v1/emma_categories?id=eq.${category.id}`;
    const previous = await existingRow(endpoint, data, token);
    const image = await uploadPhoto(data, "categorias", token);
    await saveRow(`${endpoint}&updated_at=eq.${encodeURIComponent(previous.updated_at)}`, {
      token, previous, image, body: { description },
    });
    refreshCatalog(category.id);
    return { message: "Cambios publicados en la sección." };
  } catch (error) {
    return { error: error instanceof FormError ? error.message : "No pudimos guardar la sección. Intenta de nuevo." };
  }
}

export async function saveProduct(data) {
  const token = await requireAdmin();
  try {
    const category = findCategory(data.get("category"));
    if (!category) throw new FormError("Elige una sección.");
    const id = data.get("id");
    if (id && (typeof id !== "string" || !/^[0-9a-f-]{36}$/.test(id))) throw new FormError("Producto inválido.");

    const name = field(data, "name", 120);
    const description = field(data, "description", 2000);
    const published = data.get("visibility") === "published";
    if (!name) throw new FormError("Escribe el nombre del producto.");
    if (published && !description) throw new FormError("Escribe una descripción antes de publicar.");

    const table = "/rest/v1/emma_products";
    const endpoint = id ? `${table}?id=eq.${id}&category_id=eq.${category.id}` : table;
    const previous = id ? await existingRow(endpoint, data, token) : null;
    const photo = data.get("photo");
    if (published && !previous?.image_path && !(photo instanceof File && photo.size)) {
      throw new FormError("Agrega una foto antes de publicar.");
    }
    const image = await uploadPhoto(data, "productos", token);
    const target = previous ? `${endpoint}&updated_at=eq.${encodeURIComponent(previous.updated_at)}` : endpoint;
    await saveRow(target, { token, previous, image, body: { name, description, category_id: category.id, published } });
    refreshCatalog(category.id);
    return { message: published ? "Producto publicado en el catálogo." : "Producto guardado como borrador." };
  } catch (error) {
    return { error: error instanceof FormError ? error.message : "No pudimos guardar el producto. Intenta de nuevo." };
  }
}
