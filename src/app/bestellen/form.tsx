"use client";

import { useEffect, useState } from "react";
import { chfFmt } from "@/lib/coffee";

type Group = {
  category: string;
  items: { id: string; name: string; salePriceCents: number; unit: string }[];
};

export default function OrderForm({
  groups,
  slots,
  minDate,
}: {
  groups: Group[];
  slots: string[];
  minDate: string;
}) {
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [selectedDate, setSelectedDate] = useState("");
  const [closures, setClosures] = useState<{ from: string; to: string; reason: string }[]>([]);

  useEffect(() => {
    fetch("/api/closures")
      .then((r) => r.ok ? r.json() : [])
      .then((data) => setClosures(Array.isArray(data) ? data : []))
      .catch(() => setClosures([]));
  }, []);

  function dateError(value: string): string {
    if (!value) return "";
    const weekday = new Date(value + "T12:00:00Z").getUTCDay();
    if (weekday === 0 || weekday === 6) {
      return "Wochenende geschlossen – bitte Werktag wählen.";
    }
    const closure = closures.find((c) => value >= c.from && value <= c.to);
    return closure ? `An diesem Tag haben wir geschlossen: ${closure.reason}` : "";
  }

  const total = groups
    .flatMap((g) => g.items)
    .reduce((sum, p) => sum + (quantities[p.id] ?? 0) * p.salePriceCents, 0);

  function setQty(id: string, qty: number) {
    setQuantities({ ...quantities, [id]: Math.max(0, qty) });
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const items = Object.entries(quantities)
      .filter(([, q]) => q > 0)
      .map(([productId, quantity]) => ({ productId, quantity }));
    if (items.length === 0) {
      setError("Bitte mindestens ein Produkt auswählen.");
      return;
    }
    const invalidDate = dateError(selectedDate);
    if (invalidDate) {
      setError(invalidDate);
      return;
    }
    const res = await fetch("/api/pickup-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: fd.get("customerName"),
        customerEmail: fd.get("customerEmail"),
        customerPhone: fd.get("customerPhone"),
        pickupDate: String(fd.get("date")) + "T" + String(fd.get("time")) + ":00",
        notes: fd.get("notes"),
        items,
      }),
    });
    if (res.ok) {
      setSent(true);
      setError("");
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Bestellung fehlgeschlagen.");
    }
  }

  if (sent) {
    return (
      <div className="narrow">
        <p className="success">
          Danke! Deine Bestellung ist eingegangen. Wir bestätigen sie umgehend
          per E-Mail – bezahlt wird bei der Abholung (Bar, Karte, TWINT oder
          Lunch-Check).
        </p>
      </div>
    );
  }

  return (
    <form className="narrow" onSubmit={submit}>
      {closures.map((c) => (
        <p key={`${c.from}-${c.to}`} style={{
          background: "var(--surface)", border: "1px solid var(--accent)",
          padding: "10px 14px", borderRadius: 8,
        }}>
          Wir sind geschlossen vom {c.from} bis {c.to} ({c.reason}) – ab dem nächsten Werktag wieder für dich da!
        </p>
      ))}
      {groups.map((g) => (
        <div key={g.category} style={{ marginBottom: "1.5rem" }}>
          <h3 style={{ marginBottom: "8px" }}>{g.category}</h3>
          {g.items.map((p) => (
            <div
              key={p.id}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "12px",
                padding: "8px 0",
                borderBottom: "1px solid #2c2620",
              }}
            >
              <div style={{ flex: 1 }}>
                <strong>{p.name}</strong>
                <span style={{ color: "#8f867a", fontSize: "0.9rem" }}>
                  {" · " + chfFmt(p.salePriceCents) + " / " + p.unit}
                </span>
              </div>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
                <button
                  type="button"
                  aria-label="weniger"
                  onClick={() => setQty(p.id, (quantities[p.id] ?? 0) - 1)}
                  style={{ padding: "6px 12px", fontSize: "1.05rem", lineHeight: 1 }}
                >−</button>
                <input
                  type="number"
                  min={0}
                  step={1}
                  value={quantities[p.id] ?? ""}
                  onChange={(e) => {
                    const n = parseInt(e.target.value, 10);
                    setQty(p.id, isNaN(n) || n < 0 ? 0 : n);
                  }}
                  style={{ width: "64px", textAlign: "center" }}
                  aria-label={"Menge " + p.name}
                />
                <button
                  type="button"
                  aria-label="mehr"
                  onClick={() => setQty(p.id, (quantities[p.id] ?? 0) + 1)}
                  style={{ padding: "6px 12px", fontSize: "1.05rem", lineHeight: 1 }}
                >+</button>
              </span>
            </div>
          ))}
        </div>
      ))}

      <h3>Abholung</h3>
      <label>Name *</label>
      <input name="customerName" required />
      <label>E-Mail *</label>
      <input name="customerEmail" type="email" required />
      <label>Telefon</label>
      <input name="customerPhone" type="tel" />
      <label>Datum * (Mo–Fr, frühestens morgen)</label>
      <input
        name="date"
        type="date"
        min={minDate}
        required
        value={selectedDate}
        onChange={(e) => {
          setSelectedDate(e.target.value);
          setError(dateError(e.target.value));
        }}
      />
      <label>Uhrzeit * (06:00–15:00)</label>
      <select name="time" required>
        {slots.map((s) => (
          <option key={s} value={s}>{s}</option>
        ))}
      </select>
      <label>Bemerkung (z.B. Allergien)</label>
      <textarea name="notes" rows={2} />
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}
      <p style={{ fontSize: "1.05rem" }}>
        Total: <strong style={{ color: "#ffb347" }}>{chfFmt(total)}</strong>{" "}
        – Bezahlung bei Abholung
      </p>
      <button type="submit">Bestellung aufgeben</button>
    </form>
  );
}
