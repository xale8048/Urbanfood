"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Vendor = { id: string; name: string; cuisine: string; description: string; email: string; active: boolean };
type User = { id: string; email: string; role: "ADMIN" | "VENDOR" | "CUSTOMER"; vendorId: string | null; active: boolean };
type Result = { ok: boolean; data: { error?: string } };

export default function AdminManager({ vendors, users }: { vendors: Vendor[]; users: User[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function call(url: string, body: object, method = "POST"): Promise<Result> {
    setBusy(true); setMessage("");
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) setMessage(data.error ?? "Aktion fehlgeschlagen");
      else { setMessage("Gespeichert"); router.refresh(); }
      return { ok: res.ok, data };
    } catch {
      setMessage("Netzwerkfehler"); return { ok: false, data: {} };
    } finally { setBusy(false); }
  }

  async function createVendor(fd: FormData) {
    const result = await call("/api/admin/vendors", {
      name: fd.get("name"), cuisine: fd.get("cuisine"), description: fd.get("description"),
      email: fd.get("email"), active: true,
    });
    if (result.ok) (document.getElementById("vendor-create") as HTMLFormElement)?.reset();
  }

  async function createUser(fd: FormData) {
    const result = await call("/api/admin/users", {
      email: fd.get("email"), password: fd.get("password"), role: fd.get("role"),
      vendorId: fd.get("vendorId") || null, active: true,
    });
    if (result.ok) (document.getElementById("user-create") as HTMLFormElement)?.reset();
  }

  return (
    <div>
      {message && <p role="status"><strong>{message}</strong></p>}
      <section>
        <h2>Neuen Foodstand anlegen</h2>
        <form id="vendor-create" action={createVendor}>
          <label>Name *</label><input name="name" required maxLength={120} />
          <label>Küche *</label><input name="cuisine" required maxLength={120} />
          <label>Beschreibung</label><textarea name="description" rows={2} maxLength={2000} />
          <label>Betreiber-E-Mail (optional)</label><input name="email" type="email" />
          <button type="submit" disabled={busy}>Foodstand anlegen</button>
        </form>
      </section>

      <section>
        <h2>Foodstände ({vendors.length})</h2>
        {vendors.map((vendor) => (
          <details key={vendor.id} className="card" style={{ marginBottom: "0.8rem" }}>
            <summary><strong>{vendor.name}</strong> · {vendor.active ? "Aktiv" : "Deaktiviert"} · {vendor.email || "Keine E-Mail"}</summary>
            <form action={async (fd) => { await call(`/api/admin/vendors/${vendor.id}`, {
              name: fd.get("name"), cuisine: fd.get("cuisine"), description: fd.get("description"),
              email: fd.get("email"), active: fd.get("active") === "on",
            }, "PATCH"); }}>
              <label>Name *</label><input name="name" defaultValue={vendor.name} required />
              <label>Küche *</label><input name="cuisine" defaultValue={vendor.cuisine} required />
              <label>Beschreibung</label><textarea name="description" rows={2} defaultValue={vendor.description} />
              <label>Betreiber-E-Mail</label><input name="email" type="email" defaultValue={vendor.email} />
              <label><input name="active" type="checkbox" defaultChecked={vendor.active} style={{ width: "auto", marginRight: "0.5rem" }} />Aktiv</label>
              <button type="submit" disabled={busy}>Foodstand speichern</button>
            </form>
          </details>
        ))}
      </section>

      <section>
        <h2>Neuen Benutzer anlegen</h2>
        <form id="user-create" action={createUser}>
          <label>E-Mail *</label><input name="email" type="email" required autoComplete="off" />
          <label>Startpasswort * (mindestens 12 Zeichen)</label><input name="password" type="password" minLength={12} required autoComplete="new-password" />
          <label>Rolle</label><select name="role" defaultValue="VENDOR"><option value="VENDOR">Betreiber</option><option value="ADMIN">Admin</option><option value="CUSTOMER">Kunde</option></select>
          <label>Foodstand (bei Betreiber erforderlich)</label><select name="vendorId" defaultValue=""><option value="">Keine Zuordnung</option>{vendors.filter((v) => v.active).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
          <button type="submit" disabled={busy}>Benutzer anlegen</button>
        </form>
      </section>

      <section>
        <h2>Benutzer ({users.length})</h2>
        {users.map((user) => (
          <details key={user.id} className="card" style={{ marginBottom: "0.8rem" }}>
            <summary><strong>{user.email}</strong> · {user.role} · {user.active ? "Aktiv" : "Deaktiviert"}</summary>
            <form action={async (fd) => { await call(`/api/admin/users/${user.id}`, {
              role: fd.get("role"), vendorId: fd.get("vendorId") || null,
              active: fd.get("active") === "on", password: fd.get("password"),
            }, "PATCH"); }}>
              <label>Rolle</label><select name="role" defaultValue={user.role}><option value="VENDOR">Betreiber</option><option value="ADMIN">Admin</option><option value="CUSTOMER">Kunde</option></select>
              <label>Foodstand</label><select name="vendorId" defaultValue={user.vendorId ?? ""}><option value="">Keine Zuordnung</option>{vendors.filter((v) => v.active || v.id === user.vendorId).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
              <label>Neues Passwort (leer lassen oder mindestens 12 Zeichen)</label><input name="password" type="password" minLength={12} autoComplete="new-password" />
              <label><input name="active" type="checkbox" defaultChecked={user.active} style={{ width: "auto", marginRight: "0.5rem" }} />Aktiv</label>
              <button type="submit" disabled={busy}>Benutzer speichern / Passwort zurücksetzen</button>
            </form>
          </details>
        ))}
      </section>
    </div>
  );
}
