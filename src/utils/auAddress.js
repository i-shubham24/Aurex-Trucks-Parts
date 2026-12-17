import { api } from "../lib/api";

export const AU_STATES = [
  { value: "VIC", label: "Victoria" },
  { value: "NSW", label: "New South Wales" },
  { value: "QLD", label: "Queensland" },
  { value: "SA", label: "South Australia" },
  { value: "WA", label: "Western Australia" },
  { value: "TAS", label: "Tasmania" },
  { value: "ACT", label: "Australian Capital Territory" },
  { value: "NT", label: "Northern Territory" },
];

/** The state an Australian postcode belongs to (Australia Post ranges), or "" if unknown. */
export function stateForPostcode(pc) {
  if (!/^\d{4}$/.test(String(pc || ""))) return "";
  const n = Number(pc);
  if ((n >= 200 && n <= 299) || (n >= 2600 && n <= 2618) || (n >= 2900 && n <= 2920)) return "ACT";
  if (n >= 800 && n <= 999) return "NT";
  if (n >= 1000 && n <= 2999) return "NSW";
  if ((n >= 3000 && n <= 3999) || (n >= 8000 && n <= 8999)) return "VIC";
  if ((n >= 4000 && n <= 4999) || (n >= 9000 && n <= 9999)) return "QLD";
  if (n >= 5000 && n <= 5999) return "SA";
  if (n >= 6000 && n <= 6999) return "WA";
  if (n >= 7000 && n <= 7999) return "TAS";
  return "";
}

/** "ROXBURGH PARK" -> "Roxburgh Park" */
export const titleCase = (s = "") =>
  String(s)
    .toLowerCase()
    .replace(/\b([a-z])/g, (m) => m.toUpperCase())
    .replace(/\bMc([a-z])/g, (_, c) => `Mc${c.toUpperCase()}`);

/** Suburb / postcode suggestions: the same locality list the courier quotes against. */
export async function searchLocalities(q) {
  const res = await api.get(`/shipping/localities?q=${encodeURIComponent(q)}`, { auth: false });
  return res?.data?.localities || [];
}

/** Same lookup, plus whether it could be checked at all (ok=false: outage, not "no such place"). */
export async function lookupLocalities(q) {
  const res = await api.get(`/shipping/localities?q=${encodeURIComponent(q)}`, { auth: false });
  return { list: res?.data?.localities || [], ok: res?.data?.lookupOk !== false };
}

/** "St. Kilda " -> "ST KILDA", for comparing what was typed with the courier's suburb list. */
export const normSuburb = (s = "") =>
  String(s).toUpperCase().replace(/[^A-Z ]/g, " ").replace(/\s+/g, " ").trim();

/** Edit distance, for "Mickelham" vs "Mickleham". */
export function editDistance(a = "", b = "") {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    const cur = [i];
    for (let j = 1; j <= n; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = cur;
  }
  return prev[n];
}

// Street suggestions are off until the API has a Google key; remember that so we stop asking.
let streetLookupEnabled = true;
export const streetLookupOn = () => streetLookupEnabled;

export async function suggestStreetAddresses(q, session) {
  if (!streetLookupEnabled) return [];
  const res = await api.get(
    `/shipping/address-suggestions?q=${encodeURIComponent(q)}&session=${encodeURIComponent(session)}`,
    { auth: false }
  );
  if (res?.data?.enabled === false) streetLookupEnabled = false;
  return res?.data?.suggestions || [];
}

export async function streetAddressDetails(placeId, session) {
  const res = await api.get(
    `/shipping/address-details/${encodeURIComponent(placeId)}?session=${encodeURIComponent(session)}`,
    { auth: false }
  );
  return res?.data?.address || null;
}

export const newPlacesSession = () => {
  try {
    if (crypto.randomUUID) return crypto.randomUUID().replace(/-/g, "");
  } catch {}
  return `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 12)}`;
};
