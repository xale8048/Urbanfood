import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PaymentMethod, PickupOrderStatus } from "@prisma/client";

const ADMIN_TRANSITIONS: Record<string, string[]> = {
  PLACED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["CANCELLED"],
};

const STAFF_TRANSITIONS: Record<string, string[]> = {
  CONFIRMED: ["PREPARING"],
  PREPARING: ["READY"],
  READY: ["PICKED_UP"],
};

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "Nicht erlaubt" }, { status: 403 });
  const role = session.user.role as string;
  const { id } = await params;
  const body = await req.json();
  const to = String(body.status ?? "") as PickupOrderStatus;
  const paymentMethod = String(body.paymentMethod ?? "") as PaymentMethod;

  const order = await prisma.pickupOrder.findUnique({
    where: { id },
    include: { items: true },
  });
  if (!order) return NextResponse.json({ error: "Nicht gefunden" }, { status: 404 });

  const allowed =
    role === "ADMIN"
      ? (ADMIN_TRANSITIONS[order.status] ?? []).includes(to)
      : role === "STAFF"
        ? (STAFF_TRANSITIONS[order.status] ?? []).includes(to)
        : false;
  if (!allowed) {
    return NextResponse.json({ error: "Uebergang nicht erlaubt" }, { status: 400 });
  }

  if (to === "PICKED_UP" && !body.paymentMethod) {
    return NextResponse.json({ error: "Zahlungsart fehlt" }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    if (to === "CONFIRMED") {
      // Lager abbuchen; blockieren wenn nicht genug
      for (const i of order.items) {
        const res = await tx.product.updateMany({
          where: { id: i.productId, stock: { gte: i.quantity } },
          data: { stock: { decrement: i.quantity } },
        });
        if (res.count === 0) {
          throw new Error("Nicht genuegend Lagerbestand");
        }
      }
    }
    if (to === "CANCELLED" && order.status === "CONFIRMED") {
      // Storno nach Bestaetigung: Lager zurueckbuchen
      for (const i of order.items) {
        await tx.product.update({
          where: { id: i.productId },
          data: { stock: { increment: i.quantity } },
        });
      }
    }
    return tx.pickupOrder.update({
      where: { id },
      data: {
        status: to,
        paymentMethod: to === "PICKED_UP" ? paymentMethod : order.paymentMethod,
        paidAt: to === "PICKED_UP" ? new Date() : order.paidAt,
      },
    });
  }).catch((e) => {
    return { error: e instanceof Error ? e.message : "Fehler" };
  });

  if ("error" in updated) {
    return NextResponse.json({ error: updated.error }, { status: 400 });
  }
  return NextResponse.json(updated);
}
