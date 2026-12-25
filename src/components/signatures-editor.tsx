"use client";
// v12 – Betreiber: Signature-Gerichte (0–3, frei eintippbar)
import { useEffect, useState } from "react";

type Sig = { id: string; title: string; description: string | null; sortOrder: number };

export default function SignaturesEditor() {
  const [list, setList] = useState<Sig[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [msg, setMsg] = useState("");

  const load = () => fetch("/api/vendor/signatures").then(r => r.json()).then(d => setList(Array.isArray(d) ? d : [])).catch(() => {});
  useEffect(() => { void load(); }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const r = await fetch("/api/vendor/signatures", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title, description }),
    });
    const d = await r.json().catch(() => ({}));
    if (r.ok) { setTitle(""); setDescription(""); load(); }
    else setMsg(d.error || "Fehler");
  }

  async function remove(id: string) {
    await fetch(`/api/vendor/signatures/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <section className="card" style={{ padding: 20, marginTop: 24 }}>
      <h2>Signature-Gerichte</h2>
      <p className="muted" style={{ fontSize: 13 }}>
        0–3 Gerichte, frei eingegeben. Sie erscheinen als Kästchen auf deiner öffentlichen Stand-Seite.
        Ohne Einträge wird die Sektion automatisch ausgeblendet.
      </p>

      <form onSubmit={add} className="stack" style={{ gap: 10, marginTop: 12 }}>
        <label>Name des Gerichts *
          <input required maxLength={80} value={title} onChange={e => setTitle(e.target.value)} placeholder="z.B. Smash Burger" />
        </label>
        <label>Kurzbeschreibung (optional)
          <input maxLength={140} value={description} onChange={e => setDescription(e.target.value)} placeholder="z.B. Doppeltes Beef, Cheddar, Haus-Sauce" />
        </label>
        <button className="btn" disabled={list.length >= 3}>Hinzufügen ({list.length}/3)</button>
      </form>
      {msg && <p style={{ marginTop: 8 }}>{msg}</p>}

      <ul style={{ marginTop: 16, listStyle: "none", padding: 0 }}>
        {list.map(s => (
          <li key={s.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 0", borderTop: "1px solid var(--border)" }}>
            <div><b>{s.title}</b>{s.description && <div className="muted" style={{ fontSize: 13 }}>{s.description}</div>}</div>
            <button className="btn ghost" onClick={() => remove(s.id)}>Löschen</button>
          </li>
        ))}
      </ul>
    </section>
  );
}
