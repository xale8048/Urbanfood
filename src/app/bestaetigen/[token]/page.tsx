import { prisma } from "@/lib/db";

export const dynamic = "force-dynamic";

const OK_TEXT: Record<string, string> = {
  CONFIRMED: "Danke! Der Auftrag ist bestaetigt.",
  ASSIGNED: "Danke! Der Auftrag ist bestaetigt.",
  COMPLETED: "Dieser Auftrag wurde bereits durchgefuehrt.",
  CANCELLED: "Dieser Auftrag wurde leider storniert.",
  REQUESTED: "Dieser Auftrag wurde zurueckgesetzt – bitte melde dich bei uns.",
};

export default async function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const booking = await prisma.booking.findUnique({ where: { confirmToken: token } });

  if (!booking) {
    return (
      <>
        <h1>Link ungueltig</h1>
        <p>Dieser Bestaetigungs-Link ist ungueltig oder wurde bereits verwendet.</p>
      </>
    );
  }

  if (booking.status === "ASSIGNED") {
    await prisma.booking.update({
      where: { id: booking.id },
      data: { status: "CONFIRMED", confirmToken: null },
    });
    await prisma.activity.create({
      data: {
        action: "BOOKING_CONFIRMED",
        details: `Per Bestaetigungs-Link von ${booking.customerName}`,
        bookingId: booking.id,
      },
    });
    booking.status = "CONFIRMED";
  }

  return (
    <>
      <h1>Auftrag bestaetigt</h1>
      <p>{OK_TEXT[booking.status]}</p>
      <p style={{ color: "#8f867a" }}>
        Kunde: {booking.customerName} –{" "}
        {booking.eventDate.toLocaleDateString("de-CH")}, {booking.guests} Gaeste
      </p>
    </>
  );
}
