import { scenePage } from '../shared/scene-page.js';
import './page.css';
import { FLIGHTS, VERSIONS, SCORE } from './flights.js';
import { SCENES } from './scenes.js';
import { RINGS } from './raptor.js';

const $ = s => document.querySelector(s);

// the engines that are lit right now, as seen from below
const dots = (pts, r) => pts.map(([x, y]) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="${r}"/>`).join('');
const SHIP6 = [[0, .3], [2.094, .3], [4.189, .3], [1.047, .72], [3.142, .72], [5.236, .72]].map(([a, r]) => [Math.cos(a) * r * 40, Math.sin(a) * r * 40]);
$('#eng').innerHTML = `<figure id="eb"><svg viewBox="-46 -46 92 92" aria-hidden="true"><circle class="rim" r="44"/>${dots(RINGS.map(([x, y]) => [x * 41, y * 41]), 5)}</svg><figcaption></figcaption></figure><figure id="es"><svg viewBox="-46 -46 92 92" aria-hidden="true"><circle class="rim" r="44"/>${SHIP6.map(([x, y], i) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${i < 3 ? 6 : 11}"/>`).join('')}</svg><figcaption></figcaption></figure>`;
const EB = [...document.querySelectorAll('#eb svg circle:not(.rim)')], ES = [...document.querySelectorAll('#es svg circle:not(.rim)')]; let shown;
function engines({ scene, t }) {
  const e = scene.eng?.(t), nb = e?.b ? e.b.filter(Boolean).length : -1, ns = e?.s ?? -1, k = nb + '/' + ns; if (k === shown) return; shown = k; $('#eng').hidden = nb < 0 && ns < 0; $('#eb').hidden = nb < 0; $('#es').hidden = ns < 0;
  if (nb >= 0) { EB.forEach((c, i) => c.classList.toggle('on', !!e.b[i])); $('#eb figcaption').textContent = `Booster ${nb} of 33`; } if (ns >= 0) { ES.forEach((c, i) => c.classList.toggle('on', ns === 1 ? i === 0 : ns <= 3 ? i < ns : ns === 5 ? i !== 4 : i < ns)); $('#es figcaption').textContent = `Ship ${ns} of 6`; }
}

$('#score').innerHTML = `<table><caption>16 full flights, stage by stage</caption><thead><tr><td></td><th scope="col">Caught by the tower</th><th scope="col">Controlled splashdown</th><th scope="col">Lost</th></tr></thead><tbody>${SCORE.map(([n, ...v]) => `<tr><th scope="row">${n}</th>${v.map((x, i) => `<td class="${i === 2 ? 'bad' : ''}">${x}</td>`).join('')}</tr>`).join('')}</tbody></table><table class="ver"><caption>Three versions of the rocket</caption><tbody>${VERSIONS.map(([v, ...c]) => `<tr><th scope="row">${v}</th>${c.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="note">Heights, distances and speeds in the scenes are compressed, and each flight takes seconds instead of hours. The engine diagrams use reported numbers where there are any and the normal plan otherwise.</p>`;

scenePage({
  entries: FLIGHTS, scenes: SCENES, newest: 'flight-16-booster', onClock: engines,
  filters: [['all', 'Everything', () => true], ['flights', 'Flights', m => m.kind !== 'engine' && m.kind !== 'pad' && !m.ground], ['engines', 'Raptor', m => m.kind === 'engine'], ['pads', 'Pads', m => m.kind === 'pad'], ['losses', 'Losses', m => m.kind === 'loss' || m.kind === 'mixed']],
  quiet: ['engine', 'pad'], marks: { engine: (x, y) => `<path class="dot" d="M${x - 3} ${y - 6}H${x + 3}L${x + 6} ${y + 6}H${x - 6}Z"/>`, pad: (x, y) => `<path class="dot" d="M${x - 3.5} ${y + 7}V${y - 9}H${x + 1.5}V${y - 4}H${x + 8}V${y}H${x + 1.5}V${y + 7}Z"/>` },
});
