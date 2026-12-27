import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { notifyAdmin } from "@/lib/menu-notifications";
import { mailMenuStatus } from "@/lib/mails";
import { toMenuDTO } from "@/lib/menu";

// PATCH /api/menu/[id]
// VENDOR: Entwurf bearbeiten -> wartet auf Freigabe; die bisherige Live-
//         Version bleibt auf der Website sichtbar, bis der Admin freigibt.
// ADMIN:  "PUBLISHED" kopiert den Entwurf auf die Live-Werte,
//         "REJECTED" verwirft den Entwurf (Live-Version bleibt unveraendert).
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  const { id } = await params;
  const body = await req.json();
  const item = await prisma.menuItem.findUnique({
    where: { id },
    include: { vendor: { select: { name: true, email: true } } },
  });
  if (!item) {
    return NextResponse.json({ error: "Angebot nicht gefunden" }, { status: 404 });
  }

  const role = session.user.role;

  if (role === "VENDOR") {
    if (item.vendorId !== session.user.vendorId) {
      return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
    }
    const draftName = body.name !== undefined ? String(body.name).trim() : item.draftName;
    if (!draftName) {
      return NextResponse.json({ error: "Name fehlt" }, { status: 400 });
    }
    const updated = await prisma.menuItem.update({
      where: { id },
      data: {
        // Nur den Entwurf aendern – die Live-Version bleibt bestehen
        draftName,
        draftDescription:
          body.description !== undefined ? String(body.description) : item.draftDescription,
        draftCategory:
          body.category !== undefined ? String(body.category) : item.draftCategory,
        draftPriceCents:
          body.priceCents !== undefined
            ? Math.round(Number(body.priceCents))
            : item.draftPriceCents,
        // Erstfreigabe bleibt PENDING; bereits live geaenderte Items behalten PUBLISHED
        status: item.name == null ? "PENDING" : item.status,
      },
    });
    const mail = await notifyAdmin(
      { name: updated.draftName, priceCents: updated.draftPriceCents },
      item.vendor.name
    );
    return NextResponse.json({ item: toMenuDTO(updated), mailSent: mail.delivered });
  }

  if (role === "ADMIN") {
    const status = body.status;

    if (status === "PUBLISHED") {
      if (item.draftName == null) {
        return NextResponse.json({ error: "Kein Entwurf vorhanden" }, { status: 400 });
      }
      const updated = await prisma.menuItem.update({
        where: { id },
        data: {
          // Entwurf wird zur neuen Live-Version
          name: item.draftName,
          description: item.draftDescription,
          category: item.draftCategory,
          priceCents: item.draftPriceCents,
          // Entwurf verwerfen
          draftName: null,
          draftDescription: "",
          draftCategory: "",
          draftPriceCents: 0,
          status: "PUBLISHED",
        },
      });
      const mail = await mailMenuStatus(item.vendor.email, item.vendor.name, "veröffentlicht");
      return NextResponse.json({ item: toMenuDTO(updated), mailSent: mail.ok });
    }

    if (status === "REJECTED") {
      const updated = await prisma.menuItem.update({
        where: { id },
        data: {
          draftName: null,
          draftDescription: "",
          draftCategory: "",
          draftPriceCents: 0,
          // Ohne Live-Version bleibt das Item abgelehnt, sonst weiter live
          status: item.name == null ? "REJECTED" : item.status,
        },
      });
      const mail = await mailMenuStatus(item.vendor.email, item.vendor.name, "abgelehnt");
      return NextResponse.json({ item: toMenuDTO(updated), mailSent: mail.ok });
    }

    return NextResponse.json({ error: "Ungueltiger Status" }, { status: 400 });
  }

  return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
}

// DELETE /api/menu/[id] – eigenes Angebot (VENDOR) oder beliebiges (ADMIN)
export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Nicht eingeloggt" }, { status: 401 });
  }

  const { id } = await params;
  const item = await prisma.menuItem.findUnique({ where: { id } });
  if (!item) {
    return NextResponse.json({ error: "Angebot nicht gefunden" }, { status: 404 });
  }

  const isAdmin = session.user.role === "ADMIN";
  const isOwnVendor =
    session.user.role === "VENDOR" && item.vendorId === session.user.vendorId;
  if (!isAdmin && !isOwnVendor) {
    return NextResponse.json({ error: "Keine Berechtigung" }, { status: 403 });
  }

  await prisma.menuItem.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
