"use client";
// v12 – „Passwort vergessen"-Seite
import { useState } from "react";

export default function PasswortVergessenPage() {
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    const r = await fetch("/api/password/forgot", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    setBusy(false);
    if (r.ok) setSent(true);
    else setError("Bitter erneut versuchen.");
  }

  return (
    <main className="section">
      <div className="container" style={{ maxWidth: 420 }}>
        <h1>Passwort vergessen</h1>
        {sent ? (
          <p className="muted">Falls ein Konto zu dieser E-Mail existiert, haben wir dir einen Reset-Link geschickt.</p>
        ) : (
          <form onSubmit={submit} className="stack">
            <label>E-Mail
              <input type="email" required value={email} onChange={e => setEmail(e.target.value)} />
            </label>
            {error && <p className="error">{error}</p>}
            <button className="btn" disabled={busy}>{busy ? "Wird gesendet…" : "Reset-Link senden"}</button>
          </form>
        )}
        <p style={{ marginTop: 16 }}><a href="/login">Zurück zum Login</a></p>
      </div>
    </main>
  );
}
