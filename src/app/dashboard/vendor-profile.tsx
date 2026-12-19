"use client";

import { useState } from "react";

const MAX = 140;

export default function VendorProfile({ description }: { description: string }) {
  const [text, setText] = useState(description);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMsg("");
    setError("");
    const res = await fetch("/api/vendor-profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ description: text }),
    });
    if (res.ok) {
      setMsg("Gespeichert! Dein Text erscheint auf der Startseite und deiner Stand-Seite.");
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Speichern fehlgeschlagen.");
    }
  }

  const remaining = MAX - text.length;
  return (
    <div className="card" style={{ marginBottom: "1rem" }}>
      <h3 style={{ margin: "0 0 4px" }}>Meine Stand-Beschreibung</h3>
      <p style={{ color: "#8f867a", fontSize: "0.85rem", margin: "0 0 8px" }}>
        Erscheint unter deinem Standnamen auf der Startseite und deiner Stand-Seite.
      </p>
      <form onSubmit={save} style={{ margin: 0 }}>
        <textarea
          name="description"
          rows={3}
          maxLength={MAX}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Kurz und knackig – was macht deinen Stand besonders?"
        />
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "4px" }}>
          <span style={{ color: remaining < 0 ? "#ff8a8a" : "#8f867a", fontSize: "0.85rem" }}>
            {remaining} Zeichen übrig
          </span>
          <button type="submit">Speichern</button>
        </div>
      </form>
      {msg && <p style={{ color: "#7dd87d", margin: "6px 0 0", fontSize: "0.9rem" }}>{msg}</p>}
      {error && <p style={{ color: "#ff8a8a", margin: "6px 0 0", fontSize: "0.9rem" }}>{error}</p>}
    </div>
  );
}
