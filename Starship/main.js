import './page.css';
import { FLIGHTS, VERSIONS, SCORE } from './flights.js';
import { World, layout } from './world.js';
import { RINGS } from './raptor.js';

const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const day = m => m.when || new Date(m.date + 'T12:00:00Z').toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const SHOW = [['all', 'Everything', () => true], ['flights', 'Flights', m => m.kind !== 'engine' && m.kind !== 'pad' && !m.ground], ['engines', 'Raptor', m => m.kind === 'engine'], ['pads', 'Pads', m => m.kind === 'pad'], ['losses', 'Losses', m => m.kind === 'loss' || m.kind === 'mixed']];
const address = to => { try { history.replaceState(null, '', to); } catch { /* some embedded views do not allow it */ } };
const S = { id: FLIGHTS[0].id, over: true, show: 'all', tour: false }; let plan, world;
const list = () => FLIGHTS.filter(SHOW.find(s => s[0] === S.show)[2]), idx = () => Math.max(0, plan.stops.findIndex(s => s.m.id === S.id));
const sizes = id => world ? world.stage(id) : { l: 6, r: 6 };

function filters() { $('#flt').innerHTML = SHOW.map(([v, n]) => `<button id="show-${v}" data-show="${v}" aria-pressed="${S.show === v}">${n}</button>`).join(''); }
function panel() {
  const m = FLIGHTS.find(f => f.id === S.id), i = idx(), p = $('#panel'); p.className = m.kind; p.scrollTop = 0;
  p.innerHTML = `<div class="side"><p class="yr">${m.date.slice(0, 4)}</p><div class="nav"><button id="prev" data-step="-1" ${i ? '' : 'disabled'} aria-label="Previous"><svg viewBox="0 0 24 24"><path d="M15 4L7 12L15 20"/></svg></button><button id="next" data-step="1" ${i < plan.stops.length - 1 ? '' : 'disabled'} aria-label="Next"><svg viewBox="0 0 24 24"><path d="M9 4L17 12L9 20"/></svg></button></div></div>
    <div class="head"><p>${day(m)}</p><h2>${esc(m.name)}</h2><p class="res">${esc(m.result)}</p>${m.first ? `<p class="first">${esc(m.first)}</p>` : ''}</div>
    <dl>${m.spec.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <div class="txt"><p>${esc(m.what)}</p><p>${esc(m.why)}</p><p class="src">Sources: ${m.src.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(', ')}</p></div>`;
}
function mini() {
  const box = $('#mini'), W = Math.max(box.clientWidth, plan.stops.length * 24), H = 92, X = x => 22 + x / Math.max(1, plan.width) * (W - 44), lo = Math.min(...plan.stops.map(s => s.y)), Y = y => 64 - (y - lo) / Math.max(1, plan.top - lo) * 48, on = idx(), end = plan.stops.findLast(s => s.m.kind !== 'plan') || plan.stops[0]; let last = -99;
  const line = (a, b) => 'M' + Array.from({ length: 301 }, (_, i) => { const x = a + (b - a) * i / 300; return `${X(x).toFixed(1)} ${Y(plan.yAt(x)).toFixed(1)}`; }).join('L');
  box.innerHTML = `<svg width="${W}" height="${H}" role="group" aria-label="Timeline"><path class="ln" d="${line(0, end.x)}"/><path class="ln dash" d="${line(end.x, plan.width)}"/>${plan.stops.map((s, i) => { const y = s.m.date.slice(0, 4), x = X(s.x), first = s.m.kind !== 'plan' && (!i || plan.stops[i - 1].m.date.slice(0, 4) !== y) && x - last > 40; if (first) last = x; const cur = !S.over && i === on, k = s.m.kind;
    return `${first ? `<text x="${x}" y="86" text-anchor="middle">${y}</text>` : ''}<g class="${k}" role="button" tabindex="0" data-go="${s.m.id}" aria-label="${esc(s.m.name)}, ${y}" ${cur ? 'aria-current="true"' : ''}><title>${esc(s.m.name)}</title><rect x="${x - 12}" y="0" width="24" height="${H}" fill="transparent"/>${cur ? `<circle class="cur" cx="${x}" cy="${Y(s.y)}" r="11"/>` : ''}${k === 'engine' ? `<path class="dot" d="M${x - 3} ${Y(s.y) - 6}H${x + 3}L${x + 6} ${Y(s.y) + 6}H${x - 6}Z"/>` : k === 'pad' ? `<path class="dot" d="M${x - 3.5} ${Y(s.y) + 7}V${Y(s.y) - 9}H${x + 1.5}V${Y(s.y) - 4}H${x + 8}V${Y(s.y)}H${x + 1.5}V${Y(s.y) + 7}Z"/>` : `<circle class="dot" cx="${x}" cy="${Y(s.y)}" r="${k === 'plan' ? 4.5 : 5.5}"/>`}</g>`; }).join('')}</svg>`;
  box.scrollLeft = S.over ? 0 : X(plan.stops[on].x) - box.clientWidth / 2;
}

