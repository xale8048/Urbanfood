"use client";

import { useState } from "react";
import {
  PRODUCT_CATEGORIES,
  PAYMENT_LABELS,
  ORDER_STATUS_LABELS,
  CHANNEL_LABELS,
  chfFmt,
} from "@/lib/coffee";
import ProductionOverview from "./production-overview";

export type CoffeeProductDTO = {
  id: string;
  name: string;
  category: string;
  purchasePriceCents: number;
  salePriceCents: number;
  stock: number;
  unit: string;
  active: boolean;
  supplierId: string | null;
  supplierName: string | null;
};

export type CoffeeOrderDTO = {
  id: string;
  customerName: string;
  pickupDate: string;
  pickupTime: string;
  status: string;
  channel: string;
  paymentMethod: string;
  notes: string;
  totalCents: number;
  items: { productName: string; quantity: number; priceCents: number }[];
};

export type CoffeeStatsDTO = {
  todayRevenueCents: number;
  totalRevenueCents: number;
  todayMarginCents: number;
  totalMarginCents: number;
  byMethod: { method: string; cents: number }[];
  top: { name: string; quantity: number; revenue: number }[];
};

export default function CoffeeSection({
  products: initialProducts,
  orders: initialOrders,
  stats,
  suppliers,
}: {
  products: CoffeeProductDTO[];
  orders: CoffeeOrderDTO[];
  stats: CoffeeStatsDTO | null;
  suppliers: { id: string; companyName: string }[];
}) {
  const [products, setProducts] = useState(initialProducts);
  const [orders, setOrders] = useState(initialOrders);
  const [showNew, setShowNew] = useState(false);
  const [restock, setRestock] = useState<Record<string, string>>({});
  const [error, setError] = useState("");

  const margin = (p: CoffeeProductDTO) =>
    p.purchasePriceCents > 0
      ? Math.round(((p.salePriceCents - p.purchasePriceCents) / p.purchasePriceCents) * 100)
      : 0;

  async function createProduct(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        category: fd.get("category"),
        purchasePriceCents: Math.round(parseFloat(String(fd.get("ek") || "0")) * 100),
        salePriceCents: Math.round(parseFloat(String(fd.get("vk") || "0")) * 100),
        stock: parseInt(String(fd.get("stock") || "0"), 10),
        unit: fd.get("unit"),
        supplierId: String(fd.get("supplierId") || "") || null,
      }),
    });
    if (res.ok) {
      const created = await res.json();
      setProducts([...products, {
        ...created,
        supplierName: suppliers.find((s) => s.id === created.supplierId)?.companyName ?? null,
      }]);
      setShowNew(false);
      e.currentTarget.reset();
      setError("");
    } else {
      setError("Produkt konnte nicht erstellt werden.");
    }
  }

  async function updateProduct(id: string, body: Record<string, unknown>) {
    const res = await fetch("/api/products/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      const updated = await res.json();
      setProducts(products.map((p) => (p.id === id ? {
        ...p,
        ...updated,
        supplierName: "supplierId" in body
          ? suppliers.find((s) => s.id === updated.supplierId)?.companyName ?? null
          : p.supplierName,
      } : p)));
      setError("");
    } else {
      setError("Speichern fehlgeschlagen.");
    }
  }

  async function bookPurchase(id: string) {
    const qty = parseInt(restock[id] || "0", 10);
    if (qty <= 0) return;
    const res = await fetch("/api/products/" + id + "/stock", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ delta: qty, reason: "Einkauf eingebucht" }),
    });
    if (res.ok) {
      const updated = await res.json();
      setProducts(products.map((p) => (p.id === id ? { ...p, stock: updated.stock } : p)));
      setRestock({ ...restock, [id]: "" });
    } else {
      setError("Einkauf konnte nicht eingebucht werden.");
    }
  }

  async function transition(id: string, status: string) {
    const res = await fetch("/api/pickup-orders/" + id, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "Aenderung fehlgeschlagen.");
      return;
    }
    const updated = await res.json();
    setOrders(orders.map((o) => (o.id === id ? { ...o, status: updated.status } : o)));
    setError("");
  }

  const needsAction = orders.filter((o) => o.status === "PLACED");

  return (
    <>
      <p style={{ color: "#8f867a", fontSize: "0.9rem", maxWidth: "640px" }}>
        Dein Coffee-Bereich: Produkte mit Einkaufs-/Verkaufspreis und Lager,
        Abholbestellungen freigeben, Wareneinsatz und Umsatz im Blick.
      </p>
      {error && <p style={{ color: "#ff8a8a" }}>{error}</p>}

      {stats && (
        <div className="stats">
          <div className="stat"><div>Umsatz heute</div><div className="value">{chfFmt(stats.todayRevenueCents)}</div></div>
          <div className="stat"><div>Umsatz total</div><div className="value">{chfFmt(stats.totalRevenueCents)}</div></div>
          <div className="stat"><div>Marge heute</div><div className="value">{chfFmt(stats.todayMarginCents)}</div></div>
          <div className="stat"><div>Marge total</div><div className="value">{chfFmt(stats.totalMarginCents)}</div></div>
        </div>
      )}

      {stats && stats.byMethod.some((m) => m.cents > 0) && (
        <p style={{ fontSize: "0.9rem", color: "#8f867a" }}>
          Zahlungsarten:{" "}
          {stats.byMethod
            .filter((m) => m.cents > 0)
            .map((m) => PAYMENT_LABELS[m.method] + " " + chfFmt(m.cents))
            .join(" · ")}
        </p>
      )}

      <h3>Abholbestellungen ({needsAction.length} warten)</h3>
      <table>
        <thead>
          <tr><th>Kunde</th><th>Abholung</th><th>Positionen</th><th>Total</th><th>Herkunft</th><th>Status</th><th>Aktionen</th></tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id}>
              <td>
                <strong>{o.customerName}</strong>
                {o.notes && <div style={{ fontSize: "0.8rem", color: "#8f867a" }}>{o.notes}</div>}
              </td>
              <td>{o.pickupDate}, {o.pickupTime}</td>
              <td>
                {o.items.map((i) => (
                  <div key={i.productName} style={{ fontSize: "0.85rem" }}>
                    {i.quantity}× {i.productName}
                  </div>
                ))}
              </td>
              <td>{chfFmt(o.totalCents)}</td>
              <td>{CHANNEL_LABELS[o.channel] ?? o.channel}</td>
              <td>
                {ORDER_STATUS_LABELS[o.status] ?? o.status}
                {o.paymentMethod && (
                  <div style={{ fontSize: "0.8rem", color: "#8f867a" }}>
                    via {PAYMENT_LABELS[o.paymentMethod]}
                  </div>
                )}
              </td>
              <td>
                {o.status === "PLACED" && (
                  <>
                    <button onClick={() => transition(o.id, "CONFIRMED")}>Bestätigen</button>
                    <button style={{ marginLeft: "6px" }} onClick={() => transition(o.id, "CANCELLED")}>Ablehnen</button>
                  </>
                )}
                {o.status === "CONFIRMED" && <span style={{ fontSize: "0.85rem", color: "#8f867a" }}>in Vorbereitung</span>}
                {o.status === "PICKED_UP" && <span style={{ fontSize: "0.85rem", color: "#7dd87d" }}>bezahlt</span>}
                {(o.status === "PREPARING" || o.status === "READY") && (
                  <span style={{ fontSize: "0.85rem", color: "#ffb347" }}>läuft</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <h3 style={{ marginTop: "2rem" }}>Tagesproduktion (kommende 7 Tage)</h3>
      <p style={{ fontSize: "0.85rem", color: "#8f867a", margin: "0 0 8px" }}>
        Gesamtmengen pro Abholtag. Staff bestätigt die Tagesbestellung (bis 14:45),
        der Agent mailt sie um 16:00 an die Lieferanten. Lieferanten-E-Mail: Stammdaten unten.
      </p>
      <ProductionOverview canConfirm />

      <h3 style={{ marginTop: "2rem" }}>Produkte</h3>
      <button style={{ marginBottom: "10px" }} onClick={() => setShowNew(!showNew)}>
        {showNew ? "Abbrechen" : "Neues Produkt"}
      </button>
      {showNew && (
        <form onSubmit={createProduct} style={{ maxWidth: "480px", marginBottom: "14px" }}>
          <label>Name *</label>
          <input name="name" required />
          <label>Kategorie</label>
          <select name="category" defaultValue="Backwaren">
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <label>Einkaufspreis (CHF)</label>
          <input name="ek" type="number" step="0.05" min="0" />
          <label>Verkaufspreis (CHF)</label>
          <input name="vk" type="number" step="0.05" min="0" />
          <label>Lagerbestand</label>
          <input name="stock" type="number" min="0" defaultValue="0" />
          <label>Einheit</label>
          <input name="unit" defaultValue="Stück" />
          <label>Lieferant</label>
          <select name="supplierId" defaultValue="">
            <option value="">– kein Lieferant –</option>
            {suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName}</option>)}
          </select>
          <button type="submit">Produkt speichern</button>
        </form>
      )}
      <table>
        <thead>
          <tr><th>Produkt</th><th>Kategorie</th><th>Lieferant</th><th>EK</th><th>VK</th><th>Marge</th><th>Lager</th><th>Einkauf</th><th>Aktiv</th></tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td><strong>{p.name}</strong></td>
              <td>{p.category}</td>
              <td>
                <select
                  aria-label={`Lieferant ${p.name}`}
                  value={p.supplierId ?? ""}
                  onChange={(e) => updateProduct(p.id, { supplierId: e.target.value || null })}
                >
                  <option value="">– kein Lieferant –</option>
                  {suppliers.map((s) => <option key={s.id} value={s.id}>{s.companyName}</option>)}
                </select>
              </td>
              <td>{chfFmt(p.purchasePriceCents)}</td>
              <td>{chfFmt(p.salePriceCents)}</td>
              <td>{margin(p)}%</td>
              <td style={{ color: p.stock < 10 ? "#ff8a8a" : undefined }}>{p.stock} {p.unit}</td>
              <td>
                <input
                  type="number"
                  min="0"
                  placeholder="Menge"
                  value={restock[p.id] ?? ""}
                  onChange={(e) => setRestock({ ...restock, [p.id]: e.target.value })}
                  style={{ width: "70px" }}
                />
                <button style={{ marginLeft: "4px" }} onClick={() => bookPurchase(p.id)}>+</button>
              </td>
              <td>
                <input
                  type="checkbox"
                  checked={p.active}
                  onChange={(e) => updateProduct(p.id, { active: e.target.checked })}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {stats && stats.top.length > 0 && (
        <>
          <h3 style={{ marginTop: "2rem" }}>Top-Artikel (nach Umsatz)</h3>
          <table>
            <thead>
              <tr><th>Artikel</th><th>Verkauft</th><th>Umsatz</th></tr>
            </thead>
            <tbody>
              {stats.top.map((t) => (
                <tr key={t.name}>
                  <td>{t.name}</td>
                  <td>{t.quantity}</td>
                  <td>{chfFmt(t.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </>
  );
}
