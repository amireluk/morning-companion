import { drawKid, itemIcon, weatherIcon, colorOf } from './art.js';
import { planOutfit, phasesOf, isRainy, levelIndex, LEVEL_NAMES, LEVEL_COLORS } from './outfit.js';
import { resolveLocation, fetchForecast, fetchNearest, MODEL_NAMES, dateKey, iconKind, demoDay } from './weather.js';
import { load, save, isReader } from './store.js';
import { openSettings } from './settings.js';
import { computeAlerts, baselineOf } from './alerts.js';

const LABELS = {
  tee: 'חולצה קצרה', longsleeve: 'חולצה ארוכה', sweatshirt: 'סווטשירט', coat: 'מעיל',
  shorts: 'מכנס קצר', pants: 'מכנס ארוך', sneakers: 'נעליים', sandals: 'סנדלים', boots: 'מגפיים',
  umbrella: 'מטריה', beanie: 'כובע צמר', gloves: 'כפפות', scarf: 'צעיף', cap: 'כובע',
};
const DAYS = ['ראשון', 'שני', 'שלישי', 'רביעי', 'חמישי', 'שישי', 'שבת'];

const params = new URLSearchParams(location.search);
const DEMO = params.get('demo');
const DEMO_HOUR = params.has('hour') ? Number(params.get('hour')) : null;
const DEBUG = params.has('debug'); // per-model temperatures under the scene

let settings = load();
// at night the screen dims only after this long without a touch (not on opening)
const AWAKE_MS = 2 * 60_000;
const state = { loc: null, forecast: null, error: null, fetchedAt: 0, wakeUntil: Date.now() + AWAKE_MS, view: null, autoView: 0, viewUntil: 0, graph: false };
const VIEW_MS = 30_000; // a tapped tile shows its outfit for this long, then back to morning
const app = document.getElementById('app');

// The real visible height, measured. On Android the installed (full-screen)
// app can start with a stale 100dvh that is taller than the screen until the
// next relayout, which made the page scroll a little on first open.
function fitHeight() {
  const h = window.visualViewport?.height || window.innerHeight;
  document.documentElement.style.setProperty('--app-h', `${Math.round(h)}px`);
}
fitHeight();
addEventListener('resize', fitHeight);
window.visualViewport?.addEventListener('resize', fitHeight);
addEventListener('orientationchange', () => setTimeout(fitHeight, 300));
addEventListener('pageshow', fitHeight);
// the switch to full screen can land a moment after load
for (const ms of [250, 800, 2000]) setTimeout(fitHeight, ms);

const now = () => {
  const d = new Date();
  if (DEMO_HOUR != null) d.setHours(DEMO_HOUR, 0, 0, 0);
  return d;
};

// ---------- helpers ----------
// one colour per feel level (freezing → very hot), so the chip colour, the word
// and the clothes all follow the same rules table
const levelColor = (t) => {
  const i = levelIndex(t, settings.rules), n = settings.rules.levels.length;
  return LEVEL_COLORS[Math.round((i / Math.max(1, n - 1)) * (LEVEL_COLORS.length - 1))];
};
const deg = (t) => `${Math.round(t)}°`;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// name a part of the day by the hours it covers
function phaseName(from, to) {
  const mid = (from + to) / 2;
  if (mid < 11) return 'בוקר';
  if (mid < 14) return 'צהריים';
  if (mid < 18) return 'אחה״צ';
  return 'ערב';
}

// a word for how it feels outside (the level names from the rules table)
const feelWord = (t) => LEVEL_NAMES[levelIndex(t, settings.rules)];

// ---------- data ----------
async function refresh() {
  if (DEMO) { render(); return; }
  try {
    state.loc = await resolveLocation(settings.location);
    state.forecast = await fetchForecast(state.loc);
    state.error = null;
    if (DEBUG) state.nearest = await fetchNearest(state.loc).catch(() => null);
  } catch (e) {
    state.error = e;
  }
  state.fetchedAt = Date.now();
  render();
}

