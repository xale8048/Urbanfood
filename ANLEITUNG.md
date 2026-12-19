# URBANFOOD v11 = v10b + alle neuen Notizen (19.12.2026)
# Ein Paket, eine Installation. Ersetzt alle bisherigen Pakete.

========================================================
INHALT
========================================================
AUS v10b (war noch nicht installiert – jetzt alles auf einmal):
- Coffee: Bestätigen OHNE Lagerabzug (kein Fehler mehr), Tagesproduktion
  7 Tage (Admin + Staff), Staff bestätigt Tagesbestellung (14:45),
  18:00-Agent mailt Lieferanten + Kopie info@, Archiv 10 Tage,
  Stand-Detailseiten /staenden/[id], Produktbild- + Stand-Logo-Upload

NEU IN v11 (Jimmys Notizen 19.12.):
1. Startseiten-Kacheln: NUR Produktname + Preis, Button "mehr Details"
   -> Stand-Seite (URBANFOOD-Banner, Stand-Logo gross, Angebote mit
   Bild + Beschreibung + ZUTATEN)
2. Betreiber editiert eigene Stand-Beschreibung (MAX 140 Zeichen,
   Live-Zähler) – "Mein Stand"-Bereich im Betreiber-Dashboard
3. Mengenwahl /bestellen: +/− Buttons + sichtbares Feld
4. Hinweis "Erst ab April 2027 verfügbar": Coffee-Band + /bestellen
   (Erinnerung zum Entfernen am 01.04.2027 liegt bei Ragu ✅)
5. Catering-Anfrage: Anlässe-Chips (Frühstück, Znüni, Lunch, Zvieri,
   Abendessen, Nachts-Service, Partyservice – Mehrfachauswahl),
   Hinweis "noch nicht verbindlich" beim Absenden
6. Navigation: "Catering" -> direkt /anfrage
7. Neue Erlebnis-Karte "Erlebnis mit Freunden an beliebigen Orten"
8. Alle Kästchen gleich hoch (CSS) + ausgewogene Teaser
9. Zutaten-Feld pro Produkt (Betreiber, kommagetrennt, max 500 Zeichen)

v15-BACKLOG (NICHT jetzt – nur im Gedächtnis): Vorbestellungen für
Stände (Kunde bestellt -> Betreiber-Dashboard + E-Mail, Bar bei Abholung),
Umsatz pro Stand einzeln + total im Admin (mit Jimmy verfeinern)

========================================================
INSTALLATION (eine Migration, ein Cron-Setup)
========================================================
1. Dateien einbauen (menu-manager.tsx, dashboard/page.tsx, layout.tsx,
   page.tsx, bestellen/* werden ERSETZT – lokale Tweaks vorher sichern)
2. npx prisma migrate dev --name v11_occasions_ingredients
   (legt Booking.occasions + MenuItem.ingredients an; ProductionDay
   kommt mit, falls phase10b_production noch fehlt)
3. .env: CRON_SECRET=<openssl rand -base64 32>
4. Server-Cron (nur Produktiv): 0 18 * * * docker compose -f
   /opt/urbanfood/docker-compose.prod.yml exec -T app sh -c
   "curl -X POST -H 'x-cron-secret: $CRON_SECRET'
   http://localhost:3000/api/coffee/production-order"
5. Lokal testen, dann Push nach Jimmys OK

========================================================
TEST (abnehmen Punkt für Punkt)
========================================================
[ ] Startseite: Kacheln gleich hoch, nur Name+Preis, "mehr Details" klickbar
[ ] Stand-Seite: Banner, grosses Logo, Zutaten bei Produkten
[ ] Betreiber: Beschreibung editieren (140-Zeichen-Zähler), Logo + Bild +
      Zutaten hochladen
[ ] /bestellen: +/− Buttons sichtbar, Hinweis April 2027 oben
[ ] /anfrage: Anlässe-Chips wählbar, Hinweis beim Button, "Catering"
      im Menü landet direkt hier
[ ] Admin: Buchungstabelle zeigt Anlässe unter dem Erlebnis
[ ] Staff: Tabs + Tagesproduktion + Bestätigung; 18:00-curl sendet Mail
[ ] Coffee-Band: Hinweis unter dem Bestellen-Button
