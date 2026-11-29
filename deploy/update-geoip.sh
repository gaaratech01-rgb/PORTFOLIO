#!/usr/bin/env bash
# Télécharge la base de géolocalisation « DB-IP IP to Country Lite » (CC BY 4.0, https://db-ip.com).
# Utilisée pour choisir la langue par défaut selon le pays du visiteur. Lancée chaque mois par cron.
# En cas d'échec, le site continue de fonctionner (détection par la langue du navigateur).
set -uo pipefail
DEST="/var/lib/devgaara/geoip-country.mmdb"
mkdir -p "$(dirname "$DEST")"
TMP="$(mktemp)"
trap 'rm -f "$TMP" "$TMP.gz"' EXIT
for month in "$(date +%Y-%m)" "$(date -d '-1 month' +%Y-%m)"; do
  if curl -fsSL -m 180 "https://download.db-ip.com/free/dbip-country-lite-$month.mmdb.gz" -o "$TMP.gz" \
     && gunzip -c "$TMP.gz" > "$TMP" && [[ -s "$TMP" ]]; then
    install -m 644 "$TMP" "$DEST"
    echo "✓ Base de géolocalisation à jour ($month)"
    exit 0
  fi
done
echo "✗ Téléchargement de la base de géolocalisation impossible (détection par le navigateur en attendant)"
exit 0
