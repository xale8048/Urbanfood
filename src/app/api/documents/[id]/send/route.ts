import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { sendMail, appUrl } from "@/lib/mail";

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") {
    return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  }
  const { id } = await params;
  const doc = await prisma.document.findUnique({
    where: { id },
    include: { vendors: { include: { vendor: true } } },
  });
  if (!doc) return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });

  let sent = 0;
  for (const link of doc.vendors) {
    if (!link.vendor.email) continue;
    const ok = await sendMail({
      to: link.vendor.email,
      subject: "Erinnerung: Dokument von URBANFOOD: " + doc.title,
      text:
        "Hallo " + link.vendor.name + "\n\n" +
        "Zur Erinnerung: Das Dokument \"" + doc.title + "\" steht fuer dich bereit.\n" +
        (doc.requiresAck && !link.acknowledgedAt
          ? "Bitte quittiere es im Betreiber-Portal.\n"
          : "") +
        "\nDirekt zum Portal: " + appUrl() + "/dashboard\n\nLiebe Gruesse\nURBANFOOD",
    });
    if (ok) {
      sent++;
      await prisma.documentVendor.update({
        where: { id: link.id },
        data: { emailSentAt: new Date() },
      });
    }
  }
  return NextResponse.json({ sent });
}
