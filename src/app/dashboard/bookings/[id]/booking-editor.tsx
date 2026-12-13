"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { STATUS_TRANSITIONS } from "@/lib/validation";
import { EXPERIENCES } from "@/lib/experiences";

type Vendor = { id: string; name: string };
type BookingData = {
  id: string;
  customerName: string;
  customerCompany: string;
  customerEmail: string;
  customerPhone: string;
  billingAddress: string;
  eventAddress: string;
  eventDate: string;
  experience: string;
  guests: number;
  amount: string;
  message: string;
  internalNotes: string;
  status: string;
  vendorIds: string[];
};

const labels: Record<string, string> = {
  REQUESTED: "Angefragt", ASSIGNED: "Zugewiesen", CONFIRMED: "Bestätigt",
  COMPLETED: "Abgeschlossen", CANCELLED: "Storniert",
};

export default function BookingEditor({ booking, vendors }: { booking?: BookingData; vendors: Vendor[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const transitions = booking ? STATUS_TRANSITIONS[booking.status] ?? [booking.status] : ["REQUESTED"];

  async function save(fd: FormData) {
    setBusy(true);
    setMessage("");
    try {
      const res = await fetch(booking ? `/api/bookings/${booking.id}` : "/api/admin/bookings", {
        method: booking ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customerName: fd.get("customerName"), customerCompany: fd.get("customerCompany"),
          customerEmail: fd.get("customerEmail"), customerPhone: fd.get("customerPhone"),
          billingAddress: fd.get("billingAddress"), eventAddress: fd.get("eventAddress"),
          eventDate: fd.get("eventDate"), experience: fd.get("experience"), guests: fd.get("guests"),
          amountCents: Math.round(Number(fd.get("amount") || 0) * 100),
          message: fd.get("message"), internalNotes: fd.get("internalNotes"),
          vendorIds: fd.getAll("vendorIds").map(String), status: fd.get("status") ?? "REQUESTED",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMessage(data.error ?? "Speichern fehlgeschlagen"); return; }
      if (!booking) {
        setMessage("Buchung erstellt. Die Detailseite wird geöffnet …");
        router.push(`/dashboard/bookings/${data.booking.id}`);
      } else {
        setMessage("Gespeichert. Der Verlauf wurde ergänzt.");
        router.refresh();
      }
    } catch {
      setMessage("Netzwerkfehler beim Speichern");
    } finally { setBusy(false); }
  }

  return (
    <form action={save}>
      <p className="help">Für manuelle Buchungen genügt eine Telefonnummer. Ohne E-Mail-Adresse werden keine Kunden-E-Mails versendet; der persönliche Status-Link bleibt in der Buchung verfügbar.</p>
      <div className="form-grid">
        <div><label htmlFor="customerName">Kundenname / Kontaktperson *</label><input id="customerName" name="customerName" defaultValue={booking?.customerName} required maxLength={120} autoComplete="name" /></div>
        <div><label htmlFor="customerCompany">Firma / Organisation</label><input id="customerCompany" name="customerCompany" defaultValue={booking?.customerCompany} maxLength={160} autoComplete="organization" /></div>
        <div><label htmlFor="customerEmail">Kunden-E-Mail</label><input id="customerEmail" name="customerEmail" type="email" defaultValue={booking?.customerEmail} maxLength={254} autoComplete="email" /></div>
        <div><label htmlFor="customerPhone">Telefonnummer</label><input id="customerPhone" name="customerPhone" type="tel" defaultValue={booking?.customerPhone} maxLength={100} autoComplete="tel" /></div>
        <div><label htmlFor="eventDate">Eventdatum *</label><input id="eventDate" name="eventDate" type="date" defaultValue={booking?.eventDate} required /></div>
        <div><label htmlFor="experience">Anlass</label><select id="experience" name="experience" defaultValue={booking?.experience ?? "EVENT"}>{EXPERIENCES.map((experience) => <option key={experience.value} value={experience.value}>{experience.label}</option>)}</select></div>
        <div><label htmlFor="guests">Gäste *</label><input id="guests" name="guests" type="number" min="1" max="100000" defaultValue={booking?.guests} required /></div>
        <div><label htmlFor="amount">Betrag in CHF inkl. 8,1 % MwSt. *</label><input id="amount" name="amount" type="number" min="0" step="0.01" defaultValue={booking?.amount ?? "0.00"} required /></div>
        {booking && <div><label htmlFor="status">Status</label><select id="status" name="status" defaultValue={booking.status}>{transitions.map((status) => <option key={status} value={status}>{labels[status]}</option>)}</select></div>}
        {!booking && <input type="hidden" name="status" value="REQUESTED" />}
        <div className="field-span"><label htmlFor="eventAddress">Veranstaltungsort / Lieferadresse</label><textarea id="eventAddress" name="eventAddress" rows={2} defaultValue={booking?.eventAddress} maxLength={2000} autoComplete="street-address" /></div>
        <div className="field-span"><label htmlFor="billingAddress">Rechnungsadresse (kann später ergänzt werden)</label><textarea id="billingAddress" name="billingAddress" rows={3} defaultValue={booking?.billingAddress} maxLength={2000} /></div>
      </div>
      <fieldset className="vendor-choice">
        <legend>Gewünschte Foodstände</legend>
        <p className="help">Mehrfachauswahl möglich. Die verbindliche Zuweisung und der Versand der Bestätigungs-Links erfolgt im nächsten Schritt auf der Detailseite.</p>
        <div className="checkbox-grid">
          {vendors.map((vendor) => <label className="checkbox-option" key={vendor.id}><input type="checkbox" name="vendorIds" value={vendor.id} defaultChecked={booking?.vendorIds.includes(vendor.id)} />{vendor.name}</label>)}
        </div>
      </fieldset>
      <label htmlFor="message">Kundenachricht / Anforderungen</label><textarea id="message" name="message" rows={4} defaultValue={booking?.message} maxLength={5000} />
      <label htmlFor="internalNotes">Interne Notizen (nicht im Kundenstatus sichtbar)</label><textarea id="internalNotes" name="internalNotes" rows={5} defaultValue={booking?.internalNotes} maxLength={10000} />
      {message && <p role="status">{message}</p>}
      <button type="submit" disabled={busy}>{busy ? "Wird gespeichert …" : booking ? "Änderungen speichern" : "Manuelle Buchung erstellen"}</button>
    </form>
  );
}
