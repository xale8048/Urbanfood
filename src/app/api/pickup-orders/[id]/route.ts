import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { PAYMENT_LABELS } from "@/lib/coffee";
import type { PaymentMethod, PickupOrderStatus } from "@prisma/client";
import { fmtDate } from "@/lib/closures";
import {
  mailOrderCancelled,
  mailOrderConfirmed,
  mailOrderPickedUp,
  mailOrderReady,
  mailReviewAsk,
} from "@/lib/mails";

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
  const to = String(body.status ?? "");

  const order = await prisma.pickupOrder.findUnique({ where: { id } });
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

  const payment = String(body.paymentMethod ?? "");
  if (to === "PICKED_UP" && !Object.keys(PAYMENT_LABELS).includes(payment)) {
    return NextResponse.json({ error: "Zahlungsart fehlt oder ist ungültig" }, { status: 400 });
  }

  // Phase 10b: KEIN Lagerabzug bei Bestaetigung mehr (Lager zaehlt nur
  // noch fuer Thekenverkauf). Vorbestellungen = Produktionsplanung.
  const updated = await prisma.pickupOrder.update({
    where: { id },
    data: {
      status: to as PickupOrderStatus,
      paymentMethod: to === "PICKED_UP" ? payment as PaymentMethod : order.paymentMethod,
      paidAt: to === "PICKED_UP" ? new Date() : order.paidAt,
    },
  });

  if (to === "CONFIRMED") {
    await mailOrderConfirmed(
      updated.customerEmail,
      updated.customerName,
      fmtDate(updated.pickupDate),
    );
  } else if (to === "READY") {
    await mailOrderReady(
      updated.customerEmail,
      updated.customerName,
      fmtDate(updated.pickupDate),
    );
  } else if (to === "PICKED_UP") {
    await mailOrderPickedUp(updated.customerEmail, updated.customerName);
    await mailReviewAsk(updated.customerEmail, updated.customerName);
  } else if (to === "CANCELLED") {
    await mailOrderCancelled(
      updated.customerEmail,
      updated.customerName,
      "Storniert durch URBANFOOD",
    );
  }

  return NextResponse.json(updated);
}
