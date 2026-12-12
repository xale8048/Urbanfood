import { prisma } from "@/lib/db";
import BookingForm from "./form";

export const dynamic = "force-dynamic";

export default async function AnfragePage() {
  const vendors = await prisma.vendor.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  return (
    <section className="narrow">
      <h1>Catering anfragen</h1>
      <p>Erzaehl uns von deinem Event - wir melden uns mit einem Angebot.</p>
      <BookingForm vendors={vendors.map((v) => ({ id: v.id, name: v.name }))} />
    </section>
  );
}
