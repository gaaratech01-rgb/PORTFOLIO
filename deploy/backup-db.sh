#!/usr/bin/env bash
# Sauvegarde quotidienne : base MariaDB + images envoyées (conservées 14 jours).
set -euo pipefail
DEST="/var/backups/devgaara"
STAMP="$(date +%F)"
mkdir -p "$DEST"
chmod 700 "$DEST"
mariadb-dump --single-transaction --routines devgaara | gzip > "$DEST/db-$STAMP.sql.gz"
tar -czf "$DEST/uploads-$STAMP.tar.gz" -C /var/www/devgaara uploads
find "$DEST" -type f -mtime +14 -delete
