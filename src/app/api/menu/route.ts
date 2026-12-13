import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/lib/access";
import { prisma } from "@/lib/db";
import { notifyAdmin } from "@/lib/menu-notifications";
import { toMenuDTO } from "@/lib/menu";
import { menuDraftSchema, validationMessage } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
  let where = {};
  if (user.role === "VENDOR") where = { vendorId: user.vendorId ?? "" };
  else {
    const status = req.nextUrl.searchParams.get("status");
    if (status === "PENDING") where = { draftName: { not: null } };
    else if (status === "PUBLISHED" || status === "REJECTED") where = { draftName: null, status };
  }
  const items = await prisma.menuItem.findMany({
    where, include: { vendor: { select: { name: true } } }, orderBy: [{ draftName: "desc" }, { name: "asc" }],
  });
  return NextResponse.json(items.map(toMenuDTO));
}

export async function POST(req: NextRequest) {
  const user = await requireStaff();
  if (user?.role !== "VENDOR" || !user.vendorId) return NextResponse.json({ error: "Nur für Foodstand-Betreiber" }, { status: 403 });
  let body: unknown;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  const parsed = menuDraftSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: validationMessage(parsed.error) }, { status: 400 });
  const data = parsed.data;
  const item = await prisma.menuItem.create({
    data: {
      vendorId: user.vendorId, draftName: data.name, draftDescription: data.description,
      draftCategory: data.category, draftPriceCents: data.priceCents,
      draftAllergens: data.allergens, draftSortOrder: data.sortOrder, draftAvailable: data.available,
    },
    include: { vendor: { select: { name: true } } },
  });
  const mail = await notifyAdmin({ name: item.draftName, priceCents: item.draftPriceCents }, item.vendor.name);
  return NextResponse.json({ item: toMenuDTO(item), mailSent: mail.delivered }, { status: 201 });
}
