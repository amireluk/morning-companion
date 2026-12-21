// Location + forecast (Open-Meteo, free, no API key) with an offline cache,
// plus synthetic demo days for trying the app without network.

export const TEL_AVIV = { name: 'תל אביב', lat: 32.0853, lon: 34.7818 };

const CACHE_KEY = 'mc.forecast';
const POS_KEY = 'mc.lastPosition';

export function getPosition(timeoutMs = 10000) {
  return new Promise((resolve) => {
    if (!('geolocation' in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: p.coords.latitude, lon: p.coords.longitude }),
      () => resolve(null),
      { timeout: timeoutMs, maximumAge: 6 * 3600 * 1000 },
    );
  });
}

// Resolve where we are: manual choice, detected position, last known, or Tel Aviv.
export async function resolveLocation(loc) {
  if (loc?.mode === 'manual' && loc.lat != null) return { ...loc, source: 'manual' };
  const pos = await getPosition();
  if (pos) {
    const last = readJSON(POS_KEY);
    let name = last && near(last, pos) ? last.name : null;
    if (!name) name = await reverseName(pos).catch(() => null);
    const res = { ...pos, name: name || '', source: 'auto' };
    writeJSON(POS_KEY, res);
    return res;
  }
  const last = readJSON(POS_KEY);
  if (last) return { ...last, source: 'last' };
  return { ...TEL_AVIV, source: 'default' };
}

const near = (a, b) => Math.abs(a.lat - b.lat) < 0.05 && Math.abs(a.lon - b.lon) < 0.05;

async function reverseName({ lat, lon }) {
  const r = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=he`);
  if (!r.ok) return null;
  const j = await r.json();
  return j.city || j.locality || null;
}

// City name lookup for the settings' type-ahead (works from about 3 letters).
// Israeli places come first.
export async function searchCity(q) {
  const r = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=12&language=he&format=json`);
  if (!r.ok) throw new Error('search failed');
  const j = await r.json();
  return (j.results || [])
    .map((x, i) => ({
      name: x.name,
      detail: [x.admin1, x.country].filter(Boolean).join(', '),
      lat: x.latitude,
      lon: x.longitude,
      rank: (x.country_code === 'IL' ? 0 : 100) + i,
    }))
    .sort((a, b) => a.rank - b.rank)
    .slice(0, 8)
    .map(({ rank, ...c }) => c);
}

const HOURLY = 'temperature_2m,relative_humidity_2m,precipitation_probability,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,uv_index,is_day';
// Several forecast models, and for each hour the middle value (median) of
// their temperatures, wind and rain amount: one model that runs cold or warm
// on a given morning can't drag the number with it. Open-Meteo's own pick
// ('best_match') adds the weather icon, day/night and UV, and a vote.
const MODELS = ['best_match', 'ecmwf_ifs025', 'icon_seamless', 'gfs_seamless', 'meteofrance_seamless', 'ukmo_seamless'];
const MEDIAN = ['temperature_2m', 'relative_humidity_2m', 'precipitation_probability', 'precipitation', 'wind_speed_10m', 'wind_gusts_10m'];

export const MODEL_NAMES = ['אוטו', 'EC', 'ICON', 'GFS', 'FR', 'UK']; // ECMWF, DWD, NOAA, Météo-France, UK Met Office

// Debug only (?debug): the same forecast from Open-Meteo's default grid cell,
// the nearest *land* cell — on the coast it runs cold on winter mornings.
export async function fetchLand({ lat, lon }) {
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&hourly=${HOURLY}&models=${MODELS.join(',')}&cell_selection=land&timezone=auto&forecast_days=2`);
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return parse(await r.json());
}

export async function fetchForecast({ lat, lon }) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(3)}&longitude=${lon.toFixed(3)}&hourly=${HOURLY}&models=${MODELS.join(',')}&cell_selection=nearest&timezone=auto&past_days=7&forecast_days=3`; // past week: baseline for "unusual"
  // cell_selection=nearest: the grid cell the point is in, even if part sea. The
  // default (nearest land cell) put the coast inland: 7° on a 12° Tel Aviv morning.
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error('HTTP ' + r.status);
    const days = parse(await r.json());
    writeJSON(CACHE_KEY, { lat, lon, at: Date.now(), days });
    return { days, at: Date.now(), stale: false };
  } catch (e) {
    const c = readJSON(CACHE_KEY);
    if (c && near(c, { lat, lon })) return { days: c.days, at: c.at, stale: true };
    throw e;
  }
}

