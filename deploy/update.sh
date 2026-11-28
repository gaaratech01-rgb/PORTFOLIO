#!/usr/bin/env bash
# Met à jour le site après un push : sudo bash /var/www/devgaara/app/deploy/update.sh
set -euo pipefail
APP_DIR="/var/www/devgaara/app"
BRANCH="${BRANCH:-main}"
[[ $EUID -eq 0 ]] || { echo "Lancez en root (sudo)"; exit 1; }

cd "$APP_DIR"
runuser -u devgaara -- git fetch --quiet origin "$BRANCH"
runuser -u devgaara -- git reset --hard --quiet "origin/$BRANCH"
runuser -u devgaara -- npm ci --no-audit --no-fund
runuser -u devgaara -- npm run db:migrate
runuser -u devgaara -- npm run build
install -m 644 deploy/devgaara.service /etc/systemd/system/devgaara.service
install -m 644 deploy/nginx/devgaara.tech.conf /etc/nginx/sites-available/devgaara.tech
install -m 644 deploy/nginx/devgaara-ssl.conf /etc/nginx/snippets/devgaara-ssl.conf
systemctl daemon-reload
systemctl restart devgaara
nginx -t && systemctl reload nginx
echo "✔ Site mis à jour ($(git rev-parse --short HEAD))"
