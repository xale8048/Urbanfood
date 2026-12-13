"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Vendor = { id: string; name: string };
type Props = {
  bookingId: string;
  status: string;
  vendorIds: string[];
  vendors: Vendor[];
  role: "ADMIN" | "VENDOR";
  multiple?: boolean;
  vendorConfirmed?: boolean;
};

export default function BookingRowActions({ bookingId, status, vendorIds, vendors, role, multiple = false, vendorConfirmed = false }: Props) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(url: string, method: string, body?: object) {
    setBusy(true); setMsg("");
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg("Fehler: " + (data.error ?? res.status)); return; }
      setMsg(data.mailSent === null ? "Zugewiesen – keine Betreiber-E-Mail hinterlegt" : data.mailSent === false ? "Gespeichert – mindestens eine E-Mail wurde nur protokolliert" : "OK");
      router.refresh();
    } catch { setMsg("Netzwerkfehler"); } finally { setBusy(false); }
  }

  async function assign(fd: FormData) {
    const selected = fd.getAll("vendorIds").map(String).filter(Boolean);
    if (selected.length) await call(`/api/bookings/${bookingId}/assign`, "POST", { vendorIds: selected });
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
      {role === "ADMIN" && (status === "REQUESTED" || status === "ASSIGNED") && (
        <form action={assign} style={{ display: "inline", margin: 0 }}>
          {multiple && <label htmlFor={`vendors-${bookingId}`}>Foodstände für die Bestätigung auswählen</label>}
          <select
            id={`vendors-${bookingId}`}
            name="vendorIds"
            defaultValue={multiple ? vendorIds : vendorIds[0] ?? ""}
            required
            multiple={multiple}
            size={multiple ? Math.min(Math.max(vendors.length, 3), 6) : undefined}
            style={{ padding: "0.25rem", minWidth: multiple ? "260px" : undefined }}
          >
            {!multiple && <option value="" disabled>Foodstand wählen …</option>}
            {vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
          </select>
          {multiple && <small>Mehrere Einträge mit Ctrl/Cmd oder Umschalttaste auswählen. Eine Neuzuweisung setzt bisherige Zusagen zurück.</small>}
          <button type="submit" disabled={busy}>{status === "ASSIGNED" ? "Neu zuweisen und Bestätigungen senden" : "Zuweisen und Bestätigungen senden"}</button>
        </form>
      )}
      {role === "VENDOR" && status === "ASSIGNED" && !vendorConfirmed && (
        <button onClick={() => call(`/api/bookings/${bookingId}`, "PATCH", { status: "CONFIRMED" })} disabled={busy}>Für meinen Foodstand bestätigen</button>
      )}
      {role === "VENDOR" && vendorConfirmed && <span>Bereits von dir bestätigt</span>}
      <Link href={`/dashboard/bookings/${bookingId}`}>Details</Link>
      {msg && <span style={{ fontSize: "0.8rem" }}>{msg}</span>}
    </div>
  );
}
