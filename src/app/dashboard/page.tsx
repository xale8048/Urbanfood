import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dashboardLinks } from "@/lib/links";
import { redirect } from "next/navigation";
import BookingRowActions from "./booking-actions";
import MenuManager from "./menu-manager";
import FinanceSection, { InvoiceDTO, CompletableDTO } from "./finance-section";
import AgentSection, { AgentDTO, AgentTaskDTO } from "./agent-section";
import ProjectSection, { ProjectDTO } from "./project-section";
import CommsSection, { AdminDocumentDTO } from "./comms-section";
import VendorPortal from "./vendor-portal";
import CoffeeSection, {
  CoffeeProductDTO,
  CoffeeOrderDTO,
  CoffeeStatsDTO,
} from "./coffee-section";
import RentalSection, { RentalUnitDTO } from "./rental-section";
import SupplierSection, { SupplierDTO } from "./supplier-section";
import VendorsAdmin, { VendorAdminDTO } from "./vendors-admin";
import CoffeeBoard from "./coffee-board";
import VendorLogoUploader from "./vendor-logo-uploader";
import VendorProfile from "./vendor-profile";
import UsersAdmin from "./users-admin";
import ClosuresSection from "@/components/closures-section";
import TomorrowSection from "@/components/tomorrow-section";
import BookingExtras from "@/components/booking-extras";
import PasswordChange from "@/components/password-change";
import { toMenuDTO } from "@/lib/menu";
import { experienceLabel, occasionLabel } from "@/lib/experiences";
import { NewsDTO, VendorTaskDTO, VendorDocumentDTO } from "@/lib/documents";
import {
  PAYMENT_LABELS,
  ORDER_STATUS_LABELS,
  CHANNEL_LABELS,
} from "@/lib/coffee";

export const dynamic = "force-dynamic";

const STATUS_LABELS: Record<string, string> = {
  REQUESTED: "Angefragt",
  ASSIGNED: "Zugewiesen",
  CONFIRMED: "Bestaetigt",
  COMPLETED: "Abgeschlossen",
  CANCELLED: "Storniert",
};

