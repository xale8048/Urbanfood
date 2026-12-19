"use client";

import { useState } from "react";

export default function VendorLogoUploader({ logoPath }: { logoPath: string | null }) {
  const [current, setCurrent] = useState(logoPath);
  const [file, setFile] = useState<File | null>(null);
  const [msg, setMsg] = useState("");
  const [error, setError] = useState("");

  async function upload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    if (!file) return;
    setMsg("");
    setError("");
    const up = new FormData();
    up.append("file", file);
    const res = await fetch("/api/uploads", { method: "POST", body: up });
    if (!res.ok) {
      setError("Upload fehlgeschlagen (JPG/PNG/WEBP, max 5 MB).");
      return;
    }
    const { url } = await res.json();
    const patch = await fetch("/api/vendor-logo", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    });
    if (patch.ok) {
      setCurrent(url);
      setFile(null);
      setMsg("Logo gespeichert! Es erscheint auf deiner Stand-Seite.");
      form.reset();
    } else {
      setError("Speichern fehlgeschlagen.");
    }
  }

  return (
    <div className="card" style={{ marginBottom: "1rem" }}>
      <h3 style={{ margin: "0 0 8px" }}>Mein Stand-Logo</h3>
      {current ? (
        <img src={current} alt="Stand-Logo" style={{ maxWidth: "220px", maxHeight: "120px", display: "block", marginBottom: "8px" }} />
      ) : (
        <p style={{ color: "#8f867a", fontSize: "0.9rem", margin: "0 0 8px" }}>
          Noch kein Logo – lade eines hoch, es erscheint gross auf deiner öffentlichen Stand-Seite.
        </p>
      )}
      <form onSubmit={upload} style={{ display: "flex", gap: "8px", alignItems: "center", flexWrap: "wrap", margin: 0 }}>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        <button type="submit" disabled={!file}>Hochladen</button>
      </form>
      {msg && <p style={{ color: "#7dd87d", margin: "6px 0 0" }}>{msg}</p>}
      {error && <p style={{ color: "#ff8a8a", margin: "6px 0 0" }}>{error}</p>}
    </div>
  );
}
