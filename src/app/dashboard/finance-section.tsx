"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export type InvoiceDTO = {
  id: string;
  bookingId: string;
  customerName: string;
  eventDate: string; // vormatiert de-CH
  amountCents: number;
  shareCents: number;
  paid: boolean;
  sentAt: string | null;
  bexioId: number | null;
  reminderCount: number;
  remindedAt: string | null;
};

export type CompletableDTO = {
  id: string;
  customerName: string;
  eventDate: string;
};

const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

export default function FinanceSection({
  invoices,
  completable,
}: {
  invoices: InvoiceDTO[];
  completable: CompletableDTO[];
}) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  const openCents = invoices.filter((i) => !i.paid).reduce((s, i) => s + i.amountCents, 0);
  const openShare = invoices.filter((i) => !i.paid).reduce((s, i) => s + i.shareCents, 0);
  const totalCents = invoices.reduce((s, i) => s + i.amountCents, 0);
  const totalShare = invoices.reduce((s, i) => s + i.shareCents, 0);

  async function createInvoice(bookingId: string) {
    setBusy(true);
    setMsg("");
    const res = await fetch(`/api/bookings/${bookingId}/invoice`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMsg("Fehler: " + (data.error ?? res.status));
      return;
    }
    setMsg(
      data.bexio.simulated
        ? "Rechnung erfasst – Bexio-Simulation in der Konsole (kein API-Key)"
        : "Rechnung " + data.bexio.bexioId + " via Bexio erstellt und versendet."
    );
    router.refresh();
  }

  async function setPaid(id: string, paid: boolean) {
    setBusy(true);
    setMsg("");
    const res = await fetch(`/api/invoices/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ paid }),
    });
    setBusy(false);
    if (!res.ok) {
      setMsg("Fehler: " + res.status);
      return;
    }
    router.refresh();
  }

  async function remind(id: string) {
    setBusy(true);
    setMsg("");
    const res = await fetch(`/api/invoices/${id}/reminder`, { method: "POST" });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMsg("Fehler: " + (data.error ?? res.status));
      return;
    }
    setMsg(
      data.mailSent === false
        ? "Zahlungserinnerung erfasst – Mail-Entwurf in der Konsole (kein Resend-Key)"
        : "Zahlungserinnerung versendet."
    );
    router.refresh();
  }

  return (
    <div>
      <div className="stats">
        <div className="stat"><div>Rechnungsvolumen</div><div className="value">{chf(totalCents)}</div></div>
        <div className="stat"><div>Davon offen</div><div className="value">{chf(openCents)}</div></div>
        <div className="stat"><div>Dein Anteil (30%)</div><div className="value">{chf(totalShare)}</div></div>
        <div className="stat"><div>Anteil offen</div><div className="value">{chf(openShare)}</div></div>
      </div>

      {completable.length > 0 && (
        <>
          <h3>Bereit zur Verrechnung ({completable.length})</h3>
          <table>
            <thead>
              <tr><th>Kunde</th><th>Datum</th><th>Aktion</th></tr>
            </thead>
            <tbody>
              {completable.map((b) => (
                <tr key={b.id}>
                  <td>{b.customerName}</td>
                  <td>{b.eventDate}</td>
                  <td>
                    <button onClick={() => createInvoice(b.id)} disabled={busy}>
                      Rechnung erstellen + senden
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      <h3 style={{ marginTop: "2rem" }}>Rechnungen ({invoices.length})</h3>
      {invoices.length === 0 ? (
        <p style={{ color: "#8f867a" }}>Noch keine Rechnungen erstellt.</p>
      ) : (
        <table>
          <thead>
            <tr>
              <th>Kunde</th><th>Datum</th><th>Betrag</th><th>Dein Anteil</th>
              <th>Versand</th><th>Status</th><th>Aktion</th>
            </tr>
          </thead>
          <tbody>
            {invoices.map((i) => (
              <tr key={i.id}>
                <td>{i.customerName}{i.bexioId ? <div style={{ fontSize: "0.8rem", color: "#8f867a" }}>Bexio #{i.bexioId}</div> : null}</td>
                <td>{i.eventDate}</td>
                <td>{chf(i.amountCents)}</td>
                <td>{chf(i.shareCents)}</td>
                <td>{i.sentAt ?? "–"}</td>
                <td style={{ color: i.paid ? "#7bc97b" : "#ffb347", fontWeight: 600 }}>
                  {i.paid ? "Bezahlt" : "Offen"}
                </td>
                <td style={{ whiteSpace: "nowrap" }}>
                  {!i.paid && (
                    <button onClick={() => remind(i.id)} disabled={busy} style={{ marginRight: "0.4rem" }}>
                      Mahnen{i.reminderCount > 0 ? " (" + i.reminderCount + "x)" : ""}
                    </button>
                  )}
                  <button onClick={() => setPaid(i.id, !i.paid)} disabled={busy}>
                    {i.paid ? "Als offen markieren" : "Bezahlt"}
                  </button>
                  {i.reminderCount > 0 && (
                    <div style={{ fontSize: "0.78rem", color: "#8f867a", marginTop: "0.2rem" }}>
                      Zuletzt gemahnt: {i.remindedAt ?? "-"}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {msg && <p style={{ color: "#8f867a", marginTop: "0.8rem" }}>{msg}</p>}
    </div>
  );
}