// ?debug: each model's air temperature per hour, the median, wind, the
// feels-like the app uses, and the median from the nearest (sea) grid cell
function debugPanel(day, key) {
  const near = state.nearest?.[key];
  const f = (x) => (x == null ? '–' : Math.round(x));
  const rows = day.filter((h) => h.hour >= Math.max(0, settings.leaveHour - 2) && h.hour <= settings.returnHour).map((h) => {
    const nh = near?.find((x) => x.hour === h.hour);
    return `<tr><td>${h.hour}:00</td>${(h.models || []).map((t) => `<td>${f(t)}</td>`).join('')}` +
      `<td><b>${f(h.temp)}</b></td><td>${f(h.wind)}</td><td><b>${f(h.feels)}</b></td><td>${f(nh?.temp)}</td></tr>`;
  }).join('');
  return `<div class="debug-panel"><table><thead><tr><th>שעה</th>${MODEL_NAMES.map((m) => `<th>${m}</th>`).join('')}` +
    `<th>חציון</th><th>רוח</th><th>מורגש</th><th>ים</th></tr></thead><tbody>${rows}</tbody></table>` +
    `<div class="debug-meta">${state.loc ? `${state.loc.lat.toFixed(3)}, ${state.loc.lon.toFixed(3)}` : ''} · ${key}</div></div>`;
}

function targetDay(n) {
  const tomorrow = n.getHours() >= settings.switchHour;
  const d = new Date(n);
  if (tomorrow) d.setDate(d.getDate() + 1);
  return { tomorrow, date: d, key: dateKey(d) };
}

// Dark outside right now? Taken from the forecast's day/night flag for this
// hour (it follows sunrise and sunset); falls back to 19:00–06:00.
function isDark(n) {
  const today = DEMO ? demoDay(DEMO) : state.forecast?.days?.[dateKey(n)];
  const h = today?.find((x) => x.hour === n.getHours());
  if (h && h.day != null) return !h.day;
  return n.getHours() >= 19 || n.getHours() < 6;
}

// ---------- render ----------
function render() {
  const n = now();
  const { tomorrow, date, key } = targetDay(n);
  const hour = n.getHours();
  const night = isDark(n);
  document.body.classList.toggle('tomorrow', tomorrow);
  document.body.classList.toggle('night', night && Date.now() > state.wakeUntil);
  manageWakeLock();

  const day = DEMO ? demoDay(DEMO) : state.forecast?.days?.[key];
  const kids = settings.kids.length ? settings.kids : [];
  const readers = kids.some(isReader);

  let body;
  if (!day) {
    body = `<div class="empty">${weatherIcon(state.error ? 'cloudy' : 'partly')}<div class="spinner"></div></div>`;
  } else {
    const win = day.filter((h) => h.hour >= settings.leaveHour && h.hour <= settings.returnHour);
    // the tile lit up by default: the part of the day it is now (tomorrow: morning)
    const parts = phasesOf(win);
    const nowPart = parts.findIndex((ph) => hour <= ph[ph.length - 1].hour);
    state.autoView = tomorrow || nowPart < 0 ? (tomorrow ? 0 : parts.length - 1) : nowPart;
    body = timeline(win, readers) + (state.graph ? dayGraph(win, day, tomorrow, n) : '') + alertsRow(win, key) +
      scene(kids, planOutfit(win, 0, settings.rules), tomorrow, win);
  }
  app.innerHTML = header(tomorrow, date) + body;
  if (DEBUG) {
    // below the app (which keeps its one-screen layout); the page scrolls to it
    const el = document.getElementById('debug') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'debug' }));
    el.innerHTML = day ? debugPanel(day, key) : '';
    document.body.classList.add('debug');
  }
  bindGear();
  showHint();
}

function header(tomorrow, date) {
  // the app's name is the question it answers; in the evening it's about tomorrow.
  // Under it: the day and the place, on one line.
  const locName = DEMO ? `דמו: ${DEMO}` : state.loc?.name || (state.loc ? (state.loc.source === 'default' ? 'תל אביב' : 'המיקום שלך') : '');
  const stale = state.forecast?.stale || state.error ? '<i class="stale" title="אין חיבור – מציג נתונים שמורים"></i>' : '';
  const place = locName ? `<span class="sub-sep">·</span>${stale}<span class="sub-loc">${esc(locName)}</span>` : stale;
  const badge = `<div class="day-badge${tomorrow ? ' moon' : ''}">${weatherIcon(tomorrow ? 'sunrise' : 'clear')}` +
    `<div class="titles"><h1 class="app-title">${tomorrow ? 'מה לובשים מחר?' : 'מה לובשים היום?'}</h1>` +
    `<span class="day-sub"><span>${tomorrow ? 'מחר, ' : ''}יום ${DAYS[date.getDay()]}</span>${place}</span></div></div>`;
  return `<header class="top">${badge}<button class="gear" aria-label="הגדרות"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></header>`;
}

