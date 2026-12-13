"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { MenuItemDTO } from "@/lib/menu";

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Wartet auf Freigabe",
  PUBLISHED: "Live",
  REJECTED: "Abgelehnt",
};

const STATUS_COLORS: Record<string, string> = {
  PENDING: "#ffb347",
  PUBLISHED: "#7bc97b",
  REJECTED: "#ff8a8a",
};

const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);
const mValue = (value: FormDataEntryValue | null) => value === "on";

export default function MenuManager({ role, items }: { role: "VENDOR" | "ADMIN"; items: MenuItemDTO[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  async function call(url: string, method: string, body?: object) {
    setBusy(true);
    setMsg("");
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMsg("Fehler: " + (data.error ?? res.status));
      return false;
    }
    setMsg(
      data.mailSent === false
        ? "Gespeichert – Admin-Benachrichtigung als Entwurf in der Konsole"
        : "OK"
    );
    router.refresh();
    return true;
  }

  async function createItem(fd: FormData) {
    const ok = await call("/api/menu", "POST", {
      name: fd.get("name"),
      description: fd.get("description"),
      category: fd.get("category"),
      priceCents: Math.round(parseFloat(String(fd.get("price") || "0")) * 100),
      allergens: fd.get("allergens"),
      sortOrder: Number(fd.get("sortOrder") || 0),
      available: true,
    });
    if (ok) (document.getElementById("menu-create-form") as HTMLFormElement)?.reset();
  }

  async function updateItem(id: string, fd: FormData) {
    const ok = await call(`/api/menu/${id}`, "PATCH", {
      name: fd.get("name"),
      description: fd.get("description"),
      category: fd.get("category"),
      priceCents: Math.round(parseFloat(String(fd.get("price") || "0")) * 100),
      allergens: fd.get("allergens"),
      sortOrder: Number(fd.get("sortOrder") || 0),
      available: mValue(fd.get("available")),
    });
    if (ok) setEditingId(null);
  }

  async function toggleAvailable(id: string, available: boolean) {
    await call(`/api/menu/${id}`, "PATCH", { available });
  }

  async function setStatus(id: string, status: "PUBLISHED" | "REJECTED") {
    await call(`/api/menu/${id}`, "PATCH", { status });
  }

  async function remove(id: string) {
    if (!confirm("Angebot wirklich loeschen?")) return;
    await call(`/api/menu/${id}`, "DELETE");
  }

  const badge = (s: string) => (
    <span style={{ color: STATUS_COLORS[s], fontSize: "0.85rem", fontWeight: 600 }}>
      {STATUS_LABELS[s]}
    </span>
  );

  const inputStyle = { padding: "0.4rem" } as const;

  // ---------- ADMIN: Freigabe-Liste ----------
  if (role === "ADMIN") {
    if (items.length === 0) {
      return <p style={{ color: "#8f867a" }}>Keine Angebote warten auf Freigabe.</p>;
    }
    return (
      <div>
        <table>
          <thead>
            <tr><th>Foodstand</th><th>Angebot</th><th>Kategorie</th><th>Preis</th><th>Aktion</th></tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id}>
                <td>{m.vendorName}</td>
                <td>
                  <strong>{m.name}</strong>
                  {m.description && <div style={{ fontSize: "0.85rem", color: "#8f867a" }}>{m.description}</div>}
                  {m.allergens && <div style={{ fontSize: "0.85rem" }}>Allergene: {m.allergens}</div>}
                  <div style={{ fontSize: "0.85rem" }}>{m.available ? "Verfügbar" : "Nicht verfügbar"} · Reihenfolge {m.sortOrder}</div>
                </td>
                <td>{m.category || "-"}</td>
                <td>{chf(m.priceCents)}</td>
                <td style={{ whiteSpace: "nowrap" }}>
                  <button onClick={() => setStatus(m.id, "PUBLISHED")} disabled={busy} style={{ marginRight: "0.4rem" }}>
                    Live schalten
                  </button>
                  <button onClick={() => setStatus(m.id, "REJECTED")} disabled={busy}>
                    Ablehnen
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {msg && <p style={{ color: "#8f867a" }}>{msg}</p>}
      </div>
    );
  }

  // ---------- VENDOR: eigene Angebote verwalten ----------
  return (
    <div>
      <h3>Neues Angebot</h3>
      <form id="menu-create-form" action={createItem} style={{ marginTop: "0.5rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.8rem" }}>
          <div>
            <label>Name *</label>
            <input name="name" required style={inputStyle} placeholder="z. B. Pad Thai Box" />
          </div>
          <div>
            <label>Preis (CHF)</label>
            <input name="price" type="number" step="0.05" min="0" style={inputStyle} placeholder="14.50" />
          </div>
        </div>
        <label>Kategorie</label>
        <input name="category" style={inputStyle} placeholder="z. B. Hauptgang, Vegan, Dessert" />
        <label>Beschreibung</label>
        <textarea name="description" rows={2} style={inputStyle} placeholder="Kurzbeschreibung fuer die Website" />
        <label>Allergene</label>
        <input name="allergens" style={inputStyle} placeholder="z. B. Gluten, Soja, Erdnüsse" />
        <label>Sortierreihenfolge (kleinere Zahl zuerst)</label>
        <input name="sortOrder" type="number" defaultValue={0} style={inputStyle} />
        <button type="submit" disabled={busy}>Angebot einreichen</button>
      </form>

      <h3 style={{ marginTop: "2rem" }}>Meine Angebote ({items.length})</h3>
      {items.length === 0 ? (
        <p style={{ color: "#8f867a" }}>Noch keine Angebote erfasst.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Angebot</th><th>Kategorie</th><th>Preis</th><th>Status</th><th>Aktion</th></tr>
          </thead>
          <tbody>
            {items.map((m) => (
              <tr key={m.id}>
                <td>
                  {editingId === m.id ? (
                    <form action={(fd) => updateItem(m.id, fd)} style={{ gap: "0.4rem", marginTop: 0 }}>
                      <input name="name" defaultValue={m.name ?? ""} required style={inputStyle} />
                      <input name="category" defaultValue={m.category} placeholder="Kategorie" style={inputStyle} />
                      <input name="price" type="number" step="0.05" min="0"
                        defaultValue={(m.priceCents / 100).toFixed(2)} style={inputStyle} />
                      <textarea name="description" rows={2} defaultValue={m.description} style={inputStyle} />
                      <input name="allergens" defaultValue={m.allergens} placeholder="Allergene" style={inputStyle} />
                      <input name="sortOrder" type="number" defaultValue={m.sortOrder} style={inputStyle} />
                      <label><input name="available" type="checkbox" defaultChecked={m.available} style={{ width: "auto" }} /> Verfügbar</label>
                      <div style={{ display: "flex", gap: "0.4rem" }}>
                        <button type="submit" disabled={busy}>Speichern</button>
                        <button type="button" onClick={() => setEditingId(null)} disabled={busy}>
                          Abbrechen
                        </button>
                      </div>
                    </form>
                  ) : (
                    <>
                      <strong>{m.name}</strong>
                      {m.description && <div style={{ fontSize: "0.85rem", color: "#8f867a" }}>{m.description}</div>}
                      {m.allergens && <div style={{ fontSize: "0.85rem" }}>Allergene: {m.allergens}</div>}
                      <div style={{ fontSize: "0.85rem" }}>{m.available ? "Verfügbar" : "Nicht verfügbar"} · Reihenfolge {m.sortOrder}</div>
                    </>
                  )}
                </td>
                <td>{m.category || "-"}</td>
                <td>{chf(m.priceCents)}</td>
                <td>
                  {badge(m.status)}
                  {m.hasDraft && m.hasLive && (
                    <div style={{ fontSize: "0.78rem", color: "#8f867a", marginTop: "0.2rem" }}>
                      Live-Version bleibt bis zur Freigabe sichtbar
                    </div>
                  )}
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  {editingId !== m.id && (
                    <>
                      <button onClick={() => setEditingId(m.id)} disabled={busy} style={{ marginRight: "0.4rem" }}>
                        Bearbeiten
                      </button>
                      <button onClick={() => toggleAvailable(m.id, !m.available)} disabled={busy} style={{ marginRight: "0.4rem" }}>
                        {m.available ? "Nicht verfügbar melden" : "Verfügbar melden"}
                      </button>
                      <button onClick={() => remove(m.id)} disabled={busy}>Loeschen</button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p style={{ color: "#8f867a", fontSize: "0.9rem", marginTop: "0.8rem" }}>
        Aenderungen muessen vom Admin freigegeben werden. Die bisherige Version bleibt
        auf der Website sichtbar, bis die Aenderung freigegeben wurde.
      </p>
      {msg && <p style={{ color: "#8f867a" }}>{msg}</p>}
    </div>
  );
}
