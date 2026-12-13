"use client";

import { useState } from "react";
import { EXPERIENCES } from "@/lib/experiences";

type Vendor = { id: string; name: string };

export default function BookingForm({ vendors, initialExperience }: { vendors: Vendor[]; initialExperience: string }) {
  const [statusUrl, setStatusUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const fd = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: fd.get("customerName"), customerEmail: fd.get("customerEmail"),
          eventDate: fd.get("eventDate"), experience: fd.get("experience"), guests: fd.get("guests"),
          amountCents: Math.round(Number(fd.get("amount") || 0) * 100),
          message: fd.get("note"), vendorId: fd.get("vendorId") || null, website: fd.get("website"),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setError(data.error ?? "Die Anfrage konnte nicht gesendet werden."); return; }
      setStatusUrl(data.publicUrl ?? "");
    } catch { setError("Netzwerkfehler. Bitte versuche es erneut."); }
    finally { setBusy(false); }
  }

  if (statusUrl) return (
    <div className="success">
      <h2>Danke! Deine Anfrage ist eingegangen.</h2>
      <p>Speichere deinen persönlichen Status-Link. Du brauchst dafür kein Kundenkonto:</p>
      <p><a className="btn" href={statusUrl}>Meine Anfrage ansehen</a></p>
      <p style={{ overflowWrap: "anywhere", fontSize: "0.9rem" }}>{statusUrl}</p>
    </div>
  );

  return (
    <form onSubmit={handleSubmit}>
      <label>Art des Anlasses *</label>
      <select name="experience" defaultValue={initialExperience}>
        {EXPERIENCES.map((experience) => <option key={experience.value} value={experience.value}>{experience.label}</option>)}
      </select>
      <label>Name *</label><input name="customerName" required maxLength={120} autoComplete="name" />
      <label>E-Mail *</label><input name="customerEmail" type="email" required maxLength={254} autoComplete="email" />
      <label>Eventdatum *</label><input name="eventDate" type="date" required />
      <label>Anzahl Gäste *</label><input name="guests" type="number" min="1" max="100000" required />
      <label>Budget (CHF, optional)</label><input name="amount" type="number" step="0.05" min="0" />
      <label>Wunsch-Foodstand (optional)</label>
      <select name="vendorId" defaultValue=""><option value="">Noch offen</option>{vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select>
      <label>Nachricht</label><textarea name="note" rows={4} maxLength={5000} />
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: "1px", height: "1px", overflow: "hidden" }}>
        <label>Website nicht ausfüllen</label><input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {error && <p role="alert" style={{ color: "#ff8a8a" }}>{error}</p>}
      <button type="submit" disabled={busy}>{busy ? "Wird gesendet …" : "Anfrage senden"}</button>
    </form>
  );
}
