#!/usr/bin/env bash
# ════════════════════════════════════════════════════════════════════
#  Installation complète de devgaara.tech sur un VPS Ubuntu 22.04 / 24.04 (ou Debian 12)
#
#  Usage (en root, sur le VPS) :
#    curl -fsSL https://raw.githubusercontent.com/gaaratech01-rgb/portfolio/main/deploy/setup-vps.sh -o setup-vps.sh
#    sudo bash setup-vps.sh
#
#  Prérequis : les enregistrements DNS A (et AAAA si IPv6) de devgaara.tech et
#  www.devgaara.tech pointent déjà vers l'IP du VPS.
#
#  Aucun secret n'est stocké dans le dépôt : le mot de passe MariaDB de l'application
#  et AUTH_SECRET sont générés ici, le mot de passe SMTP est demandé (saisie masquée).
# ════════════════════════════════════════════════════════════════════
set -euo pipefail

DOMAIN="devgaara.tech"
WWW_DOMAIN="www.devgaara.tech"
LE_EMAIL="${LE_EMAIL:-contact@devgaara.tech}"
REPO_URL="${REPO_URL:-https://github.com/gaaratech01-rgb/portfolio.git}"
BRANCH="${BRANCH:-main}"
APP_USER="devgaara"
BASE_DIR="/var/www/devgaara"
APP_DIR="$BASE_DIR/app"
UPLOAD_DIR="$BASE_DIR/uploads"
DB_NAME="devgaara"
DB_USER="devgaara"
# Port local de l'application : 3000 par défaut, ou le premier port libre si 3000 est déjà pris
# (autres applications pm2/Node sur le même VPS). Forçable : APP_PORT=3100 bash setup-vps.sh
APP_PORT="${APP_PORT:-}"

log() { printf "\n\033[1;34m▶ %s\033[0m\n" "$*"; }
[[ $EUID -eq 0 ]] || { echo "Lancez ce script en root (sudo bash setup-vps.sh)"; exit 1; }

log "Paquets système"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q curl git nginx mariadb-server certbot ufw openssl ca-certificates dnsutils

if ! command -v node >/dev/null || [[ "$(node -v | cut -d. -f1 | tr -d v)" -lt 20 ]]; then
  log "Node.js 22 LTS"
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash -
  apt-get install -y -q nodejs
fi
node -v

log "Utilisateur système et dossiers"
id "$APP_USER" >/dev/null 2>&1 || useradd --system --create-home --home-dir "/home/$APP_USER" --shell /usr/sbin/nologin "$APP_USER"
mkdir -p "$UPLOAD_DIR" /var/www/certbot
chown -R "$APP_USER:$APP_USER" "$BASE_DIR"

log "Code source ($REPO_URL, branche $BRANCH)"
if [[ -d "$APP_DIR/.git" ]]; then
  runuser -u "$APP_USER" -- git -C "$APP_DIR" fetch --quiet origin "$BRANCH"
  runuser -u "$APP_USER" -- git -C "$APP_DIR" checkout --quiet "$BRANCH"
  runuser -u "$APP_USER" -- git -C "$APP_DIR" reset --hard --quiet "origin/$BRANCH"
else
  # Dépôt privé : utilisez une URL avec jeton GitHub en lecture seule, ou une clé de déploiement
  runuser -u "$APP_USER" -- git clone --quiet --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
fi

log "MariaDB : base et utilisateur dédié (l'application n'utilise jamais root)"
systemctl enable --now mariadb
# Sur Ubuntu/Debian, root se connecte par socket sans mot de passe. Si un mot de passe
# root a été défini, il est demandé ici (jamais enregistré sur le disque).
if ! mariadb -e "SELECT 1" >/dev/null 2>&1; then
  read -rsp "  Mot de passe root MariaDB : " MYSQL_PWD; echo
  export MYSQL_PWD
  mariadb -e "SELECT 1" >/dev/null || { echo "Connexion root MariaDB impossible"; exit 1; }
fi
ENV_FILE="$APP_DIR/.env"
if [[ -f "$ENV_FILE" ]] && grep -q '^DATABASE_URL=' "$ENV_FILE"; then
  echo "  .env existant conservé"
