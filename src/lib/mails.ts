// v12 – zentrale E-Mail-Templates (Resend)
// Eigenständig: importiert Resend direkt. Bestehende src/lib/mail.ts UNVERÄNDERT lassen.
import { Resend } from "resend";

const MAIL_FROM = process.env.MAIL_FROM || "URBANFOOD <info@urbanfoodnet.ch>";
const ADMIN_MAIL = "info@urbanfoodnet.ch";
const STAFF_MAIL = "staff@urbanfoodnet.ch";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

type SendResult = { ok: boolean; id?: string; error?: string };

async function send(to: string, subject: string, html: string): Promise<SendResult> {
  if (!resend) {
    console.log(`[MAIL-CONSOLE] an ${to}: ${subject}`);
    // Nur im lokalen Testmodus ohne API-Key: Inhalt für Ablauftests prüfbar.
    console.log(html);
    return { ok: true };
  }
  try {
    const { data, error } = await resend.emails.send({ from: MAIL_FROM, to, subject, html });
    if (error) return { ok: false, error: JSON.stringify(error) };
    return { ok: true, id: data?.id };
  } catch (e: any) {
    return { ok: false, error: e?.message || String(e) };
  }
}

function esc(s: string) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function shell(title: string, body: string) {
  return `<div style="font-family:Arial,Helvetica,sans-serif;background:#0C0B0A;color:#F4F1EC;padding:24px;border-radius:12px;max-width:560px">
    <div style="letter-spacing:3px;font-weight:bold;margin-bottom:16px;color:#C9A227">URBANFOOD</div>
    <h2 style="margin:0 0 16px;font-size:18px">${title}</h2>
    <div style="font-size:14px;line-height:1.6">${body}</div>
    <div style="margin-top:24px;font-size:12px;color:#8F8A84">URBANFOOD · Aargauerstrasse 252 · 8048 Zürich</div>
  </div>`;
}

function orderLines(items: { name: string; qty: number }[]) {
  return items.map(i => `<tr><td style="padding:4px 12px 4px 0">${esc(i.name)}</td><td style="padding:4px 0"><b>${i.qty}×</b></td></tr>`).join("");
}

// ---------- Coffee: Kunden ----------
export async function mailOrderReceived(to: string, name: string, dateLabel: string, items: { name: string; qty: number }[]) {
  return send(to, "Wir haben deine Bestellung erhalten",
    shell("Bestellung erhalten – merci!",
      `<p>Hoi ${esc(name)},</p><p>wir haben deine Bestellung erhalten. Abholung: <b>${esc(dateLabel)}</b>.</p>
       <table style="margin:8px 0">${orderLines(items)}</table>
       <p>Wir bestätigen deine Bestellung und melden uns, sobald sie abholbereit ist.</p>`));
}

export async function mailOrderConfirmed(to: string, name: string, dateLabel: string) {
  return send(to, "Deine Bestellung ist bestätigt",
    shell("Bestätigt für morgen",
      `<p>Hoi ${esc(name)},</p><p>deine Bestellung ist <b>bestätigt</b> für <b>${esc(dateLabel)}</b>. Wir bereiten alles frisch vor – bis morgen!</p>`));
}

export async function mailOrderReady(to: string, name: string, dateLabel: string) {
  return send(to, "Deine Bestellung ist abholbereit",
    shell("Abholbereit!",
      `<p>Hoi ${esc(name)},</p><p>gute Nachricht: Deine Bestellung für <b>${esc(dateLabel)}</b> ist <b>abholbereit</b>. Wir freuen uns auf dich!</p>`));
}

export async function mailOrderPickedUp(to: string, name: string) {
  return send(to, "Danke für deine Abholung",
    shell("Danke für deinen Besuch",
      `<p>Hoi ${esc(name)},</p><p>vielen Dank für deine Abholung bei URBANFOOD & Coffee – wir freuen uns, dich bald wieder zu sehen!</p>`));
}

