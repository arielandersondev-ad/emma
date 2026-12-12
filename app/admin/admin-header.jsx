import Link from "next/link";
import { signOut } from "./actions";

export function AdminHeader({ profile = false }) {
  return (
    <header>
      <div className="shell header admin-header">
        <Link className="brand" href="/">Emma</Link>
        <nav aria-label="Panel de Emma" className="admin-header-actions">
          <Link className="button secondary" href={profile ? "/admin" : "/admin/perfil"}>
            {profile ? "Catálogo" : "Mi perfil"}
          </Link>
          <form action={signOut}><button className="button secondary">Cerrar sesión</button></form>
        </nav>
      </div>
    </header>
  );
}
