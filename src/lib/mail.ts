type Mail = { to: string; subject: string; text: string; html?: string };

// Versendet E-Mails via Resend (falls RESEND_API_KEY gesetzt),
// sonst wird die Mail nur in die Konsole geschrieben (Dev-Modus).
export async function sendMail(mail: Mail): Promise<{ delivered: boolean }> {
  const apiKey = process.env.RESEND_API_KEY;

  if (!apiKey) {
    console.log("=== MAIL-ENTWURF (kein RESEND_API_KEY gesetzt) ===");
    console.log("An: " + mail.to);
    console.log("Betreff: " + mail.subject);
    console.log(mail.text);
    console.log("==================================================");
    return { delivered: false };
  }

  const { Resend } = await import("resend");
  const resend = new Resend(apiKey);
  const from = process.env.MAIL_FROM ?? "URBANFOOD <catering@urbanfood.ch>";

  const { error } = await resend.emails.send({ from, ...mail });
  if (error) {
    console.error("Mailversand fehlgeschlagen:", error);
    return { delivered: false };
  }
  return { delivered: true };
}

export function appUrl(): string {
  return process.env.APP_URL ?? "http://localhost:3000";
}
