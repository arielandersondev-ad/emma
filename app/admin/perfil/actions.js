"use server";

import { revalidatePath } from "next/cache";
import { passwordSession, requireAdminSession, revokeAuthSession, storeAdminSession, supabaseJson } from "../../lib/supabase";

const authErrors = {
  current_password_mismatch: "La contraseña actual es incorrecta.",
  email_address_not_authorized: "Supabase no puede enviar a esa dirección. Revisa la configuración de correo del proyecto.",
  email_exists: "Ese correo ya está asociado a una cuenta.",
  user_already_exists: "Ese correo ya está asociado a una cuenta.",
  same_password: "Elige una contraseña distinta a la actual.",
  weak_password: "Elige una contraseña que cumpla los requisitos de seguridad del proyecto.",
};

async function updateAccount(token, body, message) {
  try {
    const user = await supabaseJson("/auth/v1/user", { method: "PUT", token, body });
    revalidatePath("/admin/perfil");
    if (body.email && user?.email?.toLowerCase() === body.email) return { message: "Correo actualizado." };
    return { message };
  } catch (error) {
    if (error.status === 429) return { error: "Hubo varios intentos. Espera un momento y vuelve a intentar." };
    return { error: Object.hasOwn(authErrors, error.code) ? authErrors[error.code] : "No pudimos guardar el cambio. Intenta de nuevo." };
  }
}

export async function saveDisplayName(data) {
  const { token } = await requireAdminSession();
  const name = data.get("display_name");
  if (typeof name !== "string" || !name.trim() || name.trim().length > 100) {
    return { error: "Escribe un nombre de hasta 100 caracteres." };
  }
  return updateAccount(token, { data: { display_name: name.trim() } }, "Nombre actualizado.");
}

export async function saveContactPhone(data) {
  const { token } = await requireAdminSession();
  const value = data.get("contact_phone");
  if (typeof value !== "string" || value.length > 35) return { error: "Revisa el número de teléfono." };
  const phone = value.trim().replace(/[ ().-]/g, "");
  if (value.trim() && !/^\+?\d{7,15}$/.test(phone)) {
    return { error: "Escribe un teléfono de 7 a 15 dígitos. Puedes incluir el código de país." };
  }
  return updateAccount(token, { data: { contact_phone: phone || null } }, phone ? "Teléfono actualizado." : "Teléfono eliminado.");
}

export async function requestEmailChange(data) {
  const { token, user } = await requireAdminSession();
  const value = data.get("email");
  const email = typeof value === "string" ? value.trim().toLowerCase() : "";
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+$/.test(email)) return { error: "Escribe un correo válido." };
  if (email === user.email?.toLowerCase()) return { error: "Ese es el correo actual de tu cuenta." };
  return updateAccount(token, { email }, "Sigue las instrucciones de confirmación que te envíe Supabase. Hasta entonces puedes entrar con tu correo actual.");
}

export async function changePassword(data) {
  const { user } = await requireAdminSession();
  const currentPassword = data.get("current_password");
  const password = data.get("new_password");
  if (typeof currentPassword !== "string" || !currentPassword || currentPassword.length > 1024) {
    return { error: "Escribe tu contraseña actual." };
  }
  if (typeof password !== "string" || password.length < 8) return { error: "La contraseña nueva debe tener al menos 8 caracteres." };
  if (Buffer.byteLength(password, "utf8") > 72) return { error: "La contraseña nueva es demasiado larga." };
  if (password !== data.get("confirm_password")) return { error: "Las contraseñas nuevas no coinciden." };
  if (password === currentPassword) return { error: authErrors.same_password };

  let session;
  try {
    session = await passwordSession(user.email, currentPassword);
  } catch (error) {
    if (error.code === "invalid_credentials") return { error: "La contraseña actual es incorrecta." };
    if (error.status === 429) return { error: "Hubo varios intentos. Espera un momento y vuelve a intentar." };
    return { error: "No pudimos verificar tu contraseña actual. Intenta de nuevo." };
  }

  const token = session.access_token;
  if (!token || session.user?.id !== user.id) {
    if (token) await revokeAuthSession(token);
    return { error: "No pudimos verificar tu cuenta." };
  }

  const outcome = await updateAccount(token, { password, current_password: currentPassword }, "Contraseña actualizada.");
  if (outcome.error) await revokeAuthSession(token);
  else await storeAdminSession(session);
  return outcome;
}
