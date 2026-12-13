import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/access";
import { assignBookingVendors } from "@/lib/booking-assignment";
import { prisma } from "@/lib/db";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Nur für Admins" }, { status: 403 });
  const { id } = await params;
  let body: { vendorId?: unknown; vendorIds?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  const requestedIds = Array.isArray(body.vendorIds) ? body.vendorIds : [body.vendorId];
  const vendorIds = [...new Set(requestedIds.filter((value): value is string => typeof value === "string" && value.length > 0))];
  if (!vendorIds.length || vendorIds.length > 50) {
    return NextResponse.json({ error: "Bitte zwischen einem und 50 Foodständen auswählen" }, { status: 400 });
  }
  const [booking, foundVendors] = await Promise.all([
    prisma.booking.findUnique({ where: { id } }),
    prisma.vendor.findMany({ where: { id: { in: vendorIds }, active: true } }),
  ]);
  if (!booking) return NextResponse.json({ error: "Buchung nicht gefunden" }, { status: 404 });
  if (foundVendors.length !== vendorIds.length) {
    return NextResponse.json({ error: "Mindestens ein aktiver Foodstand wurde nicht gefunden" }, { status: 400 });
  }
  if (!["REQUESTED", "ASSIGNED"].includes(booking.status)) {
    return NextResponse.json({ error: "Nur angefragte oder zugewiesene Buchungen können neu zugewiesen werden." }, { status: 409 });
  }
  const vendors = vendorIds.map((vendorId) => foundVendors.find((vendor) => vendor.id === vendorId)!);
  const result = await assignBookingVendors(booking, vendors, admin.email);
  return NextResponse.json(result);
}
