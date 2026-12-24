// A whole page where every entry is an animated scene. The page brings its entries, scenes and own look; this runs everything else.
// See "Add a page" in README.md for what an entry and a scene hold.
import './base.css';
import './scene-page.css';
import { speak, t, day } from './i18n.js';
import { $, esc, PATHS, stepButtons, choices, timeline, controls, start3D } from './controls.js';
import { SceneWorld, layout } from './scene-world.js';

const flying = (s, x, y) => `<circle class="dot" cx="${x}" cy="${y}" r="${s.m.kind === 'plan' ? 4.5 : 5.5}"/>`;

// entries: what the page shows, in order. scenes: a function for every entry id.
// filters: [value, name, test], the first one shows everything. newest: the entry that a #newest button opens.
// quiet: kinds that are neither a success nor a loss, shown without colour. marks: how those look on the timeline, as { kind: (x, y) => svg }.
// intro: the id of a scene that loops on the first screen. Without it the first screen shows the line.
// onClock({ scene, t, entry }): called whenever the clock of the scene that is showing moves.
export async function scenePage({ entries, scenes, intro, filters, newest, quiet = [], marks = {}, onClock }) {
  await speak();
  const S = { id: entries[0].id, over: true, show: filters[0][0], tour: false }; let plan, world, next, shownBeat;
  const list = () => entries.filter(filters.find(f => f[0] === S.show)[2]), idx = () => Math.max(0, plan.stops.findIndex(s => s.m.id === S.id)), sizes = id => world ? world.stage(id) : { l: 6, r: 6 };
  const address = to => { try { history.replaceState(null, '', to); } catch { /* some embedded views do not allow it */ } };

  function panel() {
    const m = entries.find(f => f.id === S.id), i = idx(), p = $('#panel'); p.className = quiet.includes(m.kind) ? m.kind + ' quiet' : m.kind; p.scrollTop = 0;
    p.innerHTML = `<div class="side"><p class="yr">${m.year || m.date.slice(0, 4)}</p><div class="nav">${stepButtons(i, plan.stops.length)}</div></div>
    <div class="head"><p>${m.when || day(m.date)}</p><h2>${esc(m.name)}</h2><p class="res">${esc(m.result)}</p>${m.first ? `<p class="first">${esc(m.first)}</p>` : ''}</div>
    <dl>${m.spec.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    <div class="txt"><p>${esc(m.what)}</p><p>${esc(m.why)}</p><p class="src">${t('sources')}: ${m.src.map(([n, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(n)}</a>`).join(', ')}</p></div>`;
  }
  const mini = () => timeline($('#mini'), { plan, on: S.over ? -1 : idx(), low: Math.min(...plan.stops.map(s => s.y)), planned: m => m.kind === 'plan', year: m => m.kind !== 'plan', kind: m => m.kind, dot: (s, x, y) => marks[s.m.kind]?.(x, y) || flying(s, x, y) });
  function clock() {
    const scene = world?.now, m = plan.stops[idx()]?.m; document.body.classList.toggle('noplay', !scene?.dur); if (!scene) return;
    $('#seek').max = scene.dur; $('#seek').value = world.t; const state = world.t >= scene.dur ? 'again' : world.playing ? 'pause' : 'play', label = t(state === 'again' ? 'replay' : state), play = $('#play'); if (play.getAttribute('aria-label') !== label || !play.title) { play.setAttribute('aria-label', label); play.title = label; play.querySelector('path').setAttribute('d', PATHS[state]); }
    const b = m.beats.findLast(b => world.t >= b[0]), key = b ? m.id + b[0] : ''; if (key !== shownBeat) { shownBeat = key; $('#beat').hidden = !b; if (b) { $('#beat b').textContent = b[1]; $('#beat span').textContent = b[2]; } }
    onClock?.({ scene, t: world.t, entry: m });
  }

  function draw() { const b = document.body.classList; b.toggle('over', S.over); b.toggle('tour', S.tour); $('#tour').textContent = t(S.tour ? 'tourStop' : 'tour'); $('#flt').innerHTML = choices('show', filters, S.show); panel(); mini(); world?.size(); clock(); }
  function go(id, o) { S.id = id; S.over = false; draw(); world?.go(idx(), o); address('#' + id); }
  const step = d => { if (S.over) return d > 0 && go(plan.stops[0].m.id); const s = plan.stops[idx() + d]; if (s) go(s.m.id); else if (d < 0) home(); };
  function home(jump) { S.over = true; S.tour = false; draw(); world?.overview(jump); address(location.pathname + location.search); }
  function rebuild() { const l = list(); if (!l.some(m => m.id === S.id)) { const at = Date.parse(entries.find(m => m.id === S.id).date); S.id = l.reduce((a, m) => Math.abs(Date.parse(m.date) - at) < Math.abs(Date.parse(a.date) - at) ? m : a).id; } plan = layout(l, sizes, quiet); world?.set(plan); draw(); S.over ? world?.overview(true) : world?.go(idx(), { jump: true }); }
  const tour = on => { clearTimeout(next); S.tour = on; if (on) go(S.over || idx() === plan.stops.length - 1 ? plan.stops[0].m.id : S.id); else draw(); };

  addEventListener('click', e => {
    const b = e.target.closest('button,g[data-go]'); if (!b) return; const d = b.dataset, id = b.id; if (id !== 'tour' && id !== 'play' && S.tour && (d.go || d.step || id === 'home')) { clearTimeout(next); S.tour = false; }
    if (d.go) go(d.go); else if (d.step) step(+d.step); else if (d.show) { S.show = d.show; rebuild(); } else if (id === 'start') go(plan.stops[0].m.id); else if (id === 'newest') { S.show = filters[0][0]; S.id = newest; S.over = false; rebuild(); go(S.id); } else if (id === 'home') home(); else if (id === 'tour' || id === 'tour-start') tour(!S.tour); else if (id === 'play') world.toggle(); else if (id === 'slow') { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); world.speed = on ? .5 : 1; }
    if (id && e.detail === 0) document.getElementById(id)?.focus();
  });
  $('#seek').addEventListener('input', e => world.seek(+e.target.value));

  world = await start3D(gl => new SceneWorld(gl, i => { const id = plan.stops[i].m.id; if (S.over || id !== S.id) go(id); }, scenes, intro));
  if (world) {
    world.onClock = clock;
    world.onEnd = () => { if (!S.tour) return; clearTimeout(next); next = setTimeout(() => { if (!S.tour) return; const s = plan.stops[idx() + 1]; if (s && s.m.kind !== 'plan') go(s.m.id); else { S.tour = false; if (s) go(s.m.id); else draw(); } }, 2600); };
  } else { document.body.classList.add('flat'); $('#nogl').hidden = false; }
  // an address that ends in #flight-5 opens that entry
  const asked = () => decodeURIComponent(location.hash.slice(1)); if (entries.some(m => m.id === asked())) { S.id = asked(); S.over = false; }
  rebuild(); controls({ world: () => world, step, home, go, space: e => { if (!S.over) { e.preventDefault(); world?.toggle(); } } });
  new ResizeObserver(() => { world?.size(); mini(); }).observe($('#view'));
  addEventListener('hashchange', () => { const id = asked(); if (id !== S.id && plan.stops.some(s => s.m.id === id)) go(id); });
  // for tests: frame() draws one exact moment of a scene
  window.scenePage = { ready: true, world, entries, frame(id, at) { S.id = id; S.over = false; draw(); world.still(idx(), at); }, get plan() { return plan; } };
}
