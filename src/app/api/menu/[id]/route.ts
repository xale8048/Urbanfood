import { NextRequest, NextResponse } from "next/server";
import { requireStaff } from "@/lib/access";
import { prisma } from "@/lib/db";
import { notifyAdmin } from "@/lib/menu-notifications";
import { toMenuDTO } from "@/lib/menu";
import { menuDraftSchema, validationMessage } from "@/lib/validation";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
  const { id } = await params;
  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Ungültige JSON-Daten" }, { status: 400 }); }
  if (!body || typeof body !== "object" || Array.isArray(body)) return NextResponse.json({ error: "Ungültige Daten" }, { status: 400 });
  const item = await prisma.menuItem.findUnique({ where: { id }, include: { vendor: { select: { name: true } } } });
  if (!item) return NextResponse.json({ error: "Angebot nicht gefunden" }, { status: 404 });

  if (user.role === "VENDOR") {
    if (item.vendorId !== user.vendorId) return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
    const parsed = menuDraftSchema.safeParse({
      name: body.name ?? item.draftName ?? item.name ?? "",
      description: body.description ?? (item.draftName != null ? item.draftDescription : item.description),
      category: body.category ?? (item.draftName != null ? item.draftCategory : item.category),
      priceCents: body.priceCents ?? (item.draftName != null ? item.draftPriceCents : item.priceCents),
      allergens: body.allergens ?? (item.draftName != null ? item.draftAllergens : item.allergens),
      sortOrder: body.sortOrder ?? (item.draftName != null ? item.draftSortOrder : item.sortOrder),
      available: body.available ?? (item.draftName != null ? item.draftAvailable : item.available),
    });
    if (!parsed.success) return NextResponse.json({ error: validationMessage(parsed.error) }, { status: 400 });
    const data = parsed.data;
    const updated = await prisma.menuItem.update({
      where: { id },
      data: {
        draftName: data.name, draftDescription: data.description, draftCategory: data.category,
        draftPriceCents: data.priceCents, draftAllergens: data.allergens,
        draftSortOrder: data.sortOrder, draftAvailable: data.available,
        status: item.name == null ? "PENDING" : item.status,
      },
      include: { vendor: { select: { name: true } } },
    });
    const mail = await notifyAdmin({ name: updated.draftName, priceCents: updated.draftPriceCents }, item.vendor.name);
    return NextResponse.json({ item: toMenuDTO(updated), mailSent: mail.delivered });
  }

  if (body.status === "PUBLISHED") {
    if (item.draftName == null) return NextResponse.json({ error: "Kein Entwurf vorhanden" }, { status: 400 });
    const updated = await prisma.menuItem.update({
      where: { id },
      data: {
        name: item.draftName, description: item.draftDescription, category: item.draftCategory,
        priceCents: item.draftPriceCents, allergens: item.draftAllergens,
        sortOrder: item.draftSortOrder, available: item.draftAvailable,
        draftName: null, draftDescription: "", draftCategory: "", draftPriceCents: 0,
        draftAllergens: "", draftSortOrder: 0, draftAvailable: true, status: "PUBLISHED",
      },
      include: { vendor: { select: { name: true } } },
    });
    return NextResponse.json({ item: toMenuDTO(updated) });
  }
  if (body.status === "REJECTED") {
    const updated = await prisma.menuItem.update({
      where: { id },
      data: {
        draftName: null, draftDescription: "", draftCategory: "", draftPriceCents: 0,
        draftAllergens: "", draftSortOrder: 0, draftAvailable: true,
        status: item.name == null ? "REJECTED" : item.status,
      },
      include: { vendor: { select: { name: true } } },
    });
    return NextResponse.json({ item: toMenuDTO(updated) });
  }
  return NextResponse.json({ error: "Ungültiger Status" }, { status: 400 });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireStaff();
  if (!user) return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
  const { id } = await params;
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item) return NextResponse.json({ error: "Angebot nicht gefunden" }, { status: 404 });
  if (user.role !== "ADMIN" && item.vendorId !== user.vendorId) return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
  await prisma.menuItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
