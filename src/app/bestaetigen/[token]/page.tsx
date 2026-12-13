import { prisma } from "@/lib/db";
import { experienceLabel } from "@/lib/experiences";
import { bookingVendorInclude } from "@/lib/booking-vendors";
import ConfirmButton from "./confirm-button";

export const dynamic = "force-dynamic";

export default async function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const booking = await prisma.booking.findFirst({
    where: { OR: [{ confirmToken: token }, { vendorAssignments: { some: { confirmToken: token } } }] },
    include: bookingVendorInclude,
  });
  if (!booking) return <><h1>Link ungültig</h1><p>Dieser Bestätigungs-Link ist ungültig oder wurde bereits verwendet.</p></>;
  const assignment = booking.vendorAssignments.find((item) => item.confirmToken === token);
  if (booking.vendorAssignments.length > 0 && !assignment) {
    return <><h1>Link ungültig</h1><p>Dieser Bestätigungs-Link ist ungültig oder wurde bereits verwendet.</p></>;
  }
  return (
    <section className="narrow">
      <h1>Auftrag prüfen und bestätigen</h1>
      <p>Beim Öffnen dieser Seite wurde noch nichts verändert.</p>
      <div className="card">
        <p><strong>Kunde:</strong> {booking.customerName}</p>
        <p><strong>Anlass:</strong> {experienceLabel(booking.experience)}</p>
        <p><strong>Datum:</strong> {booking.eventDate.toLocaleDateString("de-CH")}</p>
        <p><strong>Gäste:</strong> {booking.guests}</p>
        {booking.eventAddress && <p><strong>Veranstaltungsort:</strong> {booking.eventAddress}</p>}
        <p><strong>Euer Foodstand:</strong> {assignment?.vendor.name ?? booking.vendor?.name}</p>
      </div>
      {booking.status === "ASSIGNED" && (!assignment || assignment.status === "ASSIGNED")
        ? <ConfirmButton token={token} />
        : <p>Dieser Auftrag hat bereits den Status {booking.status}.</p>}
    </section>
  );
}
