import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { experienceLabel } from "@/lib/experiences";
import { bookingVendorNames } from "@/lib/booking-vendors";

export const dynamic = "force-dynamic";

const labels: Record<string, string> = {
  REQUESTED: "Angefragt – wir prüfen deine Anfrage",
  ASSIGNED: "An die ausgewählten Foodstände weitergeleitet",
  CONFIRMED: "Bestätigt",
  COMPLETED: "Durchgeführt",
  CANCELLED: "Storniert",
};

export default async function CustomerStatusPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const booking = await prisma.booking.findUnique({
    where: { publicToken: token },
    select: {
      customerName: true, eventDate: true, experience: true, guests: true, status: true,
      vendor: { select: { name: true } },
      vendorAssignments: { select: { vendor: { select: { name: true } } }, orderBy: { assignedAt: "asc" } },
    },
  });
  if (!booking) notFound();
  return (
    <section className="narrow">
      <h1>Status deiner Anfrage</h1>
      <p>Hallo {booking.customerName}</p>
      <div className="card">
        <h2>{labels[booking.status]}</h2>
        <p><strong>Anlass:</strong> {experienceLabel(booking.experience)}</p>
        <p><strong>Eventdatum:</strong> {booking.eventDate.toLocaleDateString("de-CH")}</p>
        <p><strong>Gäste:</strong> {booking.guests}</p>
        <p><strong>Foodstände:</strong> {bookingVendorNames(booking)}</p>
      </div>
      <p style={{ color: "#8f867a" }}>Bei Änderungen wird dieser Status aktualisiert. Interne Notizen und andere Anfragen sind hier nicht sichtbar.</p>
    </section>
  );
}
