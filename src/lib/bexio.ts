// Bexio-Integration (Phase 3).
// Mit BEXIO_API_KEY werden echte API-Calls ausgefuehrt (Bexio API v3,
// https://api.bexio.com/3.0/). Ohne Key laeuft alles im Simulations-Modus:
// die Rechnung wird lokal erfasst und der API-Aufruf nur in die Konsole
// geschrieben. Der Payload sollte vor dem produktiven Einsatz einmal gegen
// eine echte Bexio-Testfirma geprueft werden.

export type BexioInvoiceInput = {
  customerName: string;
  customerEmail: string;
  amountCents: number;
  text: string; // Positionsbeschreibung
  recipientEmail?: string; // falls abweichend von customerEmail
};

export type BexioResult = {
  ok: boolean;
  simulated: boolean;
  bexioId?: number;
  message: string;
};

const BASE = "https://api.bexio.com/3.0";

function headers(apiKey: string) {
  return {
    Authorization: `Bearer ${apiKey}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

// Sucht einen Kontakt per E-Mail; erstellt ihn, falls nicht vorhanden.
async function findOrCreateContact(
  apiKey: string,
  input: BexioInvoiceInput
): Promise<number> {
  const search = await fetch(`${BASE}/contact/search`, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({
      criteria: [{ field: "mail", value: input.customerEmail, condition: "=" }],
    }),
  });
  if (!search.ok) throw new Error("Bexio Kontaktsuche fehlgeschlagen: " + search.status);
  const found = await search.json();
  if (Array.isArray(found) && found.length > 0) return found[0].id;

  const create = await fetch(`${BASE}/contact`, {
    method: "POST",
    headers: headers(apiKey),
    body: JSON.stringify({
      name_1: input.customerName,
      mail: input.customerEmail,
    }),
  });
  if (!create.ok) throw new Error("Bexio Kontakterstellung fehlgeschlagen: " + create.status);
  const contact = await create.json();
  return contact.id;
}

export async function createAndSendInvoice(input: BexioInvoiceInput): Promise<BexioResult> {
  const apiKey = process.env.BEXIO_API_KEY;

  if (!apiKey) {
    console.log("=== BEXIO-SIMULATION (kein BEXIO_API_KEY gesetzt) ===");
    console.log("Kontakt:  " + input.customerName + " <" + input.customerEmail + ">");
    console.log("Betrag:   CHF " + (input.amountCents / 100).toFixed(2));
    console.log("Position: " + input.text);
    console.log("Empfaenger: " + (input.recipientEmail ?? input.customerEmail));
    console.log("======================================================");
    return {
      ok: true,
      simulated: true,
      message: "Simulations-Modus: Rechnung lokal erfasst, nicht an Bexio gesendet.",
    };
  }

  try {
    const contactId = await findOrCreateContact(apiKey, input);

    const create = await fetch(`${BASE}/kb_invoice`, {
      method: "POST",
      headers: headers(apiKey),
      body: JSON.stringify({
        contact_id: contactId,
        positions: [
          {
            type: "KbPositionCustom",
            amount: 1,
            unit_price: input.amountCents / 100,
            text: input.text,
          },
        ],
      }),
    });
    if (!create.ok) throw new Error("Bexio Rechnungserstellung fehlgeschlagen: " + create.status);
    const invoice = await create.json();
    const bexioId = invoice.id as number;

    const send = await fetch(`${BASE}/kb_invoice/${bexioId}/send`, {
      method: "POST",
      headers: headers(apiKey),
      body: JSON.stringify({
        recipient_email: input.recipientEmail ?? input.customerEmail,
      }),
    });
    if (!send.ok) throw new Error("Bexio Versand fehlgeschlagen: " + send.status);

    return { ok: true, simulated: false, bexioId, message: "Rechnung " + bexioId + " erstellt und versendet." };
  } catch (err) {
    return { ok: false, simulated: false, message: String(err) };
  }
}
