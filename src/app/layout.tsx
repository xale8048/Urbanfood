import "./globals.css";
import NavLinks from "./nav-links";

export const metadata = {
  title: "URBANFOOD - Streetfood Foodcourt",
  description: "8 Foodstaende, Catering & Events",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>
        <nav className="nav">
          <a href="/" className="logo">URBANFOOD</a>
          <NavLinks />
        </nav>
        <main>{children}</main>
      </body>
    </html>
  );
}
