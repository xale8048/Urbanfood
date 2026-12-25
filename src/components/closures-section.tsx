"use client";
// v12 – Admin: Schliessungen verwalten (mit Vorschau-Dialog vor dem Speichern)
import { useEffect, useState } from "react";

type Closure = { id: string; from: string; to: string; reason: string };
type Affected = { id: string; name: string; email: string; dateLabel: string; status: string };

export default function ClosuresSection() {
  const [list, setList] = useState<Closure[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [reason, setReason] = useState("");
  const [preview, setPreview] = useState<Affected[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  const load = () => fetch("/api/closures").then(r => r.json()).then(setList).catch(() => {});
  useEffect(() => { void load(); }, []);

  async function askCreate(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const r = await fetch("/api/closures-preview", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from, to }),
    });
    const d = await r.json();
    setPreview(d.affected || []);
  }

  async function doCreate() {
    setBusy(true);
    const r = await fetch("/api/closures", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ from, to, reason: reason || "Betriebsferien" }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false); setPreview(null);
    if (r.ok) {
      setMsg(`Gespeichert. ${d.cancelled || 0} Bestellung(en) storniert und benachrichtigt.`);
      setFrom(""); setTo(""); setReason("");
      load();
    } else setMsg(d.error || "Fehler beim Speichern.");
  }

  async function remove(id: string) {
    if (!confirm("Schliessung löschen? Der Tag wird wieder bestellbar.")) return;
    await fetch(`/api/closures/${id}`, { method: "DELETE" });
    load();
  }

  return (
    <section className="card" style={{ padding: 20, marginTop: 24 }}>
      <h2>Schliessungen &amp; Betriebsferien</h2>
      <p className="muted" style={{ fontSize: 13 }}>
        Sa/So: immer geschlossen (automatisch – nicht eintragen). Getroffene Schliessungen sperren die Bestellseite,
        stornieren bestehende Bestellungen und benachrichtigen Kunden, Lieferanten und dich automatisch.
      </p>

      <form onSubmit={askCreate} className="stack" style={{ gap: 10, marginTop: 12 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
          <label>Von <input type="date" required value={from} onChange={e => setFrom(e.target.value)} /></label>
          <label>Bis <input type="date" required value={to} onChange={e => setTo(e.target.value)} /></label>
          <label>Grund <input type="text" placeholder="Betriebsferien" value={reason} onChange={e => setReason(e.target.value)} /></label>
        </div>
        <button className="btn" type="submit">Schliessung eintragen</button>
      </form>
      {msg && <p style={{ marginTop: 10 }}>{msg}</p>}

      {preview !== null && (
        <div style={{ marginTop: 16, padding: 14, border: "1px solid var(--border)", borderRadius: 8 }}>
          <b>{preview.length} Bestellung(en) betroffen</b>
          {preview.length > 0 ? (
            <ul style={{ marginTop: 8, fontSize: 13 }}>
              {preview.map(a => <li key={a.id}>{a.name} — {a.email} — {a.dateLabel} ({a.status})</li>)}
            </ul>
          ) : <p className="muted" style={{ fontSize: 13 }}>Keine bestehenden Bestellungen im Zeitraum.</p>}
          <div style={{ display: "flex", gap: 10, marginTop: 10 }}>
            <button className="btn" onClick={doCreate} disabled={busy}>{busy ? "Wird gespeichert…" : "Wirklich stornieren & speichern"}</button>
            <button className="btn ghost" onClick={() => setPreview(null)}>Abbrechen</button>
          </div>
        </div>
      )}

      <table style={{ width: "100%", marginTop: 16, fontSize: 14 }}>
        <thead><tr><th style={{ textAlign: "left" }}>Von</th><th style={{ textAlign: "left" }}>Bis</th><th style={{ textAlign: "left" }}>Grund</th><th /></tr></thead>
        <tbody>
          {list.map(c => (
            <tr key={c.id}>
              <td>{c.from}</td><td>{c.to}</td><td>{c.reason}</td>
              <td><button className="btn ghost" onClick={() => remove(c.id)}>Löschen</button></td>
            </tr>
          ))}
          {list.length === 0 && <tr><td colSpan={4} className="muted">Keine Schliessungen eingetragen.</td></tr>}
        </tbody>
      </table>
    </section>
  );
}