export async function mailOrderCancelled(to: string, name: string, reason: string) {
  return send(to, "Deine Bestellung wurde storniert",
    shell("Stornierung",
      `<p>Hoi ${esc(name)},</p><p>leider müssen wir deine Bestellung stornieren. Grund: <b>${esc(reason)}</b>.</p>
       <p>Bitte entschuldige – wir freuen uns auf deine nächste Bestellung!</p>`));
}

// ---------- Catering ----------
export async function mailCateringReceived(to: string, name: string, dateLabel: string) {
  return send(to, "Wir haben deine Catering-Anfrage erhalten",
    shell("Anfrage erhalten",
      `<p>Hoi ${esc(name)},</p><p>danke für deine Catering-Anfrage${dateLabel ? ` für den <b>${esc(dateLabel)}</b>` : ""}.</p>
       <p><b>Wichtig:</b> Cateringanfragen sind noch nicht verbindlich – wir melden uns bei dir für die Details. Antwort innert 24 Stunden.</p>`));
}

export async function mailCateringAdmin(b: { name: string; email: string; phone: string; guests: number; date: string; location: string; message: string }) {
  return send(ADMIN_MAIL, "Neue Catering-Anfrage",
    shell("Neue Catering-Anfrage",
      `<table style="font-size:14px">
        <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Name</td><td>${esc(b.name)}</td></tr>
        <tr><td style="padding:2px 12px 2px 0;color:#C9A227">E-Mail</td><td>${esc(b.email)}</td></tr>
        <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Telefon</td><td>${esc(b.phone)}</td></tr>
        <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Gäste</td><td>${b.guests}</td></tr>
        <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Datum</td><td>${esc(b.date)}</td></tr>
        <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Ort</td><td>${esc(b.location)}</td></tr>
        <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Nachricht</td><td>${esc(b.message)}</td></tr>
      </table><p style="margin-top:12px">Bitte im Dashboard bearbeiten.</p>`));
}

// ---------- Produktion / Lieferanten ----------
export async function mailSupplierOrder(to: string, supplierName: string, dateLabel: string, items: { name: string; qty: number }[]) {
  return send(to, `URBANFOOD Bestellung für ${dateLabel}`,
    shell(`Bestellung für ${esc(dateLabel)}`,
      `<p>Hoi ${esc(supplierName)},</p><p>bitte liefern Sie uns folgende Artikel für den <b>${esc(dateLabel)}</b>:</p>
       <table style="margin:8px 0">${orderLines(items)}</table>
       <p>Abholung/Lieferung: URBANFOOD & Coffee, Aargauerstrasse 252, 8048 Zürich.</p><p>Merci!</p>`));
}

export async function mailSupplierNoDelivery(to: string, supplierName: string, fromLabel: string, toLabel: string, reason: string) {
  return send(to, "Keine Belieferung nötig",
    shell("Betriebsferien",
      `<p>Hoi ${esc(supplierName)},</p><p>zwischen dem <b>${esc(fromLabel)}</b> und dem <b>${esc(toLabel)}</b> brauchen wir <b>keine Belieferung</b> (${esc(reason)}).</p>
       <p>Ab dem nächsten Werktag geht es wieder normal weiter. Merci!</p>`));
}

export async function mailSupplierMissing(
  orderMail = ADMIN_MAIL,
  items: { name: string; qty: number }[] = [],
  suppliersWithoutEmail: string[] = [],
) {
  const supplierHint = suppliersWithoutEmail.length > 0
    ? `<p>Bei folgenden Lieferanten fehlt die E-Mail-Adresse: <b>${esc(suppliersWithoutEmail.join(", "))}</b>.</p>`
    : "";
  return send(orderMail, "Hinweis: Produkte ohne Lieferant",
    shell("Zuordnung fehlt",
      `<p>Folgende bestellte Produkte konnten nicht an einen Lieferanten versendet werden. Bitte im Dashboard zuordnen.</p>
       <table style="margin:8px 0">${orderLines(items)}</table>${supplierHint}`));
}

