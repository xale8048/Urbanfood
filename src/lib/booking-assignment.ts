import { randomBytes } from "crypto";
import type { Booking, Vendor } from "@prisma/client";
import { prisma } from "@/lib/db";
import { appUrl, sendMail } from "@/lib/mail";
import { notifyBookingStatus } from "@/lib/booking-notifications";
import { bookingVendorInclude } from "@/lib/booking-vendors";
import { experienceLabel } from "@/lib/experiences";

const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

export async function assignBookingVendors(booking: Booking, vendors: Vendor[], adminEmail: string) {
  if (!vendors.length) throw new Error("Mindestens ein Foodstand ist erforderlich");
  const assignments = vendors.map((vendor) => ({ vendor, confirmToken: randomBytes(24).toString("hex") }));
  const updated = await prisma.$transaction(async (tx) => {
    await tx.bookingVendor.deleteMany({ where: { bookingId: booking.id } });
    await tx.bookingVendor.createMany({
      data: assignments.map(({ vendor, confirmToken }) => ({
        bookingId: booking.id, vendorId: vendor.id, status: "ASSIGNED", confirmToken,
      })),
    });
    return tx.booking.update({
      where: { id: booking.id },
      data: { vendorId: vendors[0].id, status: "ASSIGNED", confirmToken: assignments[0].confirmToken },
      include: bookingVendorInclude,
    });
  });
  await prisma.activity.create({
    data: {
      action: "BOOKING_ASSIGNED",
      details: `Zugewiesen an ${vendors.map((vendor) => vendor.name).join(", ")} · Admin: ${adminEmail}`,
      bookingId: booking.id,
    },
  });

  const mailResults = await Promise.all(assignments.map(async ({ vendor, confirmToken }) => {
    if (!vendor.email) return null;
    const confirmUrl = `${appUrl()}/bestaetigen/${confirmToken}`;
    const mail = await sendMail({
      to: vendor.email,
      subject: `Catering-Auftrag: ${booking.customerName}, ${booking.eventDate.toLocaleDateString("de-CH")}`,
      text: [
        `Hallo ${vendor.name}`, "", "Catering-Auftrag für euren Foodstand:", "",
        `Kunde: ${booking.customerName}`,
        booking.customerPhone ? `Telefon: ${booking.customerPhone}` : "",
        `Anlass: ${experienceLabel(booking.experience)}`,
        `Datum: ${booking.eventDate.toLocaleDateString("de-CH")}`,
        booking.eventAddress ? `Veranstaltungsort: ${booking.eventAddress}` : "",
        `Gäste: ${booking.guests}`, `Betrag: ${chf(booking.amountCents)}`,
        booking.message ? `Nachricht: ${booking.message}` : "", "",
        "Bitte öffne den Link und bestätige den Auftrag ausdrücklich:", confirmUrl, "", "Dein URBANFOOD-System",
      ].filter(Boolean).join("\n"),
    });
    return mail.delivered;
  }));
  const attempted = mailResults.filter((result): result is boolean => result !== null);
  const mailSent = attempted.length === 0 ? null : attempted.every(Boolean);
  await notifyBookingStatus(updated);
  return { booking: updated, mailSent };
}