else
  DB_PASS="$(openssl rand -hex 24)"
  mariadb <<SQL
CREATE DATABASE IF NOT EXISTS \`$DB_NAME\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASS';
CREATE USER IF NOT EXISTS '$DB_USER'@'127.0.0.1' IDENTIFIED BY '$DB_PASS';
ALTER USER '$DB_USER'@'localhost' IDENTIFIED BY '$DB_PASS';
ALTER USER '$DB_USER'@'127.0.0.1' IDENTIFIED BY '$DB_PASS';
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES ON \`$DB_NAME\`.* TO '$DB_USER'@'localhost', '$DB_USER'@'127.0.0.1';
FLUSH PRIVILEGES;
SQL

  log "Email (SMTP Hostinger)"
  read -rp "  Adresse email SMTP [contact@devgaara.tech] : " SMTP_USER
  SMTP_USER="${SMTP_USER:-contact@devgaara.tech}"
  while true; do
    read -rsp "  Mot de passe de la boîte $SMTP_USER (saisie masquée, vide = plus tard) : " SMTP_PASSWORD; echo
    [[ "$SMTP_PASSWORD" != *"'"* ]] && break
    echo "  Le mot de passe ne doit pas contenir d'apostrophe (') ; modifiez-le dans hPanel ou éditez .env à la main."
  done
  read -rp "  Recevoir les notifications de messages sur [$SMTP_USER] : " CONTACT_EMAIL
  CONTACT_EMAIL="${CONTACT_EMAIL:-$SMTP_USER}"

  umask 077
  cat > "$ENV_FILE" <<ENV
NEXT_PUBLIC_SITE_URL=https://$DOMAIN
DATABASE_URL=mysql://$DB_USER:$DB_PASS@127.0.0.1:3306/$DB_NAME
AUTH_SECRET=$(openssl rand -hex 32)
UPLOAD_DIR=$UPLOAD_DIR
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=$SMTP_USER
SMTP_PASSWORD='$SMTP_PASSWORD'
SMTP_FROM='GaaraTech <$SMTP_USER>'
CONTACT_EMAIL=$CONTACT_EMAIL
ENV
  chown "$APP_USER:$APP_USER" "$ENV_FILE"
  chmod 600 "$ENV_FILE"
  echo "  .env créé ($ENV_FILE, lisible uniquement par $APP_USER)"
fi

log "Dépendances, schéma de base et build"
cd "$APP_DIR"
runuser -u "$APP_USER" -- npm ci --no-audit --no-fund
runuser -u "$APP_USER" -- npm run db:migrate
runuser -u "$APP_USER" -- npm run build

log "Service systemd"
systemctl stop devgaara 2>/dev/null || true
PREVIOUS_PORT=""
[[ -f /etc/systemd/system/devgaara.service ]] && PREVIOUS_PORT="$(grep -oP '(?<=-p )[0-9]+' /etc/systemd/system/devgaara.service | head -1 || true)"
if [[ -z "$APP_PORT" ]]; then
  for candidate in $PREVIOUS_PORT 3000 $(seq 3100 3199); do
    if ! ss -ltnH "( sport = :$candidate )" | grep -q .; then APP_PORT="$candidate"; break; fi
  done
fi
echo "  Port local de l'application : $APP_PORT"
# Les fichiers du dépôt utilisent 3000 : on applique le port choisi
render() { sed -e "s/localhost:3000/localhost:$APP_PORT/g" -e "s/-p 3000/-p $APP_PORT/g" -e "s/PORT=3000/PORT=$APP_PORT/g" "$1"; }
render deploy/devgaara.service > /etc/systemd/system/devgaara.service
chmod 644 /etc/systemd/system/devgaara.service
systemctl daemon-reload
systemctl enable devgaara
systemctl restart devgaara

log "Nginx (HTTP) + certificat Let's Encrypt"
install -m 644 deploy/nginx/devgaara-ssl.conf /etc/nginx/snippets/devgaara-ssl.conf
rm -f /etc/nginx/sites-enabled/default
if [[ ! -f "/etc/letsencrypt/live/$DOMAIN/fullchain.pem" ]]; then
  render deploy/nginx/devgaara.tech.http.conf > /etc/nginx/sites-available/$DOMAIN
  ln -sf /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/$DOMAIN
  nginx -t && systemctl reload nginx
  # Vérifie que le domaine pointe bien vers CE serveur avant de solliciter Let's Encrypt
  TOKEN="check-$(openssl rand -hex 8)"
  mkdir -p /var/www/certbot/.well-known/acme-challenge
  echo "$TOKEN" > "/var/www/certbot/.well-known/acme-challenge/$TOKEN"
  # Résolution via un DNS public (comme Let's Encrypt), sans dépendre du cache local du VPS
  for host in "$DOMAIN" "$WWW_DOMAIN"; do
    PUBLIC_IP="$(dig +short A "$host" @1.1.1.1 | grep -E '^[0-9.]+$' | tail -1)"
    if [[ "$(curl -4 -fsS -m 10 --resolve "$host:80:${PUBLIC_IP:-0.0.0.0}" "http://$host/.well-known/acme-challenge/$TOKEN" 2>/dev/null)" != "$TOKEN" ]]; then
      echo "✗ http://$host ne répond pas depuis ce serveur."
      echo "  IP de ce VPS : $(curl -4 -s -m 5 ifconfig.me) — IP du DNS public : ${PUBLIC_IP:-introuvable}"
      echo "  Corrigez l'enregistrement DNS (A @ → IP du VPS, CNAME www → $DOMAIN), attendez la propagation, puis relancez."
      rm -f "/var/www/certbot/.well-known/acme-challenge/$TOKEN"
      exit 1
    fi
  done
  rm -f "/var/www/certbot/.well-known/acme-challenge/$TOKEN"
  certbot certonly --webroot -w /var/www/certbot -d "$DOMAIN" -d "$WWW_DOMAIN" \
    --email "$LE_EMAIL" --agree-tos --no-eff-email --non-interactive
fi

log "Nginx (HTTPS)"
render deploy/nginx/devgaara.tech.conf > /etc/nginx/sites-available/$DOMAIN
ln -sf /etc/nginx/sites-available/$DOMAIN /etc/nginx/sites-enabled/$DOMAIN
nginx -t && systemctl reload nginx

# Rechargement de Nginx après chaque renouvellement automatique du certificat
mkdir -p /etc/letsencrypt/renewal-hooks/deploy
printf '#!/bin/sh\nsystemctl reload nginx\n' > /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh
chmod +x /etc/letsencrypt/renewal-hooks/deploy/reload-nginx.sh

log "Pare-feu"
# Le VPS peut héberger d'autres services : on n'active jamais UFW automatiquement,
# on ajoute seulement les règles nécessaires s'il est déjà actif.
if ufw status | grep -q "Status: active"; then
  ufw allow OpenSSH >/dev/null
  ufw allow 'Nginx Full' >/dev/null
  echo "  UFW actif : SSH, 80 et 443 autorisés"
else
  echo "  UFW inactif : laissé tel quel (le port $APP_PORT n'écoute que sur localhost)"
fi

log "Sauvegarde quotidienne de la base (03:15, 14 jours conservés)"
install -m 755 deploy/backup-db.sh /usr/local/bin/devgaara-backup
echo "15 3 * * * root /usr/local/bin/devgaara-backup" > /etc/cron.d/devgaara-backup

log "Géolocalisation (langue par défaut selon le pays) — base DB-IP mise à jour chaque mois"
install -m 755 deploy/update-geoip.sh /usr/local/bin/devgaara-geoip
/usr/local/bin/devgaara-geoip
echo "30 4 3 * * root /usr/local/bin/devgaara-geoip" > /etc/cron.d/devgaara-geoip

log "Compte administrateur du site"
if [[ "$(mariadb -N -e "SELECT COUNT(*) FROM \`$DB_NAME\`.admin_users")" == "0" ]]; then
  runuser -u "$APP_USER" -- npm run admin:create
else
  echo "  Un compte admin existe déjà (npm run admin:create -- email pour en ajouter/réinitialiser)"
fi

log "Terminé ✔  https://$DOMAIN  —  admin : https://$DOMAIN/admin"
