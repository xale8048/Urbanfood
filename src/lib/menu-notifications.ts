import { sendMail, appUrl } from "@/lib/mail";

export function adminEmail(): string {
  return process.env.ADMIN_EMAIL ?? "info@urbanfoodnet.ch";
}

const chf = (cents: number) => "CHF " + (cents / 100).toFixed(2);

// Benachrichtigt den Admin, wenn ein Betreiber ein Angebot erstellt/bearbeitet
export async function notifyAdmin(
  item: { name: string | null; priceCents: number },
  vendorName: string
) {
  return sendMail({
    to: adminEmail(),
    subject: `Freigabe noetig: ${vendorName} – ${item.name ?? "Neues Angebot"}`,
    text: [
      `Hallo Jimmy`,
      "",
      `${vendorName} hat ein Angebot erstellt oder geaendert:`,
      "",
      `Angebot: ${item.name}`,
      `Preis:    ${chf(item.priceCents)}`,
      "",
      `Im Dashboard freigeben: ${appUrl()}/dashboard`,
      "",
      "Dein URBANFOOD-System",
    ].join("\n"),
  });
}