// ---------- Intern ----------
export async function mailUnconfirmedReminder(orders: { id: string; name: string; email: string; dateLabel: string }[]) {
  const rows = orders.map(o => `<tr><td style="padding:4px 12px 4px 0">${esc(o.name)}</td><td style="padding:4px 12px 4px 0">${esc(o.email)}</td><td>${esc(o.dateLabel)}</td></tr>`).join("");
  return send(ADMIN_MAIL, "Noch unbestätigte Bestellungen für morgen",
    shell(`${orders.length} Bestellung(en) unbestätigt`,
      `<p>Folgende Bestellungen für morgen sind noch nicht bestätigt (Deadline 14:45, Auto-Bestätigung 15:30):</p>
       <table style="margin:8px 0">${rows}</table>`));
}

export async function mailAutoConfirmed(orders: { id: string; name: string; email: string }[]) {
  const rows = orders.map(o => `<tr><td style="padding:4px 12px 4px 0">${esc(o.name)}</td><td>${esc(o.email)}</td></tr>`).join("");
  return send(ADMIN_MAIL, "Auto-Bestätigung erfolgt",
    shell("Bestellungen automatisch bestätigt",
      `<p>Um 15:30 wurden folgende Bestellungen <b>automatisch bestätigt</b> (Mitarbeiterin hat nicht rechtzeitig bestätigt):</p>
       <table style="margin:8px 0">${rows}</table>`));
}

export async function mailClosureSummary(orders: { id: string; name: string; email: string; phone: string; dateLabel: string; items: string }[], fromLabel: string, toLabel: string, reason: string) {
  const rows = orders.map(o =>
    `<tr><td style="padding:4px 8px 4px 0;vertical-align:top"><b>${esc(o.name)}</b><br>${esc(o.email)}<br>${esc(o.phone)}<br>${esc(o.dateLabel)}</td>
     <td style="padding:4px 0;vertical-align:top">${o.items}</td></tr>`).join("");
  return send(ADMIN_MAIL, `Stornierungen wegen Schliessung ${fromLabel}–${toLabel}`,
    shell("Stornierte Bestellungen (Schliessung)",
      `<p>Grund: <b>${esc(reason)}</b> (${esc(fromLabel)} – ${esc(toLabel)})</p>
       <p>Es wurden <b>${orders.length} Bestellung(en)</b> storniert und die Kunden per E-Mail informiert:</p>
       <table style="margin:8px 0;font-size:13px">${rows}</table>`));
}

// ---------- Passwort ----------
export async function mailPasswordReset(to: string, name: string, resetUrl: string) {
  return send(to, "Passwort zurücksetzen",
    shell("Passwort zurücksetzen",
      `<p>Hoi ${esc(name)},</p><p>hier kannst du dein Passwort zurücksetzen (gültig für 24 Stunden):</p>
       <p><a href="${resetUrl}" style="display:inline-block;background:#C9A227;color:#0C0B0A;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Passwort zurücksetzen</a></p>
       <p>Falls du das nicht angefordert hast, ignoriere diese E-Mail.</p>`));
}

export async function mailNewCredentials(to: string, name: string, email: string, tempPassword: string) {
  return send(to, "Deine Zugangsdaten für URBANFOOD",
    shell("Neue Zugangsdaten",
      `<p>Hoi ${esc(name)},</p><p>hier sind deine Zugangsdaten für das URBANFOOD-Dashboard:</p>
       <table style="margin:8px 0">
         <tr><td style="padding:2px 12px 2px 0;color:#C9A227">E-Mail</td><td>${esc(email)}</td></tr>
         <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Passwort</td><td><b>${esc(tempPassword)}</b></td></tr>
       </table>
       <p>Bitte beim ersten Login ändern.</p>`));
}

