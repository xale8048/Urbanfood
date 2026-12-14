import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { bookingVendorIds, bookingVendorInclude, bookingVendorNames, vendorBookingWhere } from "@/lib/booking-vendors";
import { dashboardLinks } from "@/lib/links";
import { redirect } from "next/navigation";
import BookingRowActions from "./booking-actions";
import MenuManager from "./menu-manager";
import FinanceSection, { InvoiceDTO, CompletableDTO } from "./finance-section";
import AgentSection, { AgentDTO, AgentTaskDTO } from "./agent-section";
import ProjectSection, { ProjectDTO } from "./project-section";
import { toMenuDTO } from "@/lib/menu";
import { experienceLabel } from "@/lib/experiences";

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
  const vendors = await prisma.vendor.findMany({
    where: { active: true },
    orderBy: { name: "asc" },
  });

  const bookings = await prisma.booking.findMany({
    orderBy: { eventDate: "asc" },
    include: bookingVendorInclude,
    where: role === "VENDOR" ? vendorBookingWhere(session.user.vendorId ?? "") : role === "CUSTOMER" ? { customerEmail: session.user.email ?? "" } : undefined,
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
                  <td>{experienceLabel(b.experience)}</td>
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

  // Menue-Angebote: Admin sieht wartende Entwuerfe, Vendor seine eigenen
  const menuItems = await prisma.menuItem.findMany({
    where:
      role === "ADMIN"
        ? { draftName: { not: null } }
        : { vendorId: session.user.vendorId ?? "" },
    include: { vendor: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  });
  const menuDTO = menuItems.map(toMenuDTO);

  // Finanzen (Phase 3): Rechnungen + abgeschlossene Buchungen ohne Rechnung
  let invoiceDTO: InvoiceDTO[] = [];
  let completableDTO: CompletableDTO[] = [];
  let agentDTO: AgentDTO[] = [];
  let taskDTO: AgentTaskDTO[] = [];
  let projectDTO: ProjectDTO[] = [];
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
      {role === "ADMIN" && <p><Link className="btn" href="/dashboard/buchungen/neu">+ Telefonische / manuelle Buchung erfassen</Link></p>}
      <div className="table-wrap">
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
              <td>{experienceLabel(b.experience)}</td>
              <td>{bookingVendorNames(b, "-")}</td>
              <td>{chf(b.amountCents)}</td>
              {role === "ADMIN" && <td>{chf(Math.round(b.amountCents * 0.3))}</td>}
              <td>{STATUS_LABELS[b.status] ?? b.status}</td>
              <td>
                <BookingRowActions
                  bookingId={b.id}
                  status={b.status}
                  vendorIds={bookingVendorIds(b)}
                  vendors={vendors.map((v) => ({ id: v.id, name: v.name }))}
                  role={role}
                  vendorConfirmed={b.vendorAssignments.some((assignment) => assignment.vendorId === session.user.vendorId && assignment.status === "CONFIRMED")}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>

      {role === "ADMIN" && (
        <>
          <h2>Freigaben ({menuDTO.length})</h2>
          <MenuManager role="ADMIN" items={menuDTO} />

          <h2 style={{ marginTop: "2.5rem" }}>Agenten</h2>
          <AgentSection agents={agentDTO} tasks={taskDTO} />

          <h2 style={{ marginTop: "2.5rem" }}>Projekte</h2>
          <ProjectSection projects={projectDTO} />

          <h2 style={{ marginTop: "2.5rem" }}>Finanzen</h2>
          <FinanceSection invoices={invoiceDTO} completable={completableDTO} />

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
          <h2 style={{ marginTop: "2.5rem" }}>Meine Angebote</h2>
          <MenuManager role="VENDOR" items={menuDTO} />
        </>
      )}
    </>
  );
}