function median(vals) {
  const v = vals.filter((x) => x != null && !Number.isNaN(x)).sort((a, b) => a - b);
  if (!v.length) return null;
  const m = v.length >> 1;
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

// "Feels like" the way phones show it (US National Weather Service): wind chill
// at 10° and below, heat index from 27° up, otherwise the air temperature.
// (Open-Meteo's apparent_temperature uses the Australian formula, which runs
// 3–5° colder than this in a mild, breezy Israeli winter.)
export function feelsLike(t, windKmh, rh) {
  if (t <= 10 && windKmh > 4.8) {
    const v = windKmh ** 0.16;
    return Math.min(t, 13.12 + 0.6215 * t - 11.37 * v + 0.3965 * t * v);
  }
  if (t >= 27) {
    const f = t * 9 / 5 + 32;
    let hi = 0.5 * (f + 61 + (f - 68) * 1.2 + rh * 0.094);
    if (hi >= 80) {
      hi = -42.379 + 2.04901523 * f + 10.14333127 * rh - 0.22475541 * f * rh - 0.00683783 * f * f -
        0.05481717 * rh * rh + 0.00122874 * f * f * rh + 0.00085282 * f * rh * rh - 0.00000199 * f * f * rh * rh;
      if (rh < 13 && f <= 112) hi -= ((13 - rh) / 4) * Math.sqrt((17 - Math.abs(f - 95)) / 17);
      else if (rh > 85 && f <= 87) hi += ((rh - 85) / 10) * ((87 - f) / 5);
    }
    return Math.max(t, (hi - 32) * 5 / 9);
  }
  return t;
}

// → { 'YYYY-MM-DD': [ {hour, temp, feels, pop, precip, code, wind, gust, uv, day} ] }
function parse(j) {
  const h = j.hourly, out = {};
  // with several models each field comes per model: temperature_2m_ecmwf_ifs025 …
  const col = (name, model) => h[`${name}_${model}`] ?? (model === 'best_match' ? h[name] : undefined);
  // best_match is one of the others (ICON in Israel): leave it out so no model counts twice
  const mid = (name, i) => median(MODELS.slice(1).map((m) => col(name, m)?.[i]));
  const best = (name, i) => col(name, 'best_match')?.[i] ?? median(MODELS.map((m) => col(name, m)?.[i]));
  h.time.forEach((t, i) => {
    const [date, hm] = t.split('T');
    const temp = mid('temperature_2m', i);
    if (temp == null) return;
    const round1 = (x) => (x == null ? x : Math.round(x * 10) / 10);
    (out[date] ||= []).push({
      hour: parseInt(hm, 10),
      temp: round1(temp),
      feels: round1(feelsLike(temp, mid('wind_speed_10m', i) ?? 0, mid('relative_humidity_2m', i) ?? 50)),
      pop: Math.round(mid('precipitation_probability', i) ?? 0),
      precip: round1(mid('precipitation', i) ?? 0),
      code: best('weather_code', i) ?? 0,
      wind: round1(mid('wind_speed_10m', i) ?? 0),
      gust: round1(mid('wind_gusts_10m', i) ?? 0),
      uv: best('uv_index', i) ?? 0,
      day: best('is_day', i) ?? 1,
      models: MODELS.map((m) => round1(col('temperature_2m', m)?.[i])), // for ?debug
    });
  });
  return out;
}

export function dateKey(d) {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// WMO weather code (+wind) → icon name
export function iconKind(h) {
  const c = h.code;
  if (c >= 95) return 'storm';
  if ((c >= 71 && c <= 77) || c === 85 || c === 86) return 'snow';
  if ((c >= 61 && c <= 67) || (c >= 80 && c <= 82)) return 'rain';
  if (c >= 51 && c <= 57) return 'drizzle';
  if (c === 45 || c === 48) return 'fog';
  if (h.wind >= 35) return 'wind';
  if (c === 3) return 'cloudy';
  if (c === 1 || c === 2) return 'partly';
  return 'clear';
}

// ---------- demo days ----------
// Each scenario: hourly feels-like curve (index = hour) + rain/codes.
const DEMOS = {
  hot: { lo: 25, hi: 33, code: 0, uv: 9 },
  warm: { lo: 19, hi: 26, code: 1, uv: 7 },
  layers: { lo: 9, hi: 22, code: 1, uv: 5 },
  mild: { lo: 16, hi: 21, code: 2, uv: 4 },
  cool: { lo: 11, hi: 16, code: 3, uv: 2 },
  rain: { lo: 10, hi: 14, code: 63, pop: 90, precip: 3, uv: 1 },
  pmrain: { lo: 13, hi: 19, code: 2, uv: 3, rainFrom: 14 },
  cold: { lo: 2, hi: 9, code: 3, uv: 1 },
};
export const DEMO_NAMES = Object.keys(DEMOS);

// rain: optional override – 'none' | 'pm' (from 14:00) | 'all'
export function demoDay(name, rain) {
  const d = { ...(DEMOS[name] || DEMOS.layers) };
  if (rain === 'none') { delete d.pop; delete d.rainFrom; if (d.code >= 51) d.code = 3; }
  if (rain === 'pm') { delete d.pop; d.rainFrom = 14; if (d.code >= 51) d.code = 2; }
  if (rain === 'all') { delete d.rainFrom; d.pop = 90; d.precip = 3; d.code = 63; }
  const hours = [];
  for (let hour = 0; hour < 24; hour++) {
    // coldest ~6:00, warmest ~14:00
    const x = Math.cos(((hour - 14) / 24) * 2 * Math.PI);
    const k = hour >= 6 && hour <= 14 ? (1 - Math.cos(((hour - 6) / 8) * Math.PI)) / 2 : (x + 1) / 2;
    const feels = Math.round((d.lo + (d.hi - d.lo) * k) * 10) / 10;
    const raining = d.pop || (d.rainFrom && hour >= d.rainFrom);
    hours.push({
      hour, temp: feels, feels,
      pop: raining ? (d.pop || 80) : 5,
      precip: raining ? (d.precip || 1) : 0,
      code: raining ? (d.rainFrom ? 61 : d.code) : d.code,
      wind: 10,
      uv: hour >= 9 && hour <= 15 ? d.uv : 1,
      day: hour >= 6 && hour < 18 ? 1 : 0,
    });
  }
  return hours;
}

function readJSON(k) {
  try { return JSON.parse(localStorage.getItem(k)); } catch { return null; }
}
function writeJSON(k, v) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* ignore */ }
}
