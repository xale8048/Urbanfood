"use client";

import { useEffect, useState } from "react";
import { PAYMENT_LABELS, ORDER_STATUS_LABELS, chfFmt } from "@/lib/coffee";
import ProductionOverview from "./production-overview";
import TomorrowSection from "@/components/tomorrow-section";

function parseQty(raw: string): number {
  const n = parseInt(raw, 10);
  return isNaN(n) || n < 0 ? 0 : n;
}

type BoardOrder = {
  id: string;
  customerName: string;
  pickupDate: string;
  pickupTime: string;
  status: string;
  notes: string;
  items: { productName: string; quantity: number }[];
};

type PosProduct = {
  id: string;
  name: string;
  salePriceCents: number;
  unit: string;
  stock: number;
};

type ArchiveOrder = BoardOrder & {
  placedAt: string;
  paymentMethod: string | null;
  channel: string;
};

const NEXT: Record<string, { to: string; label: string }> = {
  CONFIRMED: { to: "PREPARING", label: "In Vorbereitung" },
  PREPARING: { to: "READY", label: "Bereit" },
};

export default function CoffeeBoard({
  orders: initial,
  products,
}: {
  orders: BoardOrder[];
  products: PosProduct[];
}) {
  const [tab, setTab] = useState<"bestellungen" | "archiv" | "pos">("bestellungen");
  const [orders, setOrders] = useState(initial);
  const [archive, setArchive] = useState<ArchiveOrder[]>([]);
  const [payment, setPayment] = useState<Record<string, string>>({});
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [cashReceived, setCashReceived] = useState("");
  const [posPayment, setPosPayment] = useState("CASH");
  const [error, setError] = useState("");
  const [posDone, setPosDone] = useState("");

  useEffect(() => {
    if (tab === "archiv") {
      fetch("/api/coffee/archive", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : []))
        .then(setArchive)
        .catch(() => setError("Archiv konnte nicht geladen werden."));
    }
  }, [tab]);

  async function advance(id: string, to: string) {
    const body: Record<string, unknown> = { status: to };
    if (to === "PICKED_UP") {
      const method = payment[id];
      if (!method) {
        setError("Bitte Zahlungsart wählen.");
        return;
      }
      body.paymentMethod = method;
    }
    const res = await fetch("/api/pickup-orders/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Änderung fehlgeschlagen.");
      return;
    }
    setError("");
    if (to === "PICKED_UP") setOrders(orders.filter((o) => o.id !== id));
    else setOrders(orders.map((o) => (o.id === id ? { ...o, status: to } : o)));
  }

  async function sellCounter(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const items = Object.entries(quantities)
      .filter(([, q]) => q > 0)
      .map(([productId, quantity]) => ({ productId, quantity }));
    if (items.length === 0) {
      setError("Bitte mindestens ein Produkt wählen.");
      return;
    }
    const res = await fetch("/api/pickup-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: "Theke",
        customerEmail: "theke@urbanfoodnet.ch",
        channel: "COUNTER",
        paymentMethod: posPayment,
        items,
      }),
    });
    if (res.ok) {
      setQuantities({});
      setCashReceived("");
      setPosDone("Verkauf erfasst: " + new Date().toLocaleTimeString("de-CH"));
      setError("");
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Verkauf fehlgeschlagen.");
    }
  }

  const byDate = new Map<string, BoardOrder[]>();
  for (const o of orders) {
    const list = byDate.get(o.pickupDate) ?? [];
    list.push(o);
    byDate.set(o.pickupDate, list);
  }

  const posTotal = products.reduce((s, p) => s + (quantities[p.id] ?? 0) * p.salePriceCents, 0);
  const receivedCents = Math.round(parseFloat(cashReceived.replace(",", ".")) * 100) || 0;
  const changeCents = receivedCents - posTotal;

  return (
    <>
      <h1>Bestelltafel – URBANFOOD & Coffee</h1>
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}

      <div style={{ display: "flex", gap: "6px", margin: "12px 0 16px", flexWrap: "wrap" }}>
        {([["bestellungen", "Bestellungen"], ["archiv", "Archiv"], ["pos", "Theke"]] as const).map(
          ([k, label]) => (
            <button
              key={k}
              onClick={() => setTab(k)}
              style={{
                opacity: tab === k ? 1 : 0.6,
                outline: tab === k ? "2px solid #ffb347" : "none",
              }}
            >
              {label}
            </button>
          ),
        )}
      </div>

      {tab === "bestellungen" && (
        <>
          <h2>Tagesproduktion (kommende 7 Tage)</h2>
          <ProductionOverview canConfirm />

          <h2 style={{ marginTop: "1.5rem" }}>Offene Abholungen</h2>
          {[...byDate.entries()].map(([date, list]) => (
            <div key={date} style={{ marginBottom: "1.2rem" }}>
              <h3 style={{ marginBottom: "8px" }}>{date}</h3>
              {list.map((o) => (
                <div key={o.id} className="card" style={{ marginBottom: "8px" }}>
                  <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
                    <strong style={{ fontSize: "1.1rem" }}>{o.pickupTime}</strong>
                    <span>{o.customerName}</span>
                    <span style={{ color: "#ffb347" }}>{ORDER_STATUS_LABELS[o.status]}</span>
                    {o.notes && (
                      <span style={{ color: "#8f867a", fontSize: "0.9rem" }}>{o.notes}</span>
                    )}
                  </div>
                  <ul style={{ margin: "6px 0", paddingLeft: "18px" }}>
                    {o.items.map((i, index) => (
                      <li key={`${i.productName}-${index}`}>{i.quantity}× {i.productName}</li>
                    ))}
                  </ul>
                  {NEXT[o.status] && (
                    <button onClick={() => advance(o.id, NEXT[o.status].to)}>
                      {NEXT[o.status].label}
                    </button>
                  )}
                  {o.status === "READY" && (
                    <span style={{ display: "inline-flex", gap: "6px", alignItems: "center", flexWrap: "wrap" }}>
                      <select
                        value={payment[o.id] ?? ""}
                        onChange={(e) => setPayment({ ...payment, [o.id]: e.target.value })}
                      >
                        <option value="">Zahlungsart…</option>
                        {Object.entries(PAYMENT_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                      <button onClick={() => advance(o.id, "PICKED_UP")}>Abgeholt & bezahlt</button>
                    </span>
                  )}
                </div>
              ))}
            </div>
          ))}
          {orders.length === 0 && (
            <p style={{ color: "#8f867a" }}>Keine offenen Bestellungen.</p>
          )}
          <TomorrowSection canEdit={true} />
        </>
      )}

      {tab === "archiv" && (
        <>
          <h2>Erledigte Aufträge (letzte 10 Tage)</h2>
          {archive.length === 0 && (
            <p style={{ color: "#8f867a" }}>Noch nichts im Archiv.</p>
          )}
          {archive.map((o) => (
            <div key={o.id} className="card" style={{ marginBottom: "8px", opacity: 0.85 }}>
              <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
                <strong>{o.pickupDate}, {o.pickupTime}</strong>
                <span>{o.customerName}</span>
                <span style={{ color: "#8f867a" }}>{ORDER_STATUS_LABELS[o.status]}</span>
                {o.paymentMethod && (
                  <span style={{ color: "#8f867a", fontSize: "0.9rem" }}>
                    via {PAYMENT_LABELS[o.paymentMethod]}
                  </span>
                )}
                {o.channel === "COUNTER" && (
                  <span style={{ color: "#8f867a", fontSize: "0.9rem" }}>Theke</span>
                )}
              </div>
              <ul style={{ margin: "6px 0", paddingLeft: "18px", fontSize: "0.9rem" }}>
                {o.items.map((i, index) => (
                  <li key={`${i.productName}-${index}`}>{i.quantity}× {i.productName}</li>
                ))}
              </ul>
            </div>
          ))}
        </>
      )}

      {tab === "pos" && (
        <>
          <h2>Thekenverkauf erfassen</h2>
          {posDone && <p style={{ color: "#7dd87d" }}>{posDone}</p>}
          <form onSubmit={sellCounter}>
            {products.map((p) => (
              <div
                key={p.id}
                style={{ display: "flex", alignItems: "center", gap: "12px", padding: "6px 0", borderBottom: "1px solid #2c2620" }}
              >
                <div style={{ flex: 1 }}>
                  {p.name}
                  <span style={{ color: "#8f867a", fontSize: "0.9rem" }}>
                    {" · " + chfFmt(p.salePriceCents) + " · Lager " + p.stock}
                  </span>
                </div>
                <input
                  type="number"
                  min={0}
                  value={quantities[p.id] ?? ""}
                  onChange={(e) =>
                    setQuantities({ ...quantities, [p.id]: parseQty(e.target.value) })
                  }
                  style={{ width: "70px" }}
                />
              </div>
            ))}
            {posPayment === "CASH" && (
              <div style={{ marginTop: "10px", display: "flex", gap: "10px", alignItems: "center", flexWrap: "wrap" }}>
                <label style={{ margin: 0 }}>Erhaltener Betrag (CHF)</label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={cashReceived}
                  onChange={(e) => setCashReceived(e.target.value)}
                  style={{ width: "100px" }}
                />
                {receivedCents > 0 && (
                  <strong style={{ fontSize: "1.15rem" }}>
                    Rückgeld:{" "}
                    <span style={{ color: changeCents < 0 ? "#ff8a8a" : "#7dd87d" }}>
                      {chfFmt(Math.abs(changeCents))}
                    </span>
                    {changeCents < 0 && " (zu wenig!)"}
                  </strong>
                )}
              </div>
            )}
            <div style={{ display: "flex", gap: "10px", alignItems: "center", marginTop: "10px", flexWrap: "wrap" }}>
              <strong>Total: {chfFmt(posTotal)}</strong>
              <select value={posPayment} onChange={(e) => setPosPayment(e.target.value)}>
                {Object.entries(PAYMENT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>{label}</option>
                ))}
              </select>
              <button type="submit">Verkauf erfassen</button>
            </div>
          </form>
        </>
      )}
    </>
  );
}
