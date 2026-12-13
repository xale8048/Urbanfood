import Link from "next/link";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/access";
import { prisma } from "@/lib/db";
import BookingEditor from "../../bookings/[id]/booking-editor";

export const dynamic = "force-dynamic";

export default async function NewBookingPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/dashboard");
  const vendors = await prisma.vendor.findMany({ where: { active: true }, orderBy: { name: "asc" } });
  return (
    <section>
      <p><Link href="/dashboard">← Zurück zum Dashboard</Link></p>
      <h1>Manuelle Buchung erfassen</h1>
      <p>Für telefonische oder persönlich entgegengenommene Catering-Aufträge. Erfasse zunächst die Anfrage und weise die Foodstände anschliessend auf der Detailseite verbindlich zu.</p>
      <BookingEditor vendors={vendors.map((vendor) => ({ id: vendor.id, name: vendor.name }))} />
    </section>
  );
}