// the engines that are lit right now, as seen from below
const dots = (pts, r) => pts.map(([x, y]) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}"/>`).join('');
const SHIP6 = [[0, .3], [2.094, .3], [4.189, .3], [1.047, .72], [3.142, .72], [5.236, .72]].map(([a, r]) => [Math.cos(a) * r * 40, Math.sin(a) * r * 40]);
$('#eng').innerHTML = `<figure id="eb"><svg viewBox="-46 -46 92 92" aria-hidden="true"><circle class="rim" r="44"/>${dots(RINGS.map(([x, y]) => [x * 41, y * 41]), 5)}</svg><figcaption></figcaption></figure><figure id="es"><svg viewBox="-46 -46 92 92" aria-hidden="true"><circle class="rim" r="44"/>${SHIP6.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i < 3 ? 6 : 11}"/>`).join('')}</svg><figcaption></figcaption></figure>`;
const EB = [...document.querySelectorAll('#eb svg circle:not(.rim)')], ES = [...document.querySelectorAll('#es svg circle:not(.rim)')]; let shownBeat, shownEng;
function clock() {
  const a = world?.now, m = plan.stops[idx()]?.m; document.body.classList.toggle('noplay', !a?.dur); if (!a) return;
  $('#seek').max = a.dur; $('#seek').value = world.t; const done = world.t >= a.dur, label = done ? 'Play again' : world.playing ? 'Pause' : 'Play'; if ($('#play').getAttribute('aria-label') !== label) { $('#play').setAttribute('aria-label', label); $('#play').title = label; $('#play path').setAttribute('d', done ? 'M19 12a7 7 0 1 1-2.2-5.1M19 3v5h-5' : world.playing ? 'M8 5V19M16 5V19' : 'M8 5L18 12L8 19Z'); }
  const b = m.beats.findLast(b => world.t >= b[0]), key = b ? m.id + b[0] : ''; if (key !== shownBeat) { shownBeat = key; $('#beat').hidden = !b; if (b) { $('#beat b').textContent = b[1]; $('#beat span').textContent = b[2]; } }
  const e = a.eng?.(world.t), nb = e?.b ? e.b.filter(Boolean).length : -1, ns = e?.s ?? -1, k = nb + '/' + ns; if (k === shownEng) return; shownEng = k; $('#eng').hidden = nb < 0 && ns < 0; $('#eb').hidden = nb < 0; $('#es').hidden = ns < 0;
  if (nb >= 0) { EB.forEach((c, i) => c.classList.toggle('on', !!e.b[i])); $('#eb figcaption').textContent = `Booster ${nb} of 33`; } if (ns >= 0) { ES.forEach((c, i) => c.classList.toggle('on', ns === 1 ? i === 0 : ns <= 3 ? i < ns : ns === 5 ? i !== 4 : i < ns)); $('#es figcaption').textContent = `Ship ${ns} of 6`; }
}

function draw() { const b = document.body.classList; b.toggle('over', S.over); b.toggle('tour', S.tour); $('#tour').textContent = S.tour ? 'Stop the tour' : 'Play it all'; filters(); panel(); mini(); world?.size(); clock(); }
function go(id, o) { S.id = id; S.over = false; draw(); world?.go(idx(), o); address('#' + id); }
const step = d => { if (S.over) return d > 0 && go(plan.stops[0].m.id); const s = plan.stops[idx() + d]; if (s) go(s.m.id); else if (d < 0) home(); };
function home(jump) { S.over = true; S.tour = false; draw(); world?.overview(jump); address(location.pathname + location.search); }
function rebuild() { const l = list(); if (!l.some(m => m.id === S.id)) { const at = Date.parse(FLIGHTS.find(m => m.id === S.id).date); S.id = l.reduce((a, m) => Math.abs(Date.parse(m.date) - at) < Math.abs(Date.parse(a.date) - at) ? m : a).id; } plan = layout(l, sizes); world?.set(plan); draw(); S.over ? world?.overview(true) : world?.go(idx(), { jump: true }); }
let next; const tour = on => { clearTimeout(next); S.tour = on; if (on) go(S.over || idx() === plan.stops.length - 1 ? plan.stops[0].m.id : S.id); else draw(); };

addEventListener('click', e => { const b = e.target.closest('button,g[data-go]'); if (!b) return; const d = b.dataset, id = b.id; if (id !== 'tour' && id !== 'play' && S.tour && (d.go || d.step || id === 'home')) { clearTimeout(next); S.tour = false; }
  if (d.go) go(d.go); else if (d.step) step(+d.step); else if (d.show) { S.show = d.show; rebuild(); } else if (id === 'start') go(plan.stops[0].m.id); else if (id === 'newest') { S.show = 'all'; S.id = 'flight-16-booster'; S.over = false; rebuild(); go(S.id); } else if (id === 'home') home(); else if (id === 'tour' || id === 'tour-start') tour(!S.tour); else if (id === 'play') world.toggle(); else if (id === 'slow') { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); world.speed = on ? .5 : 1; } else if (id === 'zoom-in') world.zoomBy(.7); else if (id === 'zoom-out') world.zoomBy(1.45); else if (id === 'reset') world.resetView();
  if (id && e.detail === 0) document.getElementById(id)?.focus(); });
$('#seek').addEventListener('input', e => world.seek(+e.target.value));
addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key, range = e.target.id === 'seek'; if ((k === 'ArrowRight' || k === 'ArrowLeft') && !range) { e.preventDefault(); step(k === 'ArrowRight' ? 1 : -1); } else if (k === 'Home' && !range) home(); else if (k === ' ' && !e.target.closest('button,g,a') && !S.over) { e.preventDefault(); world?.toggle(); } else if ((k === 'Enter' || k === ' ') && e.target.matches?.('g[data-go]')) { e.preventDefault(); const id = e.target.dataset.go; go(id); document.querySelector(`#mini [data-go="${id}"]`)?.focus(); } else if (world && '+=-0'.includes(k)) k === '0' ? world.resetView() : world.zoomBy(k === '-' ? 1.45 : .7); });

