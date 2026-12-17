"use client";

import { useState } from "react";
import { RentalUnitDTO, RENTAL_TYPE_LABELS, chf } from "@/lib/rentals";

export type { RentalUnitDTO };

export default function RentalSection({
  units: initial,
  vendors,
}: {
  units: RentalUnitDTO[];
  vendors: { id: string; name: string }[];
}) {
  const [units, setUnits] = useState(initial);
  const [rentInput, setRentInput] = useState<Record<string, string>>({});
  const [showNew, setShowNew] = useState(false);
  const [error, setError] = useState("");

  const totalRent = units.filter((u) => u.active).reduce((s, u) => s + u.rentCents, 0);

  async function patch(id: string, body: Record<string, unknown>) {
    const res = await fetch("/api/rentals/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) { setError("Speichern fehlgeschlagen."); return; }
    const updated = await res.json();
    setUnits(units.map((u) => (u.id === id ? { ...u, ...updated, vendorName: vendors.find((v) => v.id === updated.vendorId)?.name ?? null } : u)));
    setError("");
  }

  async function saveRent(u: RentalUnitDTO) {
    const raw = (rentInput[u.id] ?? "").replace(",", ".");
    const chfValue = parseFloat(raw);
    if (isNaN(chfValue)) return;
    await patch(u.id, { rentCents: Math.round(chfValue * 100) });
    setRentInput({ ...rentInput, [u.id]: "" });
  }

  async function remove(id: string) {
    if (!window.confirm("Mietfläche wirklich löschen?")) return;
    const res = await fetch("/api/rentals/" + id, { method: "DELETE" });
    if (res.ok) setUnits(units.filter((u) => u.id !== id));
    else setError("Löschen fehlgeschlagen.");
  }

  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const fd = new FormData(form);
    const res = await fetch("/api/rentals", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        type: fd.get("type"),
        vendorId: fd.get("vendorId") || null,
        rentCents: Math.round(parseFloat(String(fd.get("rent") || "0")) * 100),
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setUnits([...units, { ...created, vendorName: vendors.find((v) => v.id === created.vendorId)?.name ?? null }]);
      setShowNew(false);
      form.reset();
      setError("");
    } else setError("Erstellen fehlgeschlagen.");
  }

  const grouped = Object.keys(RENTAL_TYPE_LABELS).map((t) => ({
    type: t,
    items: units.filter((u) => u.type === t),
  }));

  return (
    <>
      <p style={{ color: "var(--muted, #8f867a)", fontSize: "0.9rem" }}>
        Alle Mietflächen im Überblick. Miete jeweils für den laufenden Monat frei eintragbar.
      </p>
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}

      <div className="stats">
        <div className="stat"><div>Aktive Flächen</div><div className="value">{units.filter((u) => u.active).length}</div></div>
        <div className="stat"><div>Mieteinnahmen (Monat)</div><div className="value">{chf(totalRent)}</div></div>
      </div>

      <button style={{ marginBottom: "10px" }} onClick={() => setShowNew(!showNew)}>
        {showNew ? "Abbrechen" : "Neue Mietfläche"}
      </button>

      {showNew && (
        <form onSubmit={create} style={{ maxWidth: "480px", marginBottom: "14px" }}>
          <label>Name *</label>
          <input name="name" required />
          <label>Typ</label>
          <select name="type" defaultValue="KUECHE">
            {Object.entries(RENTAL_TYPE_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </select>
          <label>Mieter (optional)</label>
          <select name="vendorId" defaultValue="">
            <option value="">– Keiner –</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
          <label>Miete diesen Monat (CHF)</label>
          <input name="rent" type="number" step="0.05" min="0" defaultValue="0" />
          <button type="submit">Mietfläche speichern</button>
        </form>
      )}

      {grouped.map((g) => g.items.length > 0 && (
        <div key={g.type} style={{ marginBottom: "1.2rem" }}>
          <h3 style={{ marginBottom: "6px" }}>{RENTAL_TYPE_LABELS[g.type]} ({g.items.length})</h3>
          <table>
            <thead>
              <tr><th>Fläche</th><th>Mieter</th><th>Miete/Monat</th><th>Aktiv</th><th></th></tr>
            </thead>
            <tbody>
              {g.items.map((u) => (
                <tr key={u.id}>
                  <td><strong>{u.name}</strong></td>
                  <td>
                    <select
                      value={u.vendorId ?? ""}
                      onChange={(e) => patch(u.id, { vendorId: e.target.value })}
                    >
                      <option value="">–</option>
                      {vendors.map((v) => (
                        <option key={v.id} value={v.id}>{v.name}</option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <span style={{ marginRight: "6px" }}>{chf(u.rentCents)}</span>
                    <input
                      type="text"
                      inputMode="decimal"
                      placeholder="Neu CHF"
                      value={rentInput[u.id] ?? ""}
                      onChange={(e) => setRentInput({ ...rentInput, [u.id]: e.target.value })}
                      style={{ width: "80px" }}
                    />
                    <button style={{ marginLeft: "4px" }} onClick={() => saveRent(u)}>OK</button>
                  </td>
                  <td>
                    <input type="checkbox" checked={u.active} onChange={(e) => patch(u.id, { active: e.target.checked })} />
                  </td>
                  <td><button onClick={() => remove(u.id)}>Löschen</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
