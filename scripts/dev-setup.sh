#!/bin/bash
# Richtet den URBANFOOD-Codespace automatisch ein und startet den Dev-Server.
set -e
cd "${CODESPACE_VSCODE_FOLDER:-$PWD}"

# .env anlegen, falls noch nicht vorhanden (inkl. frischem AUTH_SECRET)
if [ ! -f .env ]; then
  cp .env.example .env
  SECRET=$(node -e "console.log(require('crypto').randomBytes(32).toString('base64'))")
  echo "AUTH_SECRET=\"$SECRET\"" >> .env
  echo "==> .env erstellt (AUTH_SECRET generiert)"
fi

echo "==> Abhaengigkeiten installieren (dauert ein paar Minuten)"
npm install
npm install --no-save embedded-postgres

echo "==> PostgreSQL starten"
nohup node scripts/start-db.mjs > /tmp/pg.log 2>&1 &

echo "==> Warte auf PostgreSQL..."
for i in $(seq 1 45); do
  grep -q "POSTGRES_BEREIT" /tmp/pg.log 2>/dev/null && break
  sleep 2
done
if ! grep -q "POSTGRES_BEREIT" /tmp/pg.log; then
  echo "PostgreSQL-Start fehlgeschlagen:"
  cat /tmp/pg.log
  exit 1
fi

echo "==> Datenbank-Schema anlegen"
npx prisma db push

echo "==> Seed-Daten laden"
npm run db:seed

echo "==> Dev-Server starten (Port 3000)"
npx next dev -p 3000 -H 0.0.0.0
