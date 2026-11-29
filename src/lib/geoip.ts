import { readFileSync, statSync } from "node:fs";
import { Reader, type CountryResponse } from "mmdb-lib";

/**
 * Géolocalisation IP → pays, à partir d'une base locale au format MaxMind (.mmdb),
 * par défaut DB-IP « IP to Country Lite » (CC BY 4.0, https://db-ip.com), mise à jour
 * chaque mois sur le VPS. Sans base, la fonction renvoie null (détection par le navigateur).
 */
const DB_PATH = process.env.GEOIP_DB || "/var/lib/devgaara/geoip-country.mmdb";

let reader: Reader<CountryResponse> | null = null;
let loadedMtime = 0;
let lastCheck = 0;

function getReader() {
  const now = Date.now();
  if (now - lastCheck < 60_000) return reader; // vérifie le fichier au plus une fois par minute
  lastCheck = now;
  try {
    const mtime = statSync(DB_PATH).mtimeMs;
    if (!reader || mtime !== loadedMtime) {
      reader = new Reader<CountryResponse>(readFileSync(DB_PATH));
      loadedMtime = mtime;
    }
  } catch {
    reader = null;
  }
  return reader;
}

export function countryFromIp(ip: string | null | undefined): string | null {
  if (!ip) return null;
  try {
    return getReader()?.get(ip.trim())?.country?.iso_code ?? null;
  } catch {
    return null;
  }
}
