import { prisma } from "@/lib/db";
import { experienceLabel } from "@/lib/experiences";
import ConfirmButton from "./confirm-button";

export const dynamic = "force-dynamic";

export default async function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const booking = await prisma.booking.findUnique({ where: { confirmToken: token }, include: { vendor: true } });
  if (!booking) return <><h1>Link ungültig</h1><p>Dieser Bestätigungs-Link ist ungültig oder wurde bereits verwendet.</p></>;
  return (
    <section className="narrow">
      <h1>Auftrag prüfen und bestätigen</h1>
      <p>Beim Öffnen dieser Seite wurde noch nichts verändert.</p>
      <div className="card">
        <p><strong>Kunde:</strong> {booking.customerName}</p>
        <p><strong>Anlass:</strong> {experienceLabel(booking.experience)}</p>
        <p><strong>Datum:</strong> {booking.eventDate.toLocaleDateString("de-CH")}</p>
        <p><strong>Gäste:</strong> {booking.guests}</p>
        <p><strong>Foodstand:</strong> {booking.vendor?.name}</p>
      </div>
      {booking.status === "ASSIGNED" ? <ConfirmButton token={token} /> : <p>Dieser Auftrag hat bereits den Status {booking.status}.</p>}
    </section>
  );
}
