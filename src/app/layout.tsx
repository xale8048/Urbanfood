import "./globals.css";
import NavLinks from "./nav-links";

export const metadata = {
  metadataBase: new URL(process.env.APP_URL ?? "http://localhost:3000"),
  title: "URBANFOOD – Streetfood Foodcourt",
  description: "8 Foodstände, Catering & Events – Zürich",
  openGraph: { images: ["/og-image.jpg"] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <nav className="nav">
          <div className="nav-links">
            <a href="/#staende">Foodstände</a>
            <a href="/bestellen">Bestellen &amp; Abholen</a>
            <a href="/#coffee">URBANFOOD &amp; Coffee</a>
            <a href="/#catering">Catering</a>
          </div>
          <NavLinks />
        </nav>

        {/* URBANFOOD-Logo, langgezogen unter dem Header */}
        <a href="/" className="logo-banner" aria-label="URBANFOOD Startseite">
          <img src="/logo-weiss.png" alt="URBANFOOD" />
        </a>

        <main>{children}</main>

        <footer>
          <span>© URBANFOOD – eine Marke der Brudis AG, Zürich</span>
          <span>
            <a href="/impressum">Impressum</a> · <a href="/datenschutz">Datenschutz</a>
          </span>
        </footer>
      </body>
    </html>
  );
}
