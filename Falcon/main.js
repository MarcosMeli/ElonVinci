import { scenePage } from '../shared/scene-page.js';
import './page.css';
import { FLIGHTS, VERSIONS, SCORE } from './flights.js';
import { SCENES } from './scenes.js';
import { PLAN } from './merlin.js';

const $ = s => document.querySelector(s);

// the engines that are lit right now, as seen from below: one, nine in a square, nine in a ring, or three rings
const rocket = (plan, x = 0) => `<circle class="rim" cx="${x}" r="44"/>${PLAN[plan].map(([a, b]) => `<circle class="e" cx="${(x + a * 42).toFixed(1)}" cy="${(b * 42).toFixed(1)}" r="${plan === 'one' ? 20 : 9.5}"/>`).join('')}`;
const DRAW = { one: ['-46 -46 92 92', () => rocket('one')], grid: ['-46 -46 92 92', () => rocket('grid')], octa: ['-46 -46 92 92', () => rocket('octa')], heavy: ['-142 -46 284 92', () => [-96, 0, 96].map(x => rocket('octa', x)).join('')] };
let shown, drawn;
function engines({ scene, t }) {
  const e = scene.eng?.(t), on = e?.on.flat(), k = e ? e.plan + on.map(Number).join('') : ''; if (k === shown) return; shown = k; $('#eng').hidden = !e; if (!e) return;
  if (drawn !== e.plan) { drawn = e.plan; const [view, make] = DRAW[e.plan]; $('#eng').className = e.plan; $('#eng').innerHTML = `<figure><svg viewBox="${view}" aria-hidden="true">${make()}</svg><figcaption></figcaption></figure>`; }
  document.querySelectorAll('#eng .e').forEach((c, i) => c.classList.toggle('on', on[i])); $('#eng figcaption').textContent = on.length === 1 ? (on[0] ? 'Engine on' : 'Engine off') : `${on.filter(Boolean).length} of ${on.length} engines`;
}

$('#score').innerHTML = `<table><caption>Three rockets, up to 11 December 2026</caption><thead><tr><td></td><th scope="col">Launches</th><th scope="col">Full successes</th><th scope="col">Boosters landed</th></tr></thead><tbody>${SCORE.map(([n, ...v]) => `<tr><th scope="row">${n}</th>${v.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table><table class="ver"><caption>How the rocket grew</caption><tbody>${VERSIONS.map(([v, ...c]) => `<tr><th scope="row">${v}</th>${c.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="note">This page shows the flights that did something first, failed in a new way or set a record, not all of them. All rockets are drawn to one scale. Heights, distances and speeds are compressed, and each flight takes seconds instead of minutes. The engine diagram shows the normal plan where no exact number was reported.</p>`;

scenePage({
  entries: FLIGHTS, scenes: SCENES, newest: 'first-landing', onClock: engines,
  filters: [['all', 'Everything', () => true], ['flown', 'Flown', m => m.kind !== 'plan'], ['engines', 'Merlin', m => m.kind === 'engine'], ['heavy', 'Heavy', m => /Heavy/.test(m.spec[0][1])], ['losses', 'Losses', m => m.kind === 'loss' || m.kind === 'mixed']],
  quiet: ['engine'], marks: { engine: (x, y) => `<path class="dot" d="M${x - 3} ${y - 6}H${x + 3}L${x + 6} ${y + 6}H${x - 6}Z"/>` },
});
