// v13 – Dokumenten-Erinnerung: unquittierte Dokumente älter als 3 Tage
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { mailDocReminder } from "@/lib/mails";

export const dynamic = "force-dynamic";

function authorized(req: Request) {
  const s = req.headers.get("x-cron-secret");
  return !!(s && process.env.CRON_SECRET && s === process.env.CRON_SECRET);
}

export async function POST(req: Request) {
  if (!authorized(req)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const cutoff = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
  const docs = await prisma.document.findMany({
    where: { createdAt: { lt: cutoff }, requiresAck: true },
    include: { vendors: { where: { acknowledgedAt: null }, include: { vendor: true } } },
  });

  let sent = 0;
  for (const doc of docs) {
    for (const dv of doc.vendors) {
      if (dv.vendor?.email) {
        const mail = await mailDocReminder(dv.vendor.email, dv.vendor.name, doc.title);
        if (mail.ok) sent++;
      }
    }
  }
  return NextResponse.json({ sent });
}
