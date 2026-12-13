"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";

type Vendor = { id: string; name: string };
type Props = { bookingId: string; status: string; vendorId: string | null; vendors: Vendor[]; role: "ADMIN" | "VENDOR" };

export default function BookingRowActions({ bookingId, status, vendors, role }: Props) {
  const router = useRouter();
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  async function call(url: string, method: string, body?: object) {
    setBusy(true); setMsg("");
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) { setMsg("Fehler: " + (data.error ?? res.status)); return; }
      setMsg(data.mailSent === null ? "Zugewiesen – keine Betreiber-E-Mail hinterlegt" : data.mailSent === false ? "Gespeichert – E-Mail als Entwurf protokolliert" : "OK");
      router.refresh();
    } catch { setMsg("Netzwerkfehler"); } finally { setBusy(false); }
  }

  async function assign(fd: FormData) {
    const vendorId = fd.get("vendorId");
    if (vendorId) await call(`/api/bookings/${bookingId}/assign`, "POST", { vendorId });
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", alignItems: "center" }}>
      {role === "ADMIN" && (status === "REQUESTED" || status === "ASSIGNED") && (
        <form action={assign} style={{ display: "inline", margin: 0 }}>
          <select name="vendorId" defaultValue="" required style={{ padding: "0.25rem" }}>
            <option value="" disabled>Foodstand wählen …</option>
            {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
          </select>
          <button type="submit" disabled={busy}>{status === "ASSIGNED" ? "Neu zuweisen" : "Zuweisen"}</button>
        </form>
      )}
      {role === "VENDOR" && status === "ASSIGNED" && (
        <button onClick={() => call(`/api/bookings/${bookingId}`, "PATCH", { status: "CONFIRMED" })} disabled={busy}>Bestätigen</button>
      )}
      <Link href={`/dashboard/bookings/${bookingId}`}>Details</Link>
      {msg && <span style={{ fontSize: "0.8rem" }}>{msg}</span>}
    </div>
  );
}