// ---------- v13: Onboarding / Erinnerungen ----------
export async function mailWelcomeVendor(to: string, standName: string, email: string, tempPassword: string, loginUrl: string) {
  return send(to, "Willkommen bei URBANFOOD – dein Dashboard-Zugang",
    shell("Dein Stand ist eingerichtet",
      `<p>Hoi,</p><p>dein Stand <b>${esc(standName)}</b> ist auf der URBANFOOD-Plattform eingerichtet.</p>
       <p>Deine Zugangsdaten fürs Betreiber-Dashboard:</p>
       <table style="margin:8px 0">
         <tr><td style="padding:2px 12px 2px 0;color:#C9A227">E-Mail</td><td>${esc(email)}</td></tr>
         <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Passwort</td><td><b>${esc(tempPassword)}</b></td></tr>
       </table>
       <p><a href="${loginUrl}" style="display:inline-block;background:#C9A227;color:#0C0B0A;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Zum Dashboard</a></p>
       <p>Bitte ändere dein Passwort beim ersten Login unter „Passwort ändern". Bei Fragen: info@urbanfoodnet.ch</p>`));
}

export async function mailEventCountdownCustomer(to: string, name: string, dateLabel: string) {
  return send(to, `Dein Catering in 2 Tagen – ${dateLabel}`,
    shell("Noch 2 Tage bis zu deinem Catering",
      `<p>Hoi ${esc(name)},</p><p>wir freuen uns: Dein Catering findet am <b>${esc(dateLabel)}</b> statt – in 2 Tagen!</p>
       <p>Bei Änderungen oder Fragen erreichst du uns unter info@urbanfoodnet.ch.</p>`));
}

export async function mailEventCountdownVendor(to: string, vendorName: string, customerName: string, dateLabel: string, guests: number, location: string) {
  return send(to, `Catering-Erinnerung: ${dateLabel}`,
    shell("Catering in 2 Tagen",
      `<p>Hoi ${esc(vendorName)},</p><p>Erinnerung an den Catering-Auftrag:</p>
       <table style="margin:8px 0">
         <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Kunde</td><td>${esc(customerName)}</td></tr>
         <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Datum</td><td>${esc(dateLabel)}</td></tr>
         <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Gäste</td><td>${guests}</td></tr>
         <tr><td style="padding:2px 12px 2px 0;color:#C9A227">Ort</td><td>${esc(location)}</td></tr>
       </table>`));
}

export async function mailDocReminder(to: string, vendorName: string, docTitle: string) {
  return send(to, `Erinnerung: Dokument „${docTitle}" quittieren`,
    shell("Bitte quittieren",
      `<p>Hoi ${esc(vendorName)},</p><p>das Dokument <b>„${esc(docTitle)}"</b> wartet seit über 3 Tagen auf deine Quittierung.</p>
       <p>Bitte im <a href="https://urbanfoodnet.ch/dashboard">Betreiber-Dashboard</a> öffnen und bestätigen. Merci!</p>`));
}

export async function mailReviewAsk(to: string, name: string) {
  return send(to, "Wie hat es geschmeckt?",
    shell("Deine Meinung zählt",
      `<p>Hoi ${esc(name)},</p><p>danke für deine Abholung bei URBANFOOD & Coffee – wie hat es geschmeckt?</p>
       <p><a href="${process.env.GOOGLE_REVIEW_URL || "https://www.google.com/search?q=URBANFOOD+Zürich"}" style="display:inline-block;background:#C9A227;color:#0C0B0A;padding:10px 20px;border-radius:8px;text-decoration:none;font-weight:bold">Jetzt bewerten</a></p>
       <p>Dauert 30 Sekunden und hilft uns enorm. Danke!</p>`));
}

export async function mailMenuStatus(to: string, vendorName: string, statusLabel: string) {
  return send(to, `Dein Menü wurde ${statusLabel}`,
    shell("Menü-Status",
      `<p>Hoi ${esc(vendorName)},</p><p>dein Menü wurde <b>${esc(statusLabel)}</b>.</p>
       <p>Details im <a href="https://urbanfoodnet.ch/dashboard">Betreiber-Dashboard</a>.</p>`));
}

export { ADMIN_MAIL, STAFF_MAIL };
