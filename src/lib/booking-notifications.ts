import type { Booking, Vendor } from "@prisma/client";
import { adminEmail } from "@/lib/menu-notifications";
import { appUrl, sendMail } from "@/lib/mail";
import { experienceLabel } from "@/lib/experiences";
import { bookingVendorNames } from "@/lib/booking-vendors";

const statusLabels: Record<string, string> = {
  REQUESTED: "Angefragt", ASSIGNED: "Zugewiesen", CONFIRMED: "Bestätigt",
  COMPLETED: "Abgeschlossen", CANCELLED: "Storniert",
};

type BookingForNotification = Booking & {
  vendor: Vendor | null;
  vendorAssignments?: Array<{ vendor: Vendor }>;
};

export function publicStatusUrl(token: string) {
  return `${appUrl()}/status/${token}`;
}

export async function notifyBookingCreated(booking: BookingForNotification) {
  const url = publicStatusUrl(booking.publicToken);
  const customerMail = booking.customerEmail ? await sendMail({
    to: booking.customerEmail,
    subject: "Deine URBANFOOD-Anfrage ist eingegangen",
    text: [
      `Hallo ${booking.customerName}`, "",
      "Danke für deine Catering-Anfrage. Du kannst den aktuellen Stand jederzeit hier ansehen:", url, "",
      `Anlass: ${experienceLabel(booking.experience)}`,
      `Eventdatum: ${booking.eventDate.toLocaleDateString("de-CH")}`,
      `Gäste: ${booking.guests}`,
      `Foodstände: ${bookingVendorNames(booking, "Noch offen")}`, "", "Dein URBANFOOD-Team",
    ].join("\n"),
  }) : { delivered: null };
  const adminMail = await sendMail({
    to: adminEmail(), subject: `Neue Catering-Anfrage: ${booking.customerName}`,
    text: [
      booking.source === "MANUAL" ? "Eine manuelle Buchung wurde erfasst." : "Eine neue Anfrage ist eingegangen.", "",
      `Kunde: ${booking.customerName}`,
      `E-Mail: ${booking.customerEmail || "Nicht hinterlegt"}`,
      `Telefon: ${booking.customerPhone || "Nicht hinterlegt"}`,
      `Datum: ${booking.eventDate.toLocaleDateString("de-CH")}`,
      `Gäste: ${booking.guests}`, "", `Bearbeiten: ${appUrl()}/dashboard/bookings/${booking.id}`,
    ].join("\n"),
  });
  return { customerMail, adminMail };
}

export async function notifyBookingStatus(booking: BookingForNotification) {
  if (!booking.customerEmail) return { delivered: null };
  return sendMail({
    to: booking.customerEmail,
    subject: `Status deiner URBANFOOD-Anfrage: ${statusLabels[booking.status]}`,
    text: [
      `Hallo ${booking.customerName}`, "",
      `Der Status deiner Anfrage ist jetzt: ${statusLabels[booking.status]}.`,
      `Aktuellen Stand ansehen: ${publicStatusUrl(booking.publicToken)}`, "", "Dein URBANFOOD-Team",
    ].join("\n"),
  });
}
