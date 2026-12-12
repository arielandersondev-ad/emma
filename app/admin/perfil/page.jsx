import { requireAdminSession } from "../../lib/supabase";
import { ActionForm } from "../action-form";
import { AdminHeader } from "../admin-header";
import { changePassword, requestEmailChange, saveContactPhone, saveDisplayName } from "./actions";

export const metadata = { title: "Mi perfil · Emma", robots: { index: false, follow: false } };

export default async function Profile() {
  const { user } = await requireAdminSession();
  const { display_name: name, contact_phone: phone } = user.user_metadata ?? {};

  return (
    <>
      <AdminHeader profile />
      <main className="shell admin">
        <h1>Mi perfil</h1>
        <div className="profile-grid">
          <section className="admin-card" aria-labelledby="perfil-correo">
            <h2 id="perfil-correo">Correo</h2>
            <p className="profile-detail">Correo actual <strong>{user.email}</strong></p>
            <ActionForm action={requestEmailChange} resetAfterSave>
              <label>Correo nuevo<input type="email" name="email" autoComplete="email" required maxLength={254} /></label>
              <button className="button">Solicitar cambio de correo</button>
            </ActionForm>
          </section>

          <section className="admin-card" aria-labelledby="perfil-contrasena">
            <h2 id="perfil-contrasena">Contraseña</h2>
            <ActionForm action={changePassword} resetAfterSave>
              <label>Contraseña actual<input name="current_password" type="password" autoComplete="current-password" required maxLength={1024} /></label>
              <label>Contraseña nueva<input name="new_password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></label>
              <label>Repite la contraseña nueva<input name="confirm_password" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /></label>
              <button className="button">Cambiar contraseña</button>
            </ActionForm>
          </section>

          <section className="admin-card" aria-labelledby="perfil-nombre">
            <h2 id="perfil-nombre">Nombre visible</h2>
            <ActionForm action={saveDisplayName}>
              <label>Nombre para mostrar<input name="display_name" type="text" autoComplete="nickname" defaultValue={typeof name === "string" ? name : ""} required maxLength={100} /></label>
              <button className="button">Guardar nombre</button>
            </ActionForm>
          </section>

          <section className="admin-card" aria-labelledby="perfil-telefono">
            <h2 id="perfil-telefono">Teléfono</h2>
            <ActionForm action={saveContactPhone}>
              <label>Teléfono de contacto<input name="contact_phone" type="tel" autoComplete="tel" defaultValue={typeof phone === "string" ? phone : ""} maxLength={35} /></label>
              <button className="button">Guardar teléfono</button>
            </ActionForm>
          </section>
        </div>
      </main>
    </>
  );
}