$('#score').innerHTML = `<table><caption>16 full flights, stage by stage</caption><thead><tr><td></td><th scope="col">Caught by the tower</th><th scope="col">Controlled splashdown</th><th scope="col">Lost</th></tr></thead><tbody>${SCORE.map(([n, ...v]) => `<tr><th scope="row">${n}</th>${v.map((x, i) => `<td class="${i === 2 ? 'bad' : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table><table class="ver"><caption>Three versions of the rocket</caption><tbody>${VERSIONS.map(([v, ...c]) => `<tr><th scope="row">${v}</th>${c.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="note">Heights, distances and speeds in the scenes are compressed, and each flight takes seconds instead of hours. The engine diagrams use reported numbers where there are any and the normal plan otherwise.</p>`;
await Promise.race([document.fonts.load('800 60px Archivo', '2026'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
try {
  world = new World($('#gl'), i => { const id = plan.stops[i].m.id; if (S.over || id !== S.id) go(id); }); const light = matchMedia('(prefers-color-scheme: light)'); world.setTheme(light.matches); light.addEventListener('change', () => world.setTheme(light.matches));
  world.onDark = on => document.body.classList.toggle('space', on); world.onView = on => document.body.classList.toggle('moved', on); world.onClock = clock;
  world.onEnd = () => { if (!S.tour) return; clearTimeout(next); next = setTimeout(() => { if (!S.tour) return; const s = plan.stops[idx() + 1]; if (s && s.m.kind !== 'plan') go(s.m.id); else { S.tour = false; if (s) go(s.m.id); else draw(); } }, 2600); };
} catch (e) { console.warn(e); $('#gl').remove(); document.body.classList.add('flat'); $('#nogl').hidden = false; }
const from = decodeURIComponent(location.hash.slice(1)); if (FLIGHTS.some(m => m.id === from)) { S.id = from; S.over = false; }
rebuild(); new ResizeObserver(() => { world?.size(); mini(); }).observe($('#view'));
addEventListener('hashchange', () => { const id = decodeURIComponent(location.hash.slice(1)); if (id !== S.id && plan.stops.some(s => s.m.id === id)) go(id); });
window.starship = { ready: true, world, FLIGHTS, frame(id, t) { S.id = id; S.over = false; draw(); world.still(idx(), t); }, get plan() { return plan; } };
