"use client";
// v12 – „Für morgen"-Ansicht (Admin read-only / Staff mit Korrektur)
import { useCallback, useEffect, useState } from "react";

type Row = { id: string; name: string; stock: number; ordered: number; expected: number };

export default function TomorrowSection({ canEdit }: { canEdit: boolean }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [dateLabel, setDateLabel] = useState("");
  const [closed, setClosed] = useState(false);
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [saved, setSaved] = useState("");

  const load = useCallback(() => {
    fetch("/api/coffee/tomorrow").then(r => r.json()).then(d => {
      setRows(d.rows || []);
      setClosed(!!d.closed);
      const dt = new Date(d.date);
      setDateLabel(dt.toLocaleDateString("de-CH", { weekday: "long", day: "numeric", month: "long" }));
    }).catch(() => {});
  }, []);
  useEffect(load, [load]);

  async function save(row: Row) {
    const v = edits[row.id];
    if (v === undefined) return;
    const r = await fetch("/api/coffee/stock", {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: row.id, stock: parseInt(v, 10) }),
    });
    if (r.ok) { setSaved(`${row.name} aktualisiert.`); setEdits(p => { const n = { ...p }; delete n[row.id]; return n; }); load(); }
  }

  async function bump(row: Row, delta: number) {
    const cur = edits[row.id] !== undefined ? parseInt(edits[row.id], 10) : row.stock;
    const next = Math.max(0, cur + delta);
    setEdits(p => ({ ...p, [row.id]: String(next) }));
  }

  return (
    <section className="card" style={{ padding: 20, marginTop: 24 }}>
      <h2>Für morgen{dateLabel ? ` – ${dateLabel}` : ""}</h2>
      {closed && <p className="muted">Morgen geschlossen – keine Produktion.</p>}
      <table style={{ width: "100%", marginTop: 12, fontSize: 14 }}>
        <thead>
          <tr><th style={{ textAlign: "left" }}>Artikel</th><th>Bestand</th><th>Bestellt</th><th>Erwartet</th>{canEdit && <th>Korrigieren</th>}</tr>
        </thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.id}>
              <td>{r.name}</td>
              <td style={{ textAlign: "center" }}>
                {canEdit ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                    <button className="btn ghost" onClick={() => bump(r, -1)}>−</button>
                    <input
                      style={{ width: 60, textAlign: "center" }}
                      value={edits[r.id] !== undefined ? edits[r.id] : String(r.stock)}
                      onChange={e => setEdits(p => ({ ...p, [r.id]: e.target.value.replace(/[^0-9]/g, "") }))}
                    />
                    <button className="btn ghost" onClick={() => bump(r, 1)}>+</button>
                    <button className="btn ghost" onClick={() => save(r)} disabled={edits[r.id] === undefined}>OK</button>
                  </span>
                ) : r.stock}
              </td>
              <td style={{ textAlign: "center" }}>{r.ordered}</td>
              <td style={{ textAlign: "center" }}><b>{edits[r.id] !== undefined ? (parseInt(edits[r.id] || "0", 10) + r.ordered) : r.expected}</b></td>
              {canEdit && <td />}
            </tr>
          ))}
        </tbody>
      </table>
      {saved && <p style={{ marginTop: 8, fontSize: 13 }}>{saved}</p>}
    </section>
  );
}