// Three tiles: morning / noon / evening of the hours the kids are out.
function timeline(win, readers) {
  const view = currentView();
  const tiles = phasesOf(win).map((ph, i) => {
    const rainy = ph.filter((x) => isRainy(x, settings.rules));
    const h = rainy.length ? rainy.reduce((a, b) => (b.precip > a.precip ? b : a)) : ph[Math.floor(ph.length / 2)];
    let kind = iconKind(h);
    if (rainy.length) {
      // light rain draws fewer drops than heavy rain
      const mm = ph.reduce((t, x) => t + (x.precip || 0), 0);
      if (!['storm', 'snow'].includes(kind)) kind = mm >= 2 ? 'rain' : 'drizzle';
    }
    // show the coldest feels-like hour of this part of the day: that is the
    // hour the clothes are chosen for, so number, word, colour and outfit agree
    const cold = ph.reduce((a, b) => (b.feels < a.feels ? b : a));
    const feels = cold.feels;
    const pop = Math.max(...ph.map((x) => x.pop));
    const from = ph[0].hour, to = ph[ph.length - 1].hour + 1;
    return `<button type="button" class="phase${i === view ? ' on' : ''}" data-phase="${i}" aria-pressed="${i === view}">` +
      weatherIcon(kind, !h.day) +
      `<div class="ptext"><span class="pname">${phaseName(from, to)}</span>` +
      `<div class="tchip" style="background:${levelColor(feels)}"><bdi dir="ltr">${Math.round(feels)}°</bdi></div>` +
      `<span class="pfeel">${feelWord(feels)}</span>` +
      (rainy.length ? `<div class="pop">💧 ${pop}%</div>` : '') +
      `</div></button>`;
  }).join('');
  return `<section class="timeline">${tiles}</section>`;
}

// Which part of the day the scene shows: 0 = morning (what to wear when
// leaving), or a tapped tile, until it times out.
function currentView() {
  if ((state.view != null || state.graph) && Date.now() > state.viewUntil) { state.view = null; state.graph = false; }
  return state.view ?? state.autoView;
}

