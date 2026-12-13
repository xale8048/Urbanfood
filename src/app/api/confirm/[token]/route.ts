import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { notifyBookingStatus } from "@/lib/booking-notifications";
import { bookingVendorInclude } from "@/lib/booking-vendors";

export async function POST(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const booking = await prisma.booking.findFirst({
    where: { OR: [{ confirmToken: token }, { vendorAssignments: { some: { confirmToken: token } } }] },
    include: bookingVendorInclude,
  });
  if (!booking) return NextResponse.json({ error: "Link ungültig oder bereits verwendet" }, { status: 404 });
  const assignment = booking.vendorAssignments.find((item) => item.confirmToken === token);
  if (booking.vendorAssignments.length > 0 && !assignment) {
    return NextResponse.json({ error: "Link ungültig oder bereits verwendet" }, { status: 404 });
  }
  if (booking.status !== "ASSIGNED" || (assignment && assignment.status !== "ASSIGNED")) {
    return NextResponse.json({ error: "Dieser Auftrag kann nicht bestätigt werden." }, { status: 409 });
  }
  const updated = await prisma.$transaction(async (tx) => {
    if (assignment) await tx.bookingVendor.update({
      where: { id: assignment.id },
      data: { status: "CONFIRMED", confirmToken: null, confirmedAt: new Date() },
    });
    const assignments = await tx.bookingVendor.findMany({ where: { bookingId: booking.id } });
    const allConfirmed = assignments.length === 0 || assignments.every((item) => item.status === "CONFIRMED");
    return tx.booking.update({
      where: { id: booking.id },
      data: { status: allConfirmed ? "CONFIRMED" : "ASSIGNED", confirmToken: null },
      include: bookingVendorInclude,
    });
  });
  await prisma.activity.create({
    data: {
      action: "BOOKING_CONFIRMED",
      details: `Bestätigungs-Link für ${assignment?.vendor.name ?? booking.vendor?.name ?? "Foodstand"} verwendet (${booking.customerName})`,
      bookingId: booking.id,
    },
  });
  if (updated.status === "CONFIRMED") await notifyBookingStatus(updated);
  return NextResponse.json({ ok: true, allConfirmed: updated.status === "CONFIRMED" });
}
