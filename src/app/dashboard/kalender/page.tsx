import Link from "next/link";
import { redirect } from "next/navigation";
import { requireStaff } from "@/lib/access";
import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";
import { experienceLabel } from "@/lib/experiences";
import { bookingVendorInclude, bookingVendorNames, vendorBookingWhere } from "@/lib/booking-vendors";

export const dynamic = "force-dynamic";
const labels: Record<string, string> = { REQUESTED: "Angefragt", ASSIGNED: "Zugewiesen", CONFIRMED: "Bestätigt", COMPLETED: "Abgeschlossen", CANCELLED: "Storniert" };
const views = [
  ["upcoming", "Kommende aktive Termine"], ["past", "Vergangene Termine"],
  ["cancelled", "Stornierte Buchungen"], ["all", "Alle Buchungen"],
] as const;

export default async function CalendarPage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const user = await requireStaff();
  if (!user) redirect("/login");
  const params = await searchParams;
  const view = views.some(([key]) => key === params.view) ? params.view! : "upcoming";
  const now = new Date();
  const startToday = new Date(now); startToday.setHours(0, 0, 0, 0);
  const base: Prisma.BookingWhereInput = user.role === "VENDOR" ? vendorBookingWhere(user.vendorId ?? "") : {};
  if (view === "upcoming") { base.eventDate = { gte: startToday }; base.status = { not: "CANCELLED" }; }
  if (view === "past") base.eventDate = { lt: startToday };
  if (view === "cancelled") base.status = "CANCELLED";

  const bookings = await prisma.booking.findMany({
    where: base, include: bookingVendorInclude,
    orderBy: { eventDate: view === "upcoming" ? "asc" : "desc" },
  });
  const groups = new Map<string, typeof bookings>();
  for (const booking of bookings) {
    const key = booking.eventDate.toISOString().slice(0, 10);
    groups.set(key, [...(groups.get(key) ?? []), booking]);
  }

  return (
    <>
      <h1>Kalenderübersicht</h1>
      <p>{user.role === "VENDOR" ? "Nur Buchungen deines Foodstands." : "Alle Foodstände und Kunden."}</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginBottom: "1.5rem" }}>
        {views.map(([key, label]) => <Link key={key} className={view === key ? "btn" : ""} href={`/dashboard/kalender?view=${key}`}>{label}</Link>)}
      </div>
      <p><strong>{bookings.length} Buchung(en) in dieser Ansicht</strong></p>
      {bookings.length === 0 ? <p>Keine Buchungen gefunden.</p> : [...groups.entries()].map(([date, entries]) => (
        <section key={date}>
          <h2>{new Date(`${date}T12:00:00`).toLocaleDateString("de-CH", { weekday: "long", year: "numeric", month: "long", day: "numeric" })}</h2>
          <div className="grid">
            {entries.map((booking) => (
              <div className="card" key={booking.id}>
                <h3>{booking.customerName}</h3>
                <p><strong>{labels[booking.status]}</strong></p>
                <p>{experienceLabel(booking.experience)}</p>
                <p>{booking.guests} Gäste · CHF {(booking.amountCents / 100).toFixed(2)}</p>
                <p>Foodstände: {bookingVendorNames(booking)}</p>
                <Link href={`/dashboard/bookings/${booking.id}`}>Buchungsdetails</Link>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
