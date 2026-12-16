#!/bin/sh
set -eu

PROJECT_DIR=/opt/urbanfood
BACKUP_DIR=${BACKUP_DIR:-$PROJECT_DIR/backups}
TIMESTAMP=$(date +%Y%m%d-%H%M%S)
DUMP="$BACKUP_DIR/urbanfood-$TIMESTAMP.dump"
STORAGE_BACKUP="$BACKUP_DIR/storage-$TIMESTAMP.tar.gz"

mkdir -p "$BACKUP_DIR"
cd "$PROJECT_DIR"

docker compose -f docker-compose.prod.yml exec -T db pg_dump -U urbanfood -d urbanfood --format=custom --file=/tmp/urbanfood-backup.dump
docker compose -f docker-compose.prod.yml cp db:/tmp/urbanfood-backup.dump "$DUMP"
docker compose -f docker-compose.prod.yml exec -T db rm -f /tmp/urbanfood-backup.dump
docker compose -f docker-compose.prod.yml exec -T app tar -czf - -C /app/storage . > "$STORAGE_BACKUP"
chmod 600 "$DUMP" "$STORAGE_BACKUP"
find "$BACKUP_DIR" -type f -mtime +14 -delete
printf '%s\n' "Backup erstellt: $DUMP" "Dokumente gesichert: $STORAGE_BACKUP"
