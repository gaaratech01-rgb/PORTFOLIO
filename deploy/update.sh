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
# Conserve le port choisi à l'installation
APP_PORT="$(grep -oP '(?<=-p )[0-9]+' /etc/systemd/system/devgaara.service | head -1 || echo 3000)"
render() { sed -e "s/localhost:3000/localhost:$APP_PORT/g" -e "s/-p 3000/-p $APP_PORT/g" -e "s/PORT=3000/PORT=$APP_PORT/g" "$1"; }
render deploy/devgaara.service > /etc/systemd/system/devgaara.service
render deploy/nginx/devgaara.tech.conf > /etc/nginx/sites-available/devgaara.tech
install -m 644 deploy/nginx/devgaara-ssl.conf /etc/nginx/snippets/devgaara-ssl.conf
systemctl daemon-reload
systemctl restart devgaara
nginx -t && systemctl reload nginx
install -m 755 deploy/update-geoip.sh /usr/local/bin/devgaara-geoip
[[ -f /var/lib/devgaara/geoip-country.mmdb ]] || /usr/local/bin/devgaara-geoip
[[ -f /etc/cron.d/devgaara-geoip ]] || echo "30 4 3 * * root /usr/local/bin/devgaara-geoip" > /etc/cron.d/devgaara-geoip
echo "✔ Site mis à jour ($(git rev-parse --short HEAD))"
