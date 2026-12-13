"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { STATUS_TRANSITIONS } from "@/lib/validation";
import { EXPERIENCES } from "@/lib/experiences";

type BookingData = {
  id: string;
  customerName: string;
  customerEmail: string;
  eventDate: string;
  experience: string;
  guests: number;
  amount: string;
  message: string;
  internalNotes: string;
  status: string;
};

const labels: Record<string, string> = {
  REQUESTED: "Angefragt", ASSIGNED: "Zugewiesen", CONFIRMED: "Bestätigt",
  COMPLETED: "Abgeschlossen", CANCELLED: "Storniert",
};

export default function BookingEditor({ booking }: { booking: BookingData }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const transitions = STATUS_TRANSITIONS[booking.status] ?? [booking.status];

  async function save(fd: FormData) {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(`/api/bookings/${booking.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: fd.get("customerName"), customerEmail: fd.get("customerEmail"),
          eventDate: fd.get("eventDate"), experience: fd.get("experience"), guests: fd.get("guests"),
          amountCents: Math.round(Number(fd.get("amount") || 0) * 100),
          message: fd.get("message"), internalNotes: fd.get("internalNotes"), status: fd.get("status"),
        }),
      });
      const data = await res.json().catch(() => ({}));
      setMessage(res.ok ? "Gespeichert. Der Verlauf wurde ergänzt." : data.error ?? "Speichern fehlgeschlagen");
      if (res.ok) router.refresh();
    } catch {
      setMessage("Netzwerkfehler beim Speichern");
    } finally { setBusy(false); }
  }

  return (
    <form action={save}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.8rem" }}>
        <div><label>Kundenname *</label><input name="customerName" defaultValue={booking.customerName} required maxLength={120} /></div>
        <div><label>Kunden-E-Mail *</label><input name="customerEmail" type="email" defaultValue={booking.customerEmail} required /></div>
        <div><label>Eventdatum *</label><input name="eventDate" type="date" defaultValue={booking.eventDate} required /></div>
        <div><label>Anlass</label><select name="experience" defaultValue={booking.experience}>{EXPERIENCES.map((experience) => <option key={experience.value} value={experience.value}>{experience.label}</option>)}</select></div>
        <div><label>Gäste *</label><input name="guests" type="number" min="1" defaultValue={booking.guests} required /></div>
        <div><label>Betrag (CHF) *</label><input name="amount" type="number" min="0" step="0.05" defaultValue={booking.amount} required /></div>
        <div><label>Status</label><select name="status" defaultValue={booking.status}>{transitions.map((s) => <option key={s} value={s}>{labels[s]}</option>)}</select></div>
      </div>
      <label>Kundenachricht</label><textarea name="message" rows={4} defaultValue={booking.message} maxLength={5000} />
      <label>Interne Notizen (nicht im Kundenstatus sichtbar)</label><textarea name="internalNotes" rows={5} defaultValue={booking.internalNotes} maxLength={10000} />
      <button type="submit" disabled={busy}>{busy ? "Wird gespeichert …" : "Änderungen speichern"}</button>
      {message && <p role="status">{message}</p>}
    </form>
  );
}
