"use client";
// v12 – Passwort mit Token neu setzen
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";

function ResetForm() {
  const params = useSearchParams();
  const token = params.get("token") || "";
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pw !== pw2) { setError("Passwörter stimmen nicht überein."); return; }
    setBusy(true); setError("");
    const r = await fetch("/api/password/reset", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, password: pw }),
    });
    setBusy(false);
    if (r.ok) setDone(true);
    else setError((await r.json().catch(() => ({}))).error || "Link ungültig oder abgelaufen.");
  }

  if (done) return <p>Passwort wurde geändert. <a href="/login">Zum Login</a></p>;

  return (
    <form onSubmit={submit} className="stack">
      <label>Neues Passwort (mind. 8 Zeichen)
        <input type="password" required minLength={8} value={pw} onChange={e => setPw(e.target.value)} />
      </label>
      <label>Wiederholen
        <input type="password" required minLength={8} value={pw2} onChange={e => setPw2(e.target.value)} />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn" disabled={busy || !token}>{busy ? "Wird gespeichert…" : "Passwort setzen"}</button>
    </form>
  );
}

export default function PasswortResetPage() {
  return (
    <main className="section">
      <div className="container" style={{ maxWidth: 420 }}>
        <h1>Neues Passwort setzen</h1>
        <Suspense fallback={<p>…</p>}><ResetForm /></Suspense>
      </div>
    </main>
  );
}