// The day at a glance, opened by tapping the chosen tile again: temperature
// along the day, and rain only if there is any. Laid out like the tiles –
// morning on the right – with the chosen part of the day lit up.
function dayGraph(partsWin, day, tomorrow, now) {
  // one extra hour before leaving, just to look at (for an early start)
  const before = day.find((h) => h.hour === partsWin[0].hour - 1);
  const win = before ? [before, ...partsWin] : partsWin;
  const off = before ? 1 : 0;
  const W = 600, H = 170, padX = 26, top = 34, bottom = 104;
  const n = win.length;
  const x = (i) => W - padX - (i * (W - 2 * padX)) / Math.max(1, n - 1); // right to left
  const t = win.map((h) => h.feels);
  const lo = Math.min(...t) - 1, hi = Math.max(...t) + 1;
  const y = (v) => bottom - ((v - lo) / (hi - lo)) * (bottom - top);
  const parts = phasesOf(partsWin);
  const view = Math.min(currentView(), parts.length - 1);
  // light band behind the chosen part of the day
  let start = off;
  for (let i = 0; i < view; i++) start += parts[i].length;
  const end = start + parts[view].length - 1;
  const half = (W - 2 * padX) / Math.max(1, n - 1) / 2;
  const band = `<rect x="${x(end) - half}" y="6" width="${x(start) - x(end) + 2 * half}" height="${H - 12}" rx="14" class="g-band"/>`;
  // rain: soft blue bars from the bottom, only if it may rain
  const rainy = win.some((h) => h.pop >= 20);
  const bars = rainy ? win.map((h, i) => {
    const bh = (h.pop / 100) * 40;
    return h.pop >= 20 ? `<rect x="${x(i) - 10}" y="${H - 20 - bh}" width="20" height="${bh}" rx="5" class="g-rain"/>` : '';
  }).join('') : '';
  // temperature: a smooth line, a coloured dot and the number at every hour
  const pts = win.map((h, i) => [x(i), y(h.feels)]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], mx = (x0 + x1) / 2;
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  const dots = win.map((h, i) => {
    const [px, py] = pts[i];
    return `<circle cx="${px}" cy="${py}" r="7" fill="${levelColor(h.feels)}" class="g-dot"/>` +
      `<text x="${px}" y="${py - 14}" class="g-num">${Math.round(h.feels)}°</text>`;
  }).join('');
  const rainLabel = rainy ? (() => {
    const i = win.reduce((m, h, j) => (h.pop > win[m].pop ? j : m), 0);
    return `<text x="${x(i)}" y="${H - 24 - (win[i].pop / 100) * 40}" class="g-pop">💧${win[i].pop}%</text>`;
  })() : '';
  const hours = win.map((h, i) => (i % 2 === 0 || i === n - 1 ? `<text x="${x(i)}" y="${H - 2}" class="g-hour">${h.hour}</text>` : '')).join('');
  // "now": a line at the current time, like weather apps (today only)
  const fh = now.getHours() + now.getMinutes() / 60 - win[0].hour;
  const nowLine = !tomorrow && fh >= 0 && fh <= n - 1
    ? `<line x1="${x(fh)}" y1="16" x2="${x(fh)}" y2="${H - 18}" class="g-now"/><text x="${x(fh)}" y="12" class="g-now-t">עכשיו</text>`
    : '';
  return `<section class="graph" aria-label="מזג האוויר לאורך היום"><svg viewBox="0 0 ${W} ${H}">` +
    band + bars + rainLabel + nowLine + `<path d="${d}" class="g-line"/>` + dots + hours + `</svg></section>`;
}

// "שים לב" – only when there's something unusual to point out
function alertsRow(win, key) {
  // the past week (same hours) is the yardstick for "unusual"
  const days = DEMO ? null : state.forecast?.days;
  const past = days ? Object.keys(days).filter((k) => k < key).sort().slice(-7)
    .map((k) => days[k].filter((h) => h.hour >= settings.leaveHour && h.hour <= settings.returnHour)) : [];
  const alerts = computeAlerts(win, settings.rules, baselineOf(past));
  if (!alerts.length) return '';
  return `<section class="alerts" aria-label="שים לב"><b class="alerts-title">שים לב</b>` +
    alerts.map((a) => `<div class="alert">${weatherIcon(a.icon)}<span>${esc(a.text)}</span></div>`).join('') +
    `</section>`;
}

// All the kids together, dressed alike for leaving the house, with one row of
// clothing cards and one bag for what's needed later.
function scene(kids, plan, tomorrow, win) {
  if (!plan) return '';
  // tapping noon/afternoon dresses the kids for that part of the day; the
  // morning view (default) is what to put on when leaving the house
  const view = Math.min(currentView(), plan.phases.length - 1);
  // morning shows what to put on when leaving (with the bag); a later part
  // shows that part's outfit
  const ph = view ? plan.phases[view] : null;
  const m = ph || plan.morning;
  // size figures by age relative to the oldest kid, so siblings differ in
  // height but a kid on their own fills the scene
  const raw = (kid) => (kid.look === 'baby' ? 56 : Math.max(70, Math.min(100, 70 + ((kid.age ?? 6) - 3) * 6))); // babies are small
  const tallest = Math.max(...kids.map(raw));
  const figs = kids.map((kid) => {
    const h = Math.round((raw(kid) / tallest) * 100);
    const name = kid.name ? `<div class="fig-name" style="--c:${kid.color}">${esc(kid.name)}</div>` : '';
    return `<div class="fig" style="--h:${h}"><div class="fig-art">${drawKid(kid, m, { mood: m.mood })}</div>${name}</div>`;
  }).join('');
  const card = (id) => `<div class="card">${itemIcon(id, colorOf(kids[0], id))}<div class="clabel">${LABELS[id] || ''}</div></div>`;
  const worn = [m.shirt, m.bottom, m.shoes, ...m.layers, ...m.acc];
  const bag = !ph && plan.bag.length
    ? `<div class="bag"><div class="bag-title">לקחת איתך</div><div class="bag-items">${plan.bag.map(card).join('')}</div>` +
      `<div class="bag-arrow">⬇</div><div class="bag-icon">${itemIcon('backpack')}</div></div>`
    : '';
  return `<main class="scene kids-${kids.length}"><div class="scene-body"><div class="figs">${figs}</div>${bag}</div>` +
    `<div class="items">${worn.map(card).join('')}</div></main>`;
}

