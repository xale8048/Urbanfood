"use client";

import { useState } from "react";
import { SupplierDTO } from "@/lib/rentals";

export type { SupplierDTO };

const FIELDS = [
  ["companyName", "Firma *"],
  ["contactPerson", "Kontaktperson"],
  ["email", "E-Mail"],
  ["phone", "Telefon"],
  ["address", "Adresse"],
  ["products", "Produktpalette"],
  ["notes", "Notizen"],
] as const;

function SupplierForm({
  initial,
  onSubmit,
  onCancel,
}: {
  initial?: Partial<SupplierDTO>;
  onSubmit: (body: Record<string, unknown>) => Promise<boolean>;
  onCancel: () => void;
}) {
  const [error, setError] = useState("");
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const body: Record<string, unknown> = {};
    for (const [k] of FIELDS) body[k] = fd.get(k) || null;
    const ok = await onSubmit(body);
    if (!ok) setError("Speichern fehlgeschlagen. Firma ist Pflicht, E-Mail-Format prüfen.");
  }
  return (
    <form onSubmit={submit} style={{ maxWidth: "560px", margin: "10px 0 14px" }}>
      {FIELDS.map(([k, label]) => (
        <div key={k}>
          <label>{label}</label>
          {k === "address" || k === "products" || k === "notes" ? (
            <textarea name={k} rows={2} defaultValue={(initial?.[k] as string) ?? ""} />
          ) : (
            <input name={k} type={k === "email" ? "email" : "text"} defaultValue={(initial?.[k] as string) ?? ""} required={k === "companyName"} />
          )}
        </div>
      ))}
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}
      <button type="submit">Speichern</button>
      <button type="button" style={{ marginLeft: "6px" }} onClick={onCancel}>Abbrechen</button>
    </form>
  );
}

export default function SupplierSection({
  suppliers: initial,
}: {
  suppliers: SupplierDTO[];
}) {
  const [suppliers, setSuppliers] = useState(initial);
  const [showNew, setShowNew] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function create(body: Record<string, unknown>) {
    const res = await fetch("/api/suppliers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      setSuppliers([...suppliers, await res.json()]);
      setShowNew(false);
      setError("");
      return true;
    }
    return false;
  }

  async function patch(id: string, body: Record<string, unknown>) {
    const res = await fetch("/api/suppliers/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const updated = await res.json();
      setSuppliers(suppliers.map((s) => (s.id === id ? { ...s, ...updated } : s)));
      setEditId(null);
      setError("");
      return true;
    }
    return false;
  }

  async function remove(id: string) {
    if (!window.confirm("Lieferant wirklich löschen?")) return;
    const res = await fetch("/api/suppliers/" + id, { method: "DELETE" });
    if (res.ok) setSuppliers(suppliers.filter((s) => s.id !== id));
    else setError("Löschen fehlgeschlagen.");
  }

  const short = (t: string | null, n = 40) => (t && t.length > n ? t.slice(0, n) + "…" : t);

  return (
    <>
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}

      <button style={{ marginBottom: "10px" }} onClick={() => setShowNew(!showNew)}>
        {showNew ? "Abbrechen" : "Neuer Lieferant"}
      </button>
      {showNew && <SupplierForm onSubmit={create} onCancel={() => setShowNew(false)} />}

      <table>
        <thead>
          <tr><th>Firma</th><th>Kontaktperson</th><th>Telefon</th><th>E-Mail</th><th>Produkte</th><th>Aktionen</th></tr>
        </thead>
        <tbody>
          {suppliers.map((s) => (
            <tr key={s.id}>
              <td><strong>{s.companyName}</strong></td>
              <td>{s.contactPerson || "–"}</td>
              <td>{s.phone || "–"}</td>
              <td>{s.email || "–"}</td>
              <td style={{ color: "#8f867a", fontSize: "0.9rem" }}>{short(s.products)}</td>
              <td>
                <button onClick={() => setEditId(editId === s.id ? null : s.id)}>
                  {editId === s.id ? "Schliessen" : "Bearbeiten"}
                </button>
                <button style={{ marginLeft: "6px" }} onClick={() => remove(s.id)}>Löschen</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {suppliers.length === 0 && <p style={{ color: "#8f867a" }}>Noch keine Lieferanten erfasst.</p>}

      {suppliers.filter((s) => editId === s.id).map((s) => (
        <SupplierForm key={s.id} initial={s} onSubmit={(b) => patch(s.id, b)} onCancel={() => setEditId(null)} />
      ))}
    </>
  );
}
