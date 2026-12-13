import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentDatabaseUser } from "@/lib/access";
import { prisma } from "@/lib/db";
import { experienceLabel } from "@/lib/experiences";
import BookingRowActions from "../../booking-actions";
import BookingEditor from "./booking-editor";

export const dynamic = "force-dynamic";
const chf = (cents: number) => `CHF ${(cents / 100).toFixed(2)}`;

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentDatabaseUser();
  if (!user) redirect("/login");
  if (user.role === "CUSTOMER") redirect("/dashboard");
  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id }, include: { vendor: true, activities: { orderBy: { createdAt: "desc" } } },
  });
  if (!booking || (user.role === "VENDOR" && booking.vendorId !== user.vendorId)) notFound();
  const vendors = user.role === "ADMIN"
    ? await prisma.vendor.findMany({ where: { active: true }, orderBy: { name: "asc" } })
    : [];

  return (
    <>
      <p><Link href="/dashboard">← Zurück zum Dashboard</Link></p>
      <h1>Buchung: {booking.customerName}</h1>
      <p>Anlass: <strong>{experienceLabel(booking.experience)}</strong></p>
      <p><Link href={`/status/${booking.publicToken}`} target="_blank">Persönlichen Kundenstatus öffnen</Link></p>
      {user.role === "ADMIN" ? (
        <>
          <h2>Daten bearbeiten</h2>
          <BookingEditor booking={{
            id: booking.id, customerName: booking.customerName, customerEmail: booking.customerEmail,
            eventDate: booking.eventDate.toISOString().slice(0, 10), experience: booking.experience, guests: booking.guests,
            amount: (booking.amountCents / 100).toFixed(2), message: booking.message,
            internalNotes: booking.internalNotes, status: booking.status,
          }} />
        </>
      ) : (
        <div className="card">
          <p>{booking.eventDate.toLocaleDateString("de-CH")} · {booking.guests} Gäste · {chf(booking.amountCents)}</p>
          <p>{booking.message}</p>
        </div>
      )}

      <h2 style={{ marginTop: "2rem" }}>Foodstand und Bestätigung</h2>
      <p>Aktuell: <strong>{booking.vendor?.name ?? "Noch nicht zugewiesen"}</strong></p>
      <BookingRowActions bookingId={booking.id} status={booking.status} vendorId={booking.vendorId}
        vendors={vendors.map((v) => ({ id: v.id, name: v.name }))} role={user.role} />

      <h2 style={{ marginTop: "2rem" }}>Verlauf ({booking.activities.length})</h2>
      {booking.activities.length === 0 ? <p>Noch keine Einträge.</p> : (
        <ul>{booking.activities.map((activity) => (
          <li key={activity.id} style={{ marginBottom: "0.8rem" }}>
            <strong>{activity.createdAt.toLocaleString("de-CH")}</strong><br />
            {activity.action}: {activity.details}
          </li>
        ))}</ul>
      )}
    </>
  );
}
