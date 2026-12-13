"use client";

import { useState } from "react";
import { EXPERIENCES } from "@/lib/experiences";

type Vendor = { id: string; name: string };

export default function BookingForm({
  vendors,
  initialExperience,
}: {
  vendors: Vendor[];
  initialExperience: string;
}) {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: fd.get("customerName"),
        customerEmail: fd.get("customerEmail"),
        eventDate: fd.get("eventDate"),
        guests: fd.get("guests"),
        amountCents: Math.round(parseFloat(String(fd.get("amount") || "0")) * 100),
        experience: fd.get("experience"),
        message: fd.get("note"),
        vendorId: fd.get("vendorId") || null,
      }),
    });
    if (res.ok) setSent(true);
    else setError("Etwas ist schiefgelaufen. Bitte pruefe die Pflichtfelder.");
  }

  if (sent) {
    return <p className="success">Danke! Deine Anfrage ist eingegangen. Wir melden uns innert 24h.</p>;
  }

  return (
    <form onSubmit={handleSubmit}>
      <label>Art des Anlasses *</label>
      <select name="experience" defaultValue={initialExperience}>
        {EXPERIENCES.map((e) => (
          <option key={e.value} value={e.value}>{e.label}</option>
        ))}
      </select>
      <label>Name *</label>
      <input name="customerName" required />
      <label>E-Mail *</label>
      <input name="customerEmail" type="email" required />
      <label>Eventdatum *</label>
      <input name="eventDate" type="date" required />
      <label>Anzahl Gaeste *</label>
      <input name="guests" type="number" min="1" required />
      <label>Budget (CHF, optional)</label>
      <input name="amount" type="number" step="0.05" min="0" />
      <label>Wunsch-Foodstand (optional)</label>
      <select name="vendorId" defaultValue="">
        <option value="">Noch offen</option>
        {vendors.map((v) => (
          <option key={v.id} value={v.id}>{v.name}</option>
        ))}
      </select>
      <label>Nachricht</label>
      <textarea name="note" rows={4} />
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}
      <button type="submit">Anfrage senden</button>
    </form>
  );
}
