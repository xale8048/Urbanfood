"use client";

import { useState } from "react";
import { VendorAdminDTO } from "@/lib/rentals";

export type { VendorAdminDTO };

// Oeffentliche Felder + interne Stammdaten (Stammdaten: NUR Admin, nie oeffentlich)
const PUBLIC_FIELDS = [
  ["name", "Name *"],
  ["cuisine", "Küche / Region"],
  ["description", "Beschreibung"],
  ["email", "Öffentliche E-Mail"],
] as const;

const INTERNAL_FIELDS = [
  ["companyName", "Firma (intern)"],
  ["contactPerson", "Kontaktperson (intern)"],
  ["address", "Adresse (intern)"],
  ["phone", "Telefon (intern)"],
  ["billingEmail", "Rechnungs-E-Mail (intern)"],
] as const;

function VendorForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<VendorAdminDTO>;
  onSubmit: (body: Record<string, unknown>) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {};
    for (const [k] of [...PUBLIC_FIELDS, ...INTERNAL_FIELDS]) {
      body[k] = fd.get(k) || null;
    }
    if (!initial) body.createAccount = fd.get("createAccount") === "on";
    const ok = await onSubmit(body);
    if (!ok) setError("Speichern fehlgeschlagen.");
  }
  const renderField = ([k, label]: readonly [string, string]) => (
    <div key={k}>
      <label>{label}</label>
      {k === "description" || k === "address" ? (
        <textarea name={k} rows={2} defaultValue={(initial?.[k as keyof VendorAdminDTO] as string) ?? ""} />
      ) : (
        <input
          name={k}
          type={k === "email" || k === "billingEmail" ? "email" : "text"}
          defaultValue={(initial?.[k as keyof VendorAdminDTO] as string) ?? ""}
          required={k === "name"}
        />
      )}
    </div>
  );
  return (
    <form onSubmit={submit} style={{ maxWidth: "560px", margin: "10px 0 14px" }}>
      <h4 style={{ margin: "0 0 6px" }}>Öffentliche Daten</h4>
      {PUBLIC_FIELDS.map(renderField)}
      <h4 style={{ margin: "12px 0 6px" }}>Interne Stammdaten (nur Admin-Dashboard)</h4>
      {INTERNAL_FIELDS.map(renderField)}
      {!initial && (
        <label style={{ display: "flex", alignItems: "center", gap: 8, margin: "12px 0" }}>
          <input type="checkbox" name="createAccount" defaultChecked />
          Dashboard-Zugang erstellen & Begrüssungs-E-Mail senden
        </label>
      )}
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}
      <button type="submit">Speichern</button>
      <button type="button" style={{ marginLeft: "6px" }} onClick={onCancel}>Abbrechen</button>
    </form>
  );
}

export default function VendorsAdmin({
  vendors: initial,
}: {
  vendors: VendorAdminDTO[];
}) {
  const [vendors, setVendors] = useState(initial);
  const [showNew, setShowNew] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function patch(id: string, body: Record<string, unknown>) {
    const res = await fetch("/api/vendors-admin/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return false;
    const updated = await res.json();
    setVendors(vendors.map((v) => (v.id === id ? { ...v, ...updated } : v)));
    setEditId(null);
    setError("");
    return true;
  }

  async function create(body: Record<string, unknown>) {
    const res = await fetch("/api/vendors-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) return false;
    const created = await res.json();
    setVendors([...vendors, created]);
    setShowNew(false);
    setError(created.accessMailSent === false
      ? "Stand erstellt, aber die Begrüssungs-E-Mail konnte nicht gesendet werden."
      : "");
    return true;
  }

  async function sendAccess(id: string) {
    if (!confirm("Zugang erstellen / Passwort zurücksetzen und Begrüssungsmail senden?")) return;
    const res = await fetch(`/api/admin/vendors/${id}/send-access`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    alert(res.ok ? `Zugang an ${data.email} gesendet.` : (data.error || "Zugang senden fehlgeschlagen."));
  }

  return (
    <>
      <p style={{ color: "var(--muted, #8f867a)", fontSize: "0.9rem" }}>
        Standbetreiber erstellen und pflegen. Öffentliche Daten erscheinen auf der Website;
        Stammdaten (Firma, Adresse, Telefon, Rechnungs-E-Mail) sind intern und nur im Admin-Dashboard sichtbar.
      </p>
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}

      <button style={{ marginBottom: "10px" }} onClick={() => setShowNew(!showNew)}>
        {showNew ? "Abbrechen" : "Neuer Standbetreiber"}
      </button>
      {showNew && <VendorForm onSubmit={create} onCancel={() => setShowNew(false)} />}

      <table>
        <thead>
          <tr><th>Name</th><th>Küche</th><th>Firma (intern)</th><th>E-Mail</th><th>Aktiv</th><th></th></tr>
        </thead>
        <tbody>
          {vendors.map((v) => (
            <tr key={v.id}>
              <td><strong>{v.name}</strong></td>
              <td>{v.cuisine}</td>
              <td style={{ color: "#8f867a", fontSize: "0.9rem" }}>{v.companyName || "–"}</td>
              <td>{v.email || "–"}</td>
              <td>
                <input type="checkbox" checked={v.active} onChange={(e) => patch(v.id, { active: e.target.checked })} />
              </td>
              <td>
                <button onClick={() => setEditId(editId === v.id ? null : v.id)}>
                  {editId === v.id ? "Schliessen" : "Bearbeiten"}
                </button>
                <button className="ghost" style={{ marginLeft: "6px" }} onClick={() => sendAccess(v.id)}>
                  Zugang senden
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {vendors.filter((v) => editId === v.id).map((v) => (
        <VendorForm key={v.id} initial={v} onSubmit={(b) => patch(v.id, b)} onCancel={() => setEditId(null)} />
      ))}
    </>
  );
}
