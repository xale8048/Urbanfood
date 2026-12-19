"use client";

import { useEffect, useState } from "react";
import { DayProductionDTO } from "@/lib/coffee";

export default function ProductionOverview({
  canConfirm,
}: {
  canConfirm: boolean; // Staff + Admin dürfen Tagesbestellung bestätigen
}) {
  const [days, setDays] = useState<DayProductionDTO[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [justConfirmed, setJustConfirmed] = useState("");

  async function load() {
    try {
      const res = await fetch("/api/coffee/production", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setDays(await res.json());
      setError("");
    } catch {
      setError("Tagesproduktion konnte nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    const t = setInterval(load, 60000); // minütlich frisch
    return () => clearInterval(t);
  }, []);

  async function confirm(date: string) {
    const res = await fetch("/api/production-day", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ date }),
    });
    if (res.ok) {
      setJustConfirmed(date);
      await load();
      setTimeout(() => setJustConfirmed(""), 4000);
    } else {
      setError("Bestätigung fehlgeschlagen.");
    }
  }

  if (loading) return <p style={{ color: "#8f867a" }}>Tagesproduktion wird geladen…</p>;
  if (error) return <p style={{ color: "#ff8a8a" }}>{error}</p>;

  return (
    <>
      {days.map((d) => (
        <div key={d.date} className="card" style={{ marginBottom: "10px" }}>
          <div style={{ display: "flex", gap: "12px", alignItems: "center", flexWrap: "wrap" }}>
            <strong style={{ fontSize: "1.05rem" }}>{d.label}</strong>
            <span style={{ color: "#8f867a", fontSize: "0.9rem" }}>
              {d.totalOrders} Bestellung{d.totalOrders === 1 ? "" : "en"}
              {d.openOrders > 0 && (
                <span style={{ color: "#ff8a8a" }}> · {d.openOrders} unbestätigt!</span>
              )}
            </span>
            {d.confirmed ? (
              <span style={{ color: "#7dd87d", fontSize: "0.9rem" }}>
                ✓ bestätigt{d.confirmedBy ? " von " + d.confirmedBy : ""}
                {d.confirmedAt ? " (" + d.confirmedAt + ")" : ""}
              </span>
            ) : (
              canConfirm && (
                <button onClick={() => confirm(d.date)}>
                  Tagesbestellung bestätigen
                </button>
              )
            )}
            {d.emailedAt && (
              <span style={{ color: "#8f867a", fontSize: "0.85rem" }}>
                Lieferanten-Mail: {d.emailedAt}
              </span>
            )}
            {justConfirmed === d.date && (
              <span style={{ color: "#7dd87d", fontSize: "0.9rem" }}>Bestätigt!</span>
            )}
          </div>
          {d.items.length > 0 ? (
            <div style={{ marginTop: "8px", fontSize: "0.95rem" }}>
              {d.items.map((i) => (
                <span
                  key={i.productName}
                  style={{
                    display: "inline-block", background: "#2c2620",
                    borderRadius: "6px", padding: "3px 10px",
                    margin: "2px 6px 2px 0",
                  }}
                >
                  {i.quantity}× {i.productName}
                </span>
              ))}
            </div>
          ) : (
            <div style={{ marginTop: "6px", color: "#8f867a", fontSize: "0.9rem" }}>
              Keine Bestellungen.
            </div>
          )}
        </div>
      ))}
    </>
  );
}
