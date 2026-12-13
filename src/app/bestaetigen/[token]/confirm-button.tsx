"use client";

import { useState } from "react";

export default function ConfirmButton({ token }: { token: string }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState("");
  async function confirmBooking() {
    setBusy(true); setResult("");
    const res = await fetch(`/api/confirm/${token}`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setResult(res.ok ? "Danke! Der Auftrag ist jetzt bestätigt." : data.error ?? "Bestätigung fehlgeschlagen");
    setBusy(false);
  }
  return (
    <div>
      <button onClick={confirmBooking} disabled={busy || result.startsWith("Danke")}>
        {busy ? "Wird bestätigt …" : "Auftrag verbindlich bestätigen"}
      </button>
      {result && <p role="status">{result}</p>}
    </div>
  );
}
