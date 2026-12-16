export const metadata = { title: "Datenschutz – URBANFOOD" };

export default function DatenschutzPage() {
  return (
    <section className="narrow">
      <h1>Datenschutzerklärung</h1>
      <p style={{ fontSize: "0.9rem", color: "var(--muted)" }}>
        Stand: Dezember 2026
      </p>

      <h2>1. Verantwortliche Stelle</h2>
      <p>
        Brudis AG, Aargauerstrasse 250, 8048 Zürich, Schweiz
        <br />
        E-Mail: <a href="mailto:info@urbanfoodnet.ch">info@urbanfoodnet.ch</a>
      </p>

      <h2>2. Welche Daten wir erheben</h2>
      <p>
        Bei Anfragen und Bestellungen speichern wir die von dir angegebenen
        Daten: Name, E-Mail-Adresse, Telefonnummer, Bestell- und
        Buchungsdetails. Beim Login zusätzlich deine Benutzerdaten.
      </p>

      <h2>3. Zweck der Verarbeitung</h2>
      <p>
        Die Daten werden ausschliesslich zur Abwicklung deiner Anfragen,
        Bestellungen und Buchungen sowie zur internen Administration verwendet.
        Es findet kein Verkauf von Daten an Dritte statt.
      </p>

      <h2>4. Speicherung und Aufbewahrung</h2>
      <p>
        Die Daten werden auf Servern in der Schweiz (hosttech AG) gespeichert.
        Buchhaltungsdaten werden gemäss gesetzlichen Aufbewahrungspflichten
        (10 Jahre) aufbewahrt.
      </p>

      <h2>5. E-Mail-Versand</h2>
      <p>
        Bestellbestätigungen und Mitteilungen werden über einen externen
        E-Mail-Dienst (Resend Inc., USA) versendet. Dabei werden E-Mail-Adresse
        und Nachrichteninhalt übermittelt.
      </p>

      <h2>6. Deine Rechte</h2>
      <p>
        Du hast das Recht auf Auskunft über deine gespeicherten Daten sowie auf
        Berichtigung oder Löschung. Schreib dazu an{" "}
        <a href="mailto:info@urbanfoodnet.ch">info@urbanfoodnet.ch</a>.
      </p>

      <h2>7. Cookies</h2>
      <p>
        Diese Website verwendet nur technisch notwendige Cookies/Speicherung
        (z.B. Login-Session). Es kommen keine Tracking- oder
        Marketing-Cookies zum Einsatz.
      </p>

      <p style={{ fontSize: "0.8rem", color: "var(--muted)", marginTop: "2rem" }}>
        Hinweis: Diese Erklärung ist eine Vorlage und ersetzt keine
        Rechtsberatung. Vor dem offiziellen Launch durch Fachperson prüfen lassen.
      </p>
    </section>
  );
}
