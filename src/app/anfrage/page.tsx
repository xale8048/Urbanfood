import { prisma } from "@/lib/db";
import { isExperience } from "@/lib/experiences";
import BookingForm from "./form";

export const dynamic = "force-dynamic";

export default async function AnfragePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const vendors = await prisma.vendor.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  const params = await searchParams;
  const raw = params.erlebnis;
  const preselected = typeof raw === "string" && isExperience(raw) ? raw : "EVENT";

  return (
    <section className="narrow">
      <h1>Catering anfragen</h1>
      <p>Erzaehl uns von deinem Anlass - wir melden uns mit einem Angebot.</p>
      <BookingForm
        vendors={vendors.map((v) => ({ id: v.id, name: v.name }))}
        initialExperience={preselected}
      />
    </section>
  );
}