// ---------- settings access (long press on the gear) ----------
function bindGear() {
  app.querySelector('.gear')?.addEventListener('click', showSettings);
  app.querySelectorAll('.phase').forEach((b) => b.addEventListener('click', () => {
    const i = +b.dataset.phase;
    // tapping a tile shows that part of the day; tapping the chosen tile again
    // opens (or closes) the day graph
    if (i === currentView()) { state.graph = !state.graph; state.view = i; }
    else state.view = i;
    state.viewUntil = Date.now() + VIEW_MS;
    render();
    clearTimeout(state.viewTimer);
    state.viewTimer = setTimeout(render, VIEW_MS + 100);
  }));
}

function showSettings() {
  hideHint();
  openSettings(settings, (next) => {
    settings = { ...next, kidsSetUp: true };
    save(settings);
    refresh();
  });
}

// ---------- first-time hint: points at the menu until someone sets up the kids ----------
// Shown on every launch while the kids are still the random starter kid; one
// tap anywhere puts it away until the next launch, a tap on the menu opens it.
let hintGone = false;
function hideHint() { hintGone = true; document.querySelector('.hint-layer')?.remove(); }
function showHint() {
  const gear = app.querySelector('.gear');
  if (hintGone || settings.kidsSetUp || !gear || document.querySelector('.settings')) return;
  let el = document.querySelector('.hint-layer');
  if (!el) {
    el = document.createElement('div');
    el.className = 'hint-layer';
    el.innerHTML = `<div class="hint-spot"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg></div>
      <svg class="hint-arrow" viewBox="0 0 120 90" aria-hidden="true"><path d="M110,82 C96,40 60,20 16,14" /><path d="M30,4 L14,14 L28,26" /></svg>
      <div class="hint-bubble"><b>לחץ להוספת ילד</b></div>`;
    el.addEventListener('click', (e) => {
      const r = app.querySelector('.gear')?.getBoundingClientRect();
      const onGear = r && e.clientX >= r.left - 12 && e.clientX <= r.right + 12 && e.clientY >= r.top - 12 && e.clientY <= r.bottom + 12;
      if (onGear) showSettings(); else hideHint();
    });
    document.body.appendChild(el);
  }
  const r = gear.getBoundingClientRect();
  el.style.setProperty('--x', `${r.left + r.width / 2}px`);
  el.style.setProperty('--y', `${r.top + r.height / 2}px`);
}
addEventListener('resize', () => showHint());

// ---------- screen: always on, dimmed by an overlay at night ----------
// (releasing the wake lock at night would let Android lock the tablet, and a
// tap would then land on the lock screen instead of showing tomorrow)
let lock = null;
async function manageWakeLock() {
  if (!('wakeLock' in navigator) || lock || document.visibilityState !== 'visible') return;
  try {
    lock = await navigator.wakeLock.request('screen');
    lock.addEventListener('release', () => { lock = null; });
  } catch { /* not allowed right now */ }
}

// any touch keeps full brightness for a while; in the dark the screen dims
// again once nobody has touched it for AWAKE_MS
document.addEventListener('pointerdown', () => {
  state.wakeUntil = Date.now() + AWAKE_MS;
  // only lift the dimming; a full redraw here would swallow the tap
  document.body.classList.remove('night');
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  state.wakeUntil = Date.now() + AWAKE_MS; // reopened: start bright
  if (Date.now() - state.fetchedAt > 15 * 60_000) refresh(); else render();
});

setInterval(render, 60_000);
setInterval(refresh, 30 * 60_000);

if ('serviceWorker' in navigator && !DEMO) navigator.serviceWorker.register('sw.js').catch(() => {});

render();
refresh();