const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const role = session.user.role;

  // Phase 7: Mitarbeiterin (STAFF) sieht nur die Bestelltafel + Theke
  if (role === "STAFF") {
    const from = new Date();
    from.setHours(0, 0, 0, 0);
    const to = new Date(from);
    to.setDate(to.getDate() + 5);
    const boardOrders = await prisma.pickupOrder.findMany({
      where: {
        status: { in: ["CONFIRMED", "PREPARING", "READY"] },
        pickupDate: { gte: from, lte: to },
      },
      include: { items: { include: { product: { select: { name: true } } } } },
      orderBy: { pickupDate: "asc" },
    });
    const posProducts = await prisma.product.findMany({
      where: { active: true },
      orderBy: { name: "asc" },
    });
    return (
      <>
      <CoffeeBoard
        orders={boardOrders.map((o) => ({
          id: o.id,
          customerName: o.customerName,
          pickupDate: o.pickupDate.toLocaleDateString("de-CH", { weekday: "short", day: "2-digit", month: "2-digit" }),
          pickupTime: o.pickupDate.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" }),
          status: o.status,
          notes: o.notes,
          items: o.items.map((i) => ({ productName: i.product.name, quantity: i.quantity })),
        }))}
        products={posProducts.map((p) => ({
          id: p.id,
          name: p.name,
          salePriceCents: p.salePriceCents,
          unit: p.unit,
          stock: p.stock,
        }))}
      />
      <PasswordChange />
      </>
    );
  }

  const vendors = await prisma.vendor.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  const bookings = await prisma.booking.findMany({
    orderBy: { eventDate: "asc" },
    include: { vendor: true },
    where: role === "VENDOR" ? { vendorId: session.user.vendorId ?? "" } : undefined,
  });

  if (role === "CUSTOMER") {
    const mine = await prisma.booking.findMany({
      orderBy: { eventDate: "asc" },
      where: { customerEmail: session.user.email ?? "" },
    });
    return (
      <>
        <h1>Meine Anfragen</h1>
        {mine.length === 0 ? (
          <p>Keine Anfragen fuer {session.user.email} gefunden.</p>
        ) : (
          <table>
            <thead>
              <tr><th>Datum</th><th>Gaeste</th><th>Anlass</th><th>Status</th></tr>
            </thead>
            <tbody>
              {mine.map((b) => (
                <tr key={b.id}>
                  <td>{b.eventDate.toLocaleDateString("de-CH")}</td>
                  <td>{b.guests}</td>
                  <td>
                {experienceLabel(b.experience)}
                {b.occasions && (
                  <div style={{ fontSize: "0.8rem", color: "#8f867a" }}>
                    {b.occasions.split(",").map((o) => occasionLabel(o.trim())).filter(Boolean).join(", ")}
                  </div>
                )}
              </td>
                  <td>{STATUS_LABELS[b.status] ?? b.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </>
    );
  }

  const active = bookings.filter((b) => b.status !== "CANCELLED");
  const totalCents = active.reduce((s, b) => s + b.amountCents, 0);
  const myShare = Math.round(totalCents * 0.3);

  const menuItems = await prisma.menuItem.findMany({
    where:
      role === "ADMIN"
        ? { draftName: { not: null } }
        : { vendorId: session.user.vendorId ?? "" },
    include: { vendor: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  const menuDTO = menuItems.map(toMenuDTO);

  let invoiceDTO: InvoiceDTO[] = [];
  let completableDTO: CompletableDTO[] = [];
  let agentDTO: AgentDTO[] = [];
  let taskDTO: AgentTaskDTO[] = [];
  let projectDTO: ProjectDTO[] = [];
  let docDTO: AdminDocumentDTO[] = [];
  let adminNews: NewsDTO[] = [];
  let coffeeProductDTO: CoffeeProductDTO[] = [];
  let coffeeOrderDTO: CoffeeOrderDTO[] = [];
  let coffeeStatsDTO: CoffeeStatsDTO | null = null;
  let rentalDTO: RentalUnitDTO[] = [];
  let supplierDTO: SupplierDTO[] = [];
  let vendorAdminDTO: VendorAdminDTO[] = [];
  if (role === "ADMIN") {
    const invoices = await prisma.invoice.findMany({
      include: { booking: true },
      orderBy: { createdAt: "desc" },
    });
    invoiceDTO = invoices.map((i) => ({
      id: i.id,
      bookingId: i.bookingId,
      customerName: i.booking.customerName,
      eventDate: i.booking.eventDate.toLocaleDateString("de-CH"),
      amountCents: i.amountCents,
      shareCents: Math.round((i.amountCents * i.sharePercent) / 100),
      paid: i.paid,
      sentAt: i.sentAt ? i.sentAt.toLocaleDateString("de-CH") : null,
      bexioId: i.bexioId,
      reminderCount: i.reminderCount,
      remindedAt: i.remindedAt ? i.remindedAt.toLocaleDateString("de-CH") : null,
    }));
    const completable = await prisma.booking.findMany({
      where: { status: "COMPLETED", invoice: null },
      orderBy: { eventDate: "asc" },
    });
    completableDTO = completable.map((b) => ({
      id: b.id,
      customerName: b.customerName,
      eventDate: b.eventDate.toLocaleDateString("de-CH"),
    }));

    // Phase 5: Agenten + Aufgaben-Queue
    const agents = await prisma.agent.findMany({
      where: { active: true },
      include: { tasks: { where: { status: { notIn: ["DONE", "DISMISSED"] } } } },
      orderBy: { key: "asc" },
    });
    agentDTO = agents.map((a) => ({
      id: a.id,
      key: a.key,
      name: a.name,
      focus: a.focus,
      duties: a.duties.split(",").map((d) => d.trim()).filter(Boolean),
      openTasks: a.tasks.length,
    }));

    const tasks = await prisma.agentTask.findMany({
      where: { status: { notIn: ["DONE", "DISMISSED"] } },
      include: { agent: { select: { name: true } } },
      orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
    });
    taskDTO = tasks.map((t) => ({
      id: t.id,
      agentId: t.agentId,
      agentName: t.agent.name,
      title: t.title,
      details: t.details,
      draft: t.draft,
      priority: t.priority,
      status: t.status,
    }));

    // Phase 5: Projekte
    const projects = await prisma.project.findMany({ orderBy: { createdAt: "desc" } });
    projectDTO = projects.map((p) => ({
      id: p.id,
      name: p.name,
      type: p.type,
      status: p.status,
      description: p.description,
      budgetCents: p.budgetCents,
      startDate: p.startDate ? p.startDate.toLocaleDateString("de-CH") : null,
      endDate: p.endDate ? p.endDate.toLocaleDateString("de-CH") : null,
    }));

    // Phase 6: Dokumenten-Center (Uebersicht fuer Admin)
    const docs = await prisma.document.findMany({
      include: { vendors: { include: { vendor: { select: { name: true } } } } },
      orderBy: { createdAt: "desc" },
    });
    docDTO = docs.map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      description: d.description,
      fileName: d.fileName,
      validUntil: d.validUntil ? d.validUntil.toLocaleDateString("de-CH") : null,
      requiresAck: d.requiresAck,
      recipients: d.vendors.map((v) => ({
        vendorId: v.vendorId,
        name: v.vendor.name,
        acknowledgedAt: v.acknowledgedAt ? v.acknowledgedAt.toLocaleDateString("de-CH") : null,
        emailSentAt: v.emailSentAt ? v.emailSentAt.toLocaleDateString("de-CH") : null,
      })),
      totalRecipients: d.vendors.length,
      acked: d.vendors.filter((v) => v.acknowledgedAt).length,
    }));
    const news = await prisma.newsPost.findMany({
      where: { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      take: 10,
    });
    adminNews = news.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      pinned: n.pinned,
      publishedAt: n.publishedAt.toLocaleDateString("de-CH"),
    }));

    // Phase 7: URBANFOOD & Coffee
    const coffeeProductsRaw = await prisma.product.findMany({
      include: { supplier: { select: { companyName: true } } },
      orderBy: [{ category: "asc" }, { name: "asc" }],
    });
    coffeeProductDTO = coffeeProductsRaw.map((p) => ({
      id: p.id,
      name: p.name,
      category: p.category,
      purchasePriceCents: p.purchasePriceCents,
      salePriceCents: p.salePriceCents,
      stock: p.stock,
      unit: p.unit,
      active: p.active,
      supplierId: p.supplierId,
      supplierName: p.supplier?.companyName ?? null,
    }));

    const pickupOrdersRaw = await prisma.pickupOrder.findMany({
      include: {
        items: { include: { product: { select: { name: true, purchasePriceCents: true } } } },
      },
      orderBy: { pickupDate: "desc" },
      take: 100,
    });
    coffeeOrderDTO = pickupOrdersRaw.map((o) => ({
      id: o.id,
      customerName: o.customerName,
      pickupDate: o.pickupDate.toLocaleDateString("de-CH"),
      pickupTime: o.pickupDate.toLocaleTimeString("de-CH", { hour: "2-digit", minute: "2-digit" }),
      status: o.status,
      channel: o.channel,
      paymentMethod: o.paymentMethod ?? "",
      notes: o.notes,
      totalCents: o.items.reduce((s, i) => s + i.quantity * i.priceCents, 0),
      items: o.items.map((i) => ({
        productName: i.product.name,
        quantity: i.quantity,
        priceCents: i.priceCents,
      })),
    }));

    const pickedUp = pickupOrdersRaw.filter((o) => o.status === "PICKED_UP");
    const calc = (list: typeof pickedUp) => {
      let revenue = 0;
      let cost = 0;
      for (const o of list) {
        for (const i of o.items) {
          revenue += i.quantity * i.priceCents;
          cost += i.quantity * i.product.purchasePriceCents;
        }
      }
      return { revenue, cost };
    };
    const todayStr = new Date().toLocaleDateString("de-CH");
    const todayList = pickedUp.filter(
      (o) => (o.paidAt ?? o.placedAt).toLocaleDateString("de-CH") === todayStr,
    );
    const total = calc(pickedUp);
    const today = calc(todayList);
    const byMethod = Object.keys(PAYMENT_LABELS).map((m) => ({
      method: m,
      cents: calc(pickedUp.filter((o) => o.paymentMethod === m)).revenue,
    }));
    const topMap = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const o of pickedUp) {
      for (const i of o.items) {
        const e = topMap.get(i.product.name) ?? { name: i.product.name, quantity: 0, revenue: 0 };
        e.quantity += i.quantity;
        e.revenue += i.quantity * i.priceCents;
        topMap.set(i.product.name, e);
      }
    }
    coffeeStatsDTO = {
      todayRevenueCents: today.revenue,
      totalRevenueCents: total.revenue,
      todayMarginCents: today.revenue - today.cost,
      totalMarginCents: total.revenue - total.cost,
      byMethod,
      top: [...topMap.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5),
    };
    // Phase 10a: Mietflächen, Lieferanten, Betreiber-Verwaltung
    const rentalUnits = await prisma.rentalUnit.findMany({
      include: { vendor: { select: { name: true } } },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });
    rentalDTO = rentalUnits.map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type,
      vendorId: r.vendorId,
      vendorName: r.vendor?.name ?? null,
      rentCents: r.rentCents,
      active: r.active,
    }));

    supplierDTO = await prisma.supplier.findMany({
      orderBy: { companyName: "asc" },
    });

    vendorAdminDTO = await prisma.vendor.findMany({
      orderBy: { name: "asc" },
    });
  }

  // Phase 6: Betreiber-Portal Daten (News, Aufgaben, Dokumente des Standes)
  let vendorNews: NewsDTO[] = [];
  let vendorTaskDTO: VendorTaskDTO[] = [];
  let vendorDocDTO: VendorDocumentDTO[] = [];
  if (role === "VENDOR") {
    const news = await prisma.newsPost.findMany({
      where: { OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }] },
      orderBy: [{ pinned: "desc" }, { publishedAt: "desc" }],
      take: 10,
    });
    vendorNews = news.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      pinned: n.pinned,
      publishedAt: n.publishedAt.toLocaleDateString("de-CH"),
    }));

    const myTasks = await prisma.vendorTask.findMany({
      where: { vendorId: session.user.vendorId ?? "" },
      orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      take: 20,
    });
    vendorTaskDTO = myTasks.map((t) => ({
      id: t.id,
      title: t.title,
      details: t.details,
      dueDate: t.dueDate ? t.dueDate.toLocaleDateString("de-CH") : null,
      status: t.status,
    }));

    const myDocs = await prisma.document.findMany({
      where: {
        OR: [
          { audience: "ALL" },
          { vendors: { some: { vendorId: session.user.vendorId ?? "" } } },
        ],
      },
      include: { vendors: { where: { vendorId: session.user.vendorId ?? "" } } },
      orderBy: { createdAt: "desc" },
    });
    vendorDocDTO = myDocs.map((d) => ({
      id: d.id,
      title: d.title,
      category: d.category,
      description: d.description,
      fileName: d.fileName,
      validUntil: d.validUntil ? d.validUntil.toLocaleDateString("de-CH") : null,
      requiresAck: d.requiresAck,
      acknowledgedAt: d.vendors[0]?.acknowledgedAt
        ? d.vendors[0].acknowledgedAt.toLocaleDateString("de-CH")
        : null,
    }));
  }

  return (
    <>
      <h1>
        Dashboard {role === "VENDOR" && vendors.find((v) => v.id === session.user.vendorId)
          ? "– " + vendors.find((v) => v.id === session.user.vendorId)!.name
          : ""}
      </h1>

      {role === "ADMIN" && (
        <div className="stats">
          <div className="stat"><div>Buchungen</div><div className="value">{active.length}</div></div>
          <div className="stat"><div>Umsatz (aktiv)</div><div className="value">{chf(totalCents)}</div></div>
          <div className="stat"><div>Dein Anteil (30%)</div><div className="value">{chf(myShare)}</div></div>
        </div>
      )}

      <h2>Buchungen</h2>
      <table>
        <thead>
          <tr>
            <th>Kunde</th><th>Datum</th><th>Gaeste</th><th>Anlass</th><th>Foodstand</th>
            <th>Betrag</th>{role === "ADMIN" && <th>Dein Anteil</th>}<th>Status</th><th>Aktionen</th>
          </tr>
        </thead>
        <tbody>
          {bookings.map((b) => (
            <tr key={b.id}>
              <td>{b.customerName}</td>
              <td>{b.eventDate.toLocaleDateString("de-CH")}</td>
              <td>{b.guests}</td>
              <td>
                {experienceLabel(b.experience)}
                {b.occasions && (
                  <div style={{ fontSize: "0.8rem", color: "#8f867a" }}>
                    {b.occasions.split(",").map((o) => occasionLabel(o.trim())).filter(Boolean).join(", ")}
                  </div>
                )}
              </td>
              <td>{b.vendor?.name ?? "-"}</td>
              <td>{chf(b.amountCents)}</td>
              {role === "ADMIN" && <td>{chf(Math.round(b.amountCents * 0.3))}</td>}
              <td>{STATUS_LABELS[b.status] ?? b.status}</td>
              <td>
                <BookingRowActions
                  bookingId={b.id}
                  status={b.status}
                  vendorId={b.vendorId}
                  vendors={vendors.map((v) => ({ id: v.id, name: v.name }))}
                  role={role}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {role === "ADMIN" && bookings.length > 0 && (
        <>
          <h2 style={{ marginTop: "2.5rem" }}>Weitere Stände & Preise</h2>
          <p style={{ color: "#8f867a", fontSize: "0.9rem" }}>
            Buchung öffnen, Zusatzstände erfassen und Preise nach der manuellen Einigung mit dem Kunden anpassen.
          </p>
          {bookings.map((b) => (
            <details key={`extras-${b.id}`} className="card" style={{ marginBottom: "10px", padding: "12px 16px" }}>
              <summary style={{ cursor: "pointer", fontWeight: 600 }}>
                {b.customerName} · {b.eventDate.toLocaleDateString("de-CH")} · {STATUS_LABELS[b.status] ?? b.status}
              </summary>
              <BookingExtras
                bookingId={b.id}
                vendors={vendors.map((v) => ({ id: v.id, name: v.name }))}
              />
            </details>
          ))}
        </>
      )}

      {role === "ADMIN" && (
        <>
          <h2>Freigaben ({menuDTO.length})</h2>
          <MenuManager role="ADMIN" items={menuDTO} />

          <h2 style={{ marginTop: "2.5rem" }}>Agenten</h2>
          <AgentSection agents={agentDTO} tasks={taskDTO} />

          <h2 style={{ marginTop: "2.5rem" }}>Projekte</h2>
          <ProjectSection projects={projectDTO} />

          <h2 style={{ marginTop: "2.5rem" }}>Dokumente & Kommunikation</h2>
          <CommsSection
            documents={docDTO}
            vendors={vendors.map((v) => ({ id: v.id, name: v.name }))}
            news={adminNews}
          />

          <h2 style={{ marginTop: "2.5rem" }}>Standbetreiber verwalten</h2>
          <VendorsAdmin vendors={vendorAdminDTO} />
          <UsersAdmin />

          <h2 style={{ marginTop: "2.5rem" }}>URBANFOOD & Coffee</h2>
          <CoffeeSection
            products={coffeeProductDTO}
            orders={coffeeOrderDTO}
            stats={coffeeStatsDTO}
            suppliers={supplierDTO.map((s) => ({ id: s.id, companyName: s.companyName }))}
          />
          <ClosuresSection />
          <TomorrowSection canEdit={false} />

          <h3 style={{ marginTop: "1.5rem" }}>Lieferanten</h3>
          <SupplierSection suppliers={supplierDTO} />

          <h2 style={{ marginTop: "2.5rem" }}>Finanzen</h2>
          <FinanceSection invoices={invoiceDTO} completable={completableDTO} />

          <h2 style={{ marginTop: "2.5rem" }}>Mietflächen</h2>
          <RentalSection
            units={rentalDTO}
            vendors={vendorAdminDTO.map((v) => ({ id: v.id, name: v.name }))}
          />

          <h2 style={{ marginTop: "2.5rem" }}>Links</h2>
          <ul>
            {dashboardLinks().map((l) => (
              <li key={l.url}>
                <a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a>
              </li>
            ))}
          </ul>
          <p style={{ color: "#8f867a", fontSize: "0.9rem" }}>
            Links sind in src/lib/links.ts bzw. via DASHBOARD_LINKS konfigurierbar.
          </p>
        </>
      )}

      {role === "VENDOR" && (
        <>
          <VendorPortal news={vendorNews} tasks={vendorTaskDTO} documents={vendorDocDTO} />

          <h2 style={{ marginTop: "2.5rem" }}>Mein Stand</h2>
          <VendorProfile
            description={await prisma.vendor
              .findUnique({ where: { id: session.user.vendorId ?? "" }, select: { description: true } })
              .then((v) => v?.description ?? "")}
          />
          <VendorLogoUploader
            logoPath={await prisma.vendor
              .findUnique({ where: { id: session.user.vendorId ?? "" }, select: { logoPath: true } })
              .then((v) => v?.logoPath ?? null)}
          />

          <h2 style={{ marginTop: "2.5rem" }}>Meine Angebote</h2>
          <MenuManager role="VENDOR" items={menuDTO} />
        </>
      )}

      {(role === "ADMIN" || role === "VENDOR") && <PasswordChange />}
    </>
  );
}
