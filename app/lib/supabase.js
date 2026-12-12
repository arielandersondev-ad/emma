import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { categories } from "./categories";

export const sessionCookie = "emma-session";
export const photoBucket = "emma-fotos";
const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || process.env.SUPABASE_URL?.trim();
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() || process.env.SUPABASE_PUBLISHABLE_KEY?.trim();
export const supabaseReady = Boolean(url && key);

export class SupabaseError extends Error {
  constructor(status, code, endpoint) {
    super(`Supabase respondió a ${endpoint} con HTTP ${status}${code ? ` (${code})` : ""}`);
    this.status = status;
    this.code = code;
  }
}

function reportSupabaseError(error) {
  const detail = error instanceof SupabaseError ? error.message : error.cause?.code ?? error.name;
  console.warn("No se pudo leer el catálogo de Emma", detail);
}

export function adminCatalogError(error) {
  reportSupabaseError(error);
  if (error.status === 404) {
    return "No encontramos el catálogo en Supabase. Revisa que la migración de Emma esté aplicada en el proyecto configurado y que su Data API esté activa.";
  }
  return "No pudimos cargar el catálogo. Revisa la conexión y la configuración de Supabase.";
}

export function supabaseFetch(path, { token, headers, ...options } = {}) {
  if (!supabaseReady) throw new Error("Supabase requiere configuración");

  const requestHeaders = new Headers(headers);
  requestHeaders.set("apikey", key);
  if (token) requestHeaders.set("Authorization", `Bearer ${token}`);
  if (path.startsWith("/rest/v1/")) {
    const method = options.method ?? "GET";
    requestHeaders.set(method === "GET" || method === "HEAD" ? "Accept-Profile" : "Content-Profile", "public");
  }

  return fetch(`${url.replace(/\/$/, "")}${path}`, {
    ...options,
    headers: requestHeaders,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
}

export async function supabaseJson(path, { body, headers, ...options } = {}) {
  const requestHeaders = new Headers(headers);
  if (body !== undefined) requestHeaders.set("Content-Type", "application/json");

  const response = await supabaseFetch(path, {
    ...options,
    headers: requestHeaders,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    const code = typeof error?.code === "string" && /^[a-z0-9_-]{1,64}$/i.test(error.code) ? error.code : null;
    throw new SupabaseError(response.status, code, path.split("?", 1)[0]);
  }
  if (response.status !== 204) return response.json();
}

export function passwordSession(email, password) {
  return supabaseJson("/auth/v1/token?grant_type=password", { method: "POST", body: { email, password } });
}

export async function storeAdminSession(session) {
  (await cookies()).set(sessionCookie, session.access_token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: session.expires_in,
  });
}

export async function revokeAuthSession(token) {
  await supabaseFetch("/auth/v1/logout?scope=local", { method: "POST", token }).catch(() => {});
}

async function ownerForToken(token) {
  try {
    const user = await supabaseJson("/auth/v1/user", { token });
    const allowed = await supabaseJson("/rest/v1/rpc/emma_is_admin", { method: "POST", body: {}, token });
    return allowed === true ? user : null;
  } catch (error) {
    if (error.status === 401 || error.status === 403) return null;
    throw error;
  }
}

export async function isOwner(token) {
  return Boolean(await ownerForToken(token));
}

async function adminSession() {
  if (!supabaseReady) return null;
  const token = (await cookies()).get(sessionCookie)?.value;
  if (!token) return null;
  const user = await ownerForToken(token);
  return user ? { token, user } : null;
}

export async function adminToken() {
  return (await adminSession())?.token ?? null;
}

export async function requireAdminSession() {
  const session = await adminSession();
  if (!session) redirect("/admin");
  return session;
}

export async function requireAdmin() {
  return (await requireAdminSession()).token;
}

export async function storefrontCategories({ allowFallback = true } = {}) {
  if (!supabaseReady) return categories;
  try {
    const rows = await supabaseJson("/rest/v1/emma_categories?select=id,description,image_path,updated_at");
    return categories.map((category) => ({ ...category, ...rows.find((row) => row.id === category.id) }));
  } catch (error) {
    if (!allowFallback) throw error;
    reportSupabaseError(error);
    return categories;
  }
}

export async function productsIn(category, token) {
  if (!supabaseReady) return [];
  const visibility = token ? "" : "&published=eq.true";
  try {
    return await supabaseJson(`/rest/v1/emma_products?category_id=eq.${category}&order=created_at.desc${visibility}`, { token });
  } catch (error) {
    if (token) throw error;
    reportSupabaseError(error);
    return null;
  }
}
