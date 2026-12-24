// The controls every page has: buttons, keys, the timeline, full screen, and light or dark.
import { t } from './i18n.js';
import { PATHS, icon } from './icons.js';

export { PATHS, icon };
export const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// Previous and next, for entry i of n. `prefix` keeps the ids apart when a page shows the pair twice
export const stepButtons = (i, n, prefix = '') => `<button id="${prefix}prev" data-step="-1" ${i ? '' : 'disabled'} aria-label="${t('prev')}">${icon('back')}</button><button id="${prefix}next" data-step="1" ${i < n - 1 ? '' : 'disabled'} aria-label="${t('next')}">${icon('on')}</button>`;
// A row of buttons of which one is on: options are [value, name], and a click finds the value in data-<key>
export const choices = (key, options, value) => options.map(([v, name]) => `<button id="${key}-${v}" data-${key}="${v}" aria-pressed="${value === v}">${name}</button>`).join('');

// The timeline: the same line as in the 3D view, with a mark per entry. A click on a mark is a click on [data-go].
// on: the entry shown now, or -1. room: width per entry. bottom, rise: where the lowest value sits and how far the highest is above it. fine: points along the line.
// planned(m): only planned, so dashed. year(m): may carry a year label. dot(s, x, y): the mark. under({ X, Y, W }): drawn below the line. tip(m): shown on hover.
export function timeline(box, { plan, on, room = 24, height = 92, bottom = 64, rise = 48, low = 0, fine = 300, planned = () => false, year = () => true, dot, under, tip = m => m.name, kind = () => '' }) {
  const { stops, yAt } = plan, W = Math.max(box.clientWidth, stops.length * room), PAD = 22, X = x => PAD + x / Math.max(1, plan.width) * (W - PAD * 2), Y = y => bottom - (y - low) / Math.max(1, plan.top - low) * rise;
  const line = (a, b) => 'M' + Array.from({ length: fine + 1 }, (_, i) => { const x = a + (b - a) * i / fine; return `${X(x).toFixed(1)} ${Y(yAt(x)).toFixed(1)}`; }).join('L'), end = stops.findLast(s => !planned(s.m)) || stops[0], of = s => s.m.date.slice(0, 4); let last = -99;
  const mark = (s, i) => {
    const y = of(s), x = X(s.x), first = year(s.m) && (!i || of(stops[i - 1]) !== y) && x - last > room + 16; if (first) last = x;
    return `${first ? `<text x="${x}" y="${height - 6}" text-anchor="middle">${y}</text>` : ''}<g class="${kind(s.m)}" role="button" tabindex="0" data-go="${s.m.id}" aria-label="${esc(s.m.name)}, ${y}" ${i === on ? 'aria-current="true"' : ''}><title>${esc(tip(s.m))}</title><rect x="${x - room / 2}" y="0" width="${room}" height="${height}" fill="transparent"/>${i === on ? `<circle class="cur" cx="${x}" cy="${Y(s.y)}" r="11"/>` : ''}${dot(s, x, Y(s.y))}</g>`;
  };
  box.innerHTML = `<svg width="${W}" height="${height}" role="group" aria-label="${t('timeline')}">${under?.({ X, Y, W }) || ''}<path class="ln" d="${line(0, end.x)}"/>${end.x < plan.width ? `<path class="ln dash" d="${line(end.x, plan.width)}"/>` : ''}${stops.map(mark).join('')}</svg>`;
  box.scrollLeft = on < 0 ? 0 : X(stops[on].x) - box.clientWidth / 2;
}

// Zoom buttons and keys: arrows step, Home goes back to the start, + and - zoom, 0 resets, F goes full screen where the page has that button.
// world(): the 3D view, if there is one. space(e) and escape() are for what a page can pause or close.
export function controls({ world, step, home, go, space, escape }) {
  const zoom = { 'zoom-in': w => w.zoomBy(.7), 'zoom-out': w => w.zoomBy(1.45), 'zoom-reset': w => w.resetView() }, screen = fullScreen();
  addEventListener('click', e => { const f = zoom[e.target.closest('button')?.id]; if (f && world()) f(world()); });
  addEventListener('keydown', e => {
    const k = e.key, el = e.target, slider = el.type === 'range'; if (e.ctrlKey || e.metaKey || e.altKey || el.matches?.('select')) return;
    if (k.toLowerCase() === 'f') screen?.(); else if (k === 'Escape') escape?.();
    else if (k.length === 1 && '+=-_0'.includes(k)) { const w = world(); if (w) k === '0' ? w.resetView() : w.zoomBy('+='.includes(k) ? .7 : 1.45); }
    else if ((k === 'ArrowRight' || k === 'ArrowLeft') && !slider) { e.preventDefault(); step(k === 'ArrowRight' ? 1 : -1); }
    else if (k === 'Home' && !slider) home();
    else if ((k === 'Enter' || k === ' ') && el.matches?.('g[data-go]')) { e.preventDefault(); const id = el.dataset.go; go(id); $(`#mini [data-go="${id}"]`)?.focus(); }
    else if (k === ' ' && !el.closest?.('button,g,a')) space?.(e);
  });
}

// Full screen, where the page has the button and the browser allows it (iPhones do not)
function fullScreen() {
  const b = $('#screen'); if (!b) return; b.hidden = !document.fullscreenEnabled;
  const draw = () => { const name = document.fullscreenElement ? 'screenOff' : 'screen'; b.innerHTML = icon(name); b.setAttribute('aria-label', t(name)); b.title = `${t(name)} (F)`; };
  const toggle = () => { if (document.fullscreenEnabled) (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {}); };
  document.addEventListener('fullscreenchange', draw); draw(); b.addEventListener('click', toggle); return toggle;
}

// Starts the 3D view with make(), in the device's light or dark. Gives nothing when the browser cannot show it.
export async function start3D(make) {
  await Promise.race([document.fonts.load('800 60px Archivo', '2026'), new Promise(r => setTimeout(r, 2500))]).catch(() => {}); // the years are drawn with the page's font
  try { const world = make($('#gl')), light = matchMedia('(prefers-color-scheme: light)'); world.setTheme(light.matches); light.addEventListener('change', () => world.setTheme(light.matches)); world.onView = on => document.body.classList.toggle('moved', on); world.onDark = on => document.body.classList.toggle('dark', on); return world; } catch (e) { console.warn(e); $('#gl').remove(); }
}
