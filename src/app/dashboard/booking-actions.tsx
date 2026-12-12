"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Vendor = { id: string; name: string };

type Props = {
  bookingId: string;
  status: string;
  vendorId: string | null;
  vendors: Vendor[];
  role: "ADMIN" | "VENDOR";
};

export default function BookingRowActions({ bookingId, status, vendorId, vendors, role }: Props) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(url: string, method: string, body?: object) {
    setBusy(true);
    setMsg("");
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) {
      setMsg("Fehler: " + (data.error ?? res.status));
      return;
    }
    setMsg(data.mailSent === false ? "Gespeichert – Mail-Entwurf in Konsole (kein Resend-Key)" : "OK");
    router.refresh();
  }

  async function assign(fd: FormData) {
    const vid = fd.get("vendorId");
    if (!vid) return;
    await call(`/api/bookings/${bookingId}/assign`, "POST", { vendorId: vid });
  }

  async function patch(body: object) {
    await call(`/api/bookings/${bookingId}`, "PATCH", body);
  }

  const selectStyle = { padding: "0.2rem", marginRight: "0.4rem" } as const;

  if (role === "VENDOR") {
    return (
      <div>
        {status === "ASSIGNED" && (
          <button onClick={() => patch({ status: "CONFIRMED" })} disabled={busy}>Bestaetigen</button>
        )}
        {msg && <div style={{ fontSize: "0.8rem", color: "#8f867a" }}>{msg}</div>}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem", alignItems: "center" }}>
      {status === "REQUESTED" && (
        <form action={assign} style={{ display: "inline" }}>
          <select name="vendorId" defaultValue={vendorId ?? ""} style={selectStyle} required>
            <option value="" disabled>Foodstand waehlen...</option>
            {vendors.map((v) => (
              <option key={v.id} value={v.id}>{v.name}</option>
            ))}
          </select>
          <button type="submit" disabled={busy}>Zuweisen + Mail</button>
        </form>
      )}

      {status === "ASSIGNED" && (
        <button onClick={() => patch({ status: "CONFIRMED" })} disabled={busy}>Bestaetigt</button>
      )}
      {status === "CONFIRMED" && (
        <button onClick={() => patch({ status: "COMPLETED" })} disabled={busy}>Abschliessen</button>
      )}
      {status !== "CANCELLED" && status !== "COMPLETED" && (
        <button onClick={() => patch({ status: "CANCELLED" })} disabled={busy}>Stornieren</button>
      )}

      {msg && <span style={{ fontSize: "0.8rem", color: "#8f867a" }}>{msg}</span>}
    </div>
  );
}
