// v12 – Schliessungen lesen (öffentlich) und anlegen (Admin)
import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dayOnly, fmtDate } from "@/lib/closures";
import { dayRangeZurich } from "@/lib/coffee";
import { mailOrderCancelled, mailSupplierNoDelivery, mailClosureSummary } from "@/lib/mails";

export const dynamic = "force-dynamic";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user || (session.user as any).role !== "ADMIN") return null;
  return session;
}

function closureDTO(c: { id: string; from: Date; to: Date; reason: string }) {
  return {
    id: c.id,
    from: c.from.toISOString().slice(0, 10),
    to: c.to.toISOString().slice(0, 10),
    reason: c.reason,
  };
}

export async function GET() {
  // Öffentlich: /bestellen benötigt die Sperrtage und Hinweise ohne Login.
  const today = dayOnly(new Date());
  const list = await prisma.orderClosure.findMany({
    where: { to: { gte: today } },
    orderBy: { from: "asc" },
  });
  return NextResponse.json(list.map(closureDTO));
}

export async function POST(req: Request) {
  if (!(await requireAdmin())) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { from, to, reason } = await req.json();
  if (!from || !to) return NextResponse.json({ error: "from/to fehlt" }, { status: 400 });

  const fromD = dayOnly(String(from));
  const toD = dayOnly(String(to));
  if (toD < fromD) return NextResponse.json({ error: "Ende vor Start" }, { status: 400 });

  const closureReason = String(reason || "Betriebsferien").trim().slice(0, 200);
  const closure = await prisma.orderClosure.create({
    data: { from: fromD, to: toD, reason: closureReason },
  });

  const { start } = dayRangeZurich(String(from).slice(0, 10));
  const { end } = dayRangeZurich(String(to).slice(0, 10));
  const affected = await prisma.pickupOrder.findMany({
    where: {
      pickupDate: { gte: start, lt: end },
      channel: "WEB",
      status: { in: ["PLACED", "CONFIRMED", "PREPARING", "READY"] },
    },
    include: { items: { include: { product: true } } },
    orderBy: { pickupDate: "asc" },
  });

  const detailRows: {
    id: string;
    name: string;
    email: string;
    phone: string;
    dateLabel: string;
    items: string;
  }[] = [];
  for (const order of affected) {
    // Vorbestellungen wurden nie aus dem Lager abgebucht: keine Rückbuchung.
    await prisma.pickupOrder.update({ where: { id: order.id }, data: { status: "CANCELLED" } });
    await mailOrderCancelled(
      order.customerEmail,
      order.customerName,
      `${closureReason} (${fmtDate(fromD)} – ${fmtDate(toD)})`,
    );
    detailRows.push({
      id: order.id,
      name: order.customerName,
      email: order.customerEmail,
      phone: order.customerPhone,
      dateLabel: fmtDate(order.pickupDate),
      items: order.items.map((i) => `${i.quantity}× ${esc(i.product.name)}`).join(", "),
    });
  }

  const suppliers = await prisma.supplier.findMany({ where: { email: { not: null } } });
  for (const supplier of suppliers) {
    if (!supplier.email?.trim()) continue;
    await mailSupplierNoDelivery(
      supplier.email,
      supplier.companyName,
      fmtDate(fromD),
      fmtDate(toD),
      closureReason,
    );
  }

  if (detailRows.length > 0) {
    await mailClosureSummary(detailRows, fmtDate(fromD), fmtDate(toD), closureReason);
  }

  return NextResponse.json({
    created: true,
    id: closure.id,
    closure: closureDTO(closure),
    cancelled: affected.length,
  });
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
