export const metadata = { title: "Impressum – URBANFOOD" };

export default function ImpressumPage() {
  return (
    <section className="narrow">
      <h1>Impressum</h1>

      <h2>Diensteanbieter</h2>
      <p>
        URBANFOOD ist eine Marke der <strong>Brudis AG</strong>
        <br />
        Aargauerstrasse 250
        <br />
        8048 Zürich
        <br />
        Schweiz
      </p>

      <h2>Betrieb / Lokal</h2>
      <p>
        URBANFOOD Foodcourt
        <br />
        Aargauerstrasse 252
        <br />
        8048 Zürich
      </p>

      <h2>Kontakt</h2>
      <p>
        E-Mail: <a href="mailto:info@urbanfoodnet.ch">info@urbanfoodnet.ch</a>
      </p>

      <h2>Handelsregister</h2>
      <p>
        Handelsregister des Kantons Zürich
        <br />
        UID / CHE-Nummer: <strong>CHE-363.685.296</strong>
      </p>

      <h2>Haftung für Inhalte und Links</h2>
      <p style={{ fontSize: "0.9rem", color: "var(--muted)" }}>
        Die Inhalte dieser Website wurden mit Sorgfalt erstellt. Für Richtigkeit,
        Vollständigkeit und Aktualität wird keine Gewähr übernommen. Links auf
        externe Websites führen zu Inhalten Dritter, für die keine Verantwortung
        übernommen wird.
      </p>

      <h2>Urheberrechte</h2>
      <p style={{ fontSize: "0.9rem", color: "var(--muted)" }}>
        Die auf dieser Website enthaltenen Inhalte (Texte, Bilder, Logos) sind
        urheberrechtlich geschützt und dürfen ohne Zustimmung der Brudis AG
        nicht verwendet werden.
      </p>
    </section>
  );
}
