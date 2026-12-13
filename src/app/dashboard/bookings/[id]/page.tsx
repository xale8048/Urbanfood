import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { currentDatabaseUser } from "@/lib/access";
import { prisma } from "@/lib/db";
import { experienceLabel } from "@/lib/experiences";
import { bookingVendorIds, bookingVendorInclude, bookingVendorNames, hasVendorAccess } from "@/lib/booking-vendors";
import BookingRowActions from "../../booking-actions";
import BookingEditor from "./booking-editor";

export const dynamic = "force-dynamic";
const chf = (cents: number) => `CHF ${(cents / 100).toFixed(2)}`;
const statusLabels: Record<string, string> = {
  REQUESTED: "Angefragt", ASSIGNED: "Zugewiesen", CONFIRMED: "Bestätigt",
  COMPLETED: "Abgeschlossen", CANCELLED: "Storniert",
};

export default async function BookingDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await currentDatabaseUser();
  if (!user) redirect("/login");
  if (user.role === "CUSTOMER") redirect("/dashboard");
  const { id } = await params;
  const booking = await prisma.booking.findUnique({
    where: { id },
    include: { ...bookingVendorInclude, activities: { orderBy: { createdAt: "desc" } } },
  });
  if (!booking || (user.role === "VENDOR" && !hasVendorAccess(booking, user.vendorId))) notFound();
  const vendors = user.role === "ADMIN"
    ? await prisma.vendor.findMany({ where: { active: true }, orderBy: { name: "asc" } })
    : [];
  const vendorIds = bookingVendorIds(booking);
  const ownAssignment = booking.vendorAssignments.find((assignment) => assignment.vendorId === user.vendorId);

  return (
    <>
      <p><Link href="/dashboard">← Zurück zum Dashboard</Link></p>
      <h1>Buchung: {booking.customerName}</h1>
      <p>Anlass: <strong>{experienceLabel(booking.experience)}</strong> · Status: <strong>{statusLabels[booking.status]}</strong>{booking.source === "MANUAL" && " · Manuell erfasst"}</p>
      <p><Link href={`/status/${booking.publicToken}`} target="_blank">Persönlichen Kundenstatus öffnen</Link></p>
      {user.role === "ADMIN" ? (
        <>
          <h2>Daten bearbeiten</h2>
          <BookingEditor key={`${booking.id}-${booking.status}-${vendorIds.join("-")}`} booking={{
            id: booking.id, customerName: booking.customerName, customerCompany: booking.customerCompany,
            customerEmail: booking.customerEmail, customerPhone: booking.customerPhone,
            billingAddress: booking.billingAddress, eventAddress: booking.eventAddress,
            eventDate: booking.eventDate.toISOString().slice(0, 10), experience: booking.experience, guests: booking.guests,
            amount: (booking.amountCents / 100).toFixed(2), message: booking.message,
            internalNotes: booking.internalNotes, status: booking.status, vendorIds,
          }} vendors={vendors.map((vendor) => ({ id: vendor.id, name: vendor.name }))} />
        </>
      ) : (
        <div className="card">
          <h2>Angaben für deinen Foodstand</h2>
          <p>{booking.eventDate.toLocaleDateString("de-CH")} · {booking.guests} Gäste · {chf(booking.amountCents)}</p>
          {booking.customerCompany && <p><strong>Firma:</strong> {booking.customerCompany}</p>}
          {booking.customerEmail && <p><strong>E-Mail:</strong> {booking.customerEmail}</p>}
          {booking.customerPhone && <p><strong>Telefon:</strong> {booking.customerPhone}</p>}
          {booking.eventAddress && <p><strong>Veranstaltungsort:</strong> {booking.eventAddress}</p>}
          {booking.message && <p><strong>Anforderungen:</strong> {booking.message}</p>}
        </div>
      )}

      <h2 style={{ marginTop: "2rem" }}>Foodstände und Bestätigungen</h2>
      <p>Ausgewählt: <strong>{bookingVendorNames(booking, "Noch nicht zugewiesen")}</strong></p>
      {booking.vendorAssignments.length > 0 && <ul>
        {booking.vendorAssignments.map((assignment) => <li key={assignment.id}>
          {assignment.vendor.name}: <strong>{statusLabels[assignment.status]}</strong>
          {assignment.confirmedAt && ` · ${assignment.confirmedAt.toLocaleString("de-CH")}`}
        </li>)}
      </ul>}
      <BookingRowActions bookingId={booking.id} status={booking.status} vendorIds={vendorIds}
        vendors={vendors.map((vendor) => ({ id: vendor.id, name: vendor.name }))} role={user.role}
        multiple={user.role === "ADMIN"} vendorConfirmed={ownAssignment?.status === "CONFIRMED"} />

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
