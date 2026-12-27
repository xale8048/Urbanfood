"use client";
// v13a – Admin: Weitere Stände & Preise pro Buchung
import { useCallback, useEffect, useState } from "react";

type Extra = { id: string; amountCents: number; vendor: { id: string; name: string } };
type VendorOpt = { id: string; name: string };

export default function BookingExtras({ bookingId, vendors }: { bookingId: string; vendors: VendorOpt[] }) {
  const [extras, setExtras] = useState<Extra[]>([]);
  const [vendorId, setVendorId] = useState("");
  const [amount, setAmount] = useState("600.00");
  const [edits, setEdits] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/bookings/${bookingId}/extras`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setMsg(data.error || "Zusatzstände konnten nicht geladen werden");
        return;
      }
      setExtras(Array.isArray(data) ? data : []);
    } catch {
      setMsg("Zusatzstände konnten nicht geladen werden");
    }
  }, [bookingId]);

  useEffect(() => { void load(); }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const res = await fetch(`/api/admin/bookings/${bookingId}/extras`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ vendorId, amount: Number(amount) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMsg(data.error || "Zusatzstand konnte nicht hinzugefügt werden");
      return;
    }
    setVendorId("");
    setAmount("600.00");
    await load();
  }

  async function save(x: Extra) {
    const value = edits[x.id];
    if (value === undefined) return;
    setMsg("");
    const res = await fetch(`/api/admin/bookings/${bookingId}/extras/${x.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(value) }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMsg(data.error || "Betrag konnte nicht gespeichert werden");
      return;
    }
    setEdits((previous) => {
      const next = { ...previous };
      delete next[x.id];
      return next;
    });
    await load();
  }

  async function remove(x: Extra) {
    if (!confirm(`${x.vendor.name} wirklich entfernen?`)) return;
    setMsg("");
    const res = await fetch(`/api/admin/bookings/${bookingId}/extras/${x.id}`, { method: "DELETE" });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setMsg(data.error || "Zusatzstand konnte nicht entfernt werden");
      return;
    }
    await load();
  }

  const totalCents = extras.reduce((sum, extra) => sum + extra.amountCents, 0);
  const fmt = (cents: number) => `CHF ${(cents / 100).toFixed(2)}`;

  return (
    <section style={{ padding: "12px 0", marginTop: 8 }}>
      <p style={{ color: "#8f867a", fontSize: 13 }}>
        Zusätzliche Stände für dieses Catering. Standardpauschale CHF 600 pro Stand – Betrag nach
        der Einigung mit dem Kunden frei anpassbar.
      </p>

      <form onSubmit={add} style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "end", marginTop: 12 }}>
        <label>Stand
          <select required value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
            <option value="">– wählen –</option>
            {vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
          </select>
        </label>
        <label>Betrag (CHF)
          <input type="number" min="0" step="0.05" required value={amount} onChange={(e) => setAmount(e.target.value)} style={{ width: 110 }} />
        </label>
        <button className="btn" type="submit">Hinzufügen</button>
      </form>
      {msg && <p style={{ marginTop: 8, color: "#ff8a8a" }}>{msg}</p>}

      {extras.length > 0 && (
        <table style={{ width: "100%", marginTop: 16, fontSize: 14 }}>
          <thead><tr><th style={{ textAlign: "left" }}>Stand</th><th>Betrag</th><th /></tr></thead>
          <tbody>
            {extras.map((extra) => (
              <tr key={extra.id}>
                <td>{extra.vendor.name}</td>
                <td style={{ textAlign: "center" }}>
                  <span style={{ display: "inline-flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                    <input
                      aria-label={`Betrag für ${extra.vendor.name}`}
                      type="number"
                      min="0"
                      step="0.05"
                      style={{ width: 100, textAlign: "right" }}
                      value={edits[extra.id] !== undefined ? edits[extra.id] : (extra.amountCents / 100).toFixed(2)}
                      onChange={(e) => setEdits((previous) => ({ ...previous, [extra.id]: e.target.value }))}
                    />
                    <button type="button" className="btn ghost" onClick={() => save(extra)} disabled={edits[extra.id] === undefined}>OK</button>
                    <button type="button" className="btn ghost" onClick={() => remove(extra)}>Entfernen</button>
                  </span>
                </td>
                <td />
              </tr>
            ))}
            <tr>
              <td style={{ borderTop: "1px solid var(--border)", paddingTop: 8 }}><b>Total Zusatzstände</b></td>
              <td style={{ textAlign: "center", borderTop: "1px solid var(--border)", paddingTop: 8 }}><b style={{ color: "var(--accent)" }}>{fmt(totalCents)}</b></td>
              <td style={{ borderTop: "1px solid var(--border)" }} />
            </tr>
          </tbody>
        </table>
      )}
    </section>
  );
}
