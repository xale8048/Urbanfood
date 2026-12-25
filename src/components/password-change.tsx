"use client";
// v12 – Eigenes Passwort ändern (im Profil, alle Rollen)
import { useState } from "react";

export default function PasswordChange() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [next2, setNext2] = useState("");
  const [msg, setMsg] = useState("");
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(""); setOk(false);
    if (next.length < 8) { setMsg("Neues Passwort mindestens 8 Zeichen."); return; }
    if (next !== next2) { setMsg("Passwörter stimmen nicht überein."); return; }
    setBusy(true);
    const r = await fetch("/api/password/change", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ current, next }),
    });
    const d = await r.json().catch(() => ({}));
    setBusy(false);
    if (r.ok) { setOk(true); setCurrent(""); setNext(""); setNext2(""); }
    else setMsg(d.error || "Fehler");
  }

  return (
    <section className="card" style={{ padding: 20, marginTop: 24, maxWidth: 420 }}>
      <h2>Passwort ändern</h2>
      <form onSubmit={submit} className="stack" style={{ gap: 10, marginTop: 12 }}>
        <label>Aktuelles Passwort
          <input type="password" required value={current} onChange={e => setCurrent(e.target.value)} />
        </label>
        <label>Neues Passwort (mind. 8 Zeichen)
          <input type="password" required minLength={8} value={next} onChange={e => setNext(e.target.value)} />
        </label>
        <label>Wiederholen
          <input type="password" required minLength={8} value={next2} onChange={e => setNext2(e.target.value)} />
        </label>
        {msg && <p className="error">{msg}</p>}
        {ok && <p style={{ color: "var(--accent)" }}>Passwort wurde geändert.</p>}
        <button className="btn" disabled={busy}>{busy ? "Wird gespeichert…" : "Passwort ändern"}</button>
      </form>
    </section>
  );
}
