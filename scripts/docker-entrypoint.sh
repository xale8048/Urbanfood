#!/bin/sh
set -eu

echo "Prisma-Migrationen werden angewendet ..."
npx prisma migrate deploy
echo "Urbanfood wird gestartet ..."
exec npm start
