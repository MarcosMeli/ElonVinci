import { scenePage } from '../shared/scene-page.js';
import './page.css';
import { ENTRIES, VERSIONS, PROMISES } from './entries.js';
import { SCENES } from './scenes.js';

const $ = s => document.querySelector(s);

// how many threads are in place and still read something, one mark for each
let size, shown;
function count({ scene, t }) {
  const c = scene.thr?.(t), k = c ? `${c.on}/${c.of}/${c.note}` : ''; if (k === shown) return; shown = k; $('#thr').hidden = !c; if (!c) return;
  if (size !== c.of) { size = c.of; $('#thr').innerHTML = `<svg viewBox="0 0 ${size > 64 ? 162 : 82} 46" aria-hidden="true">${Array.from({ length: size }, (_, i) => { const row = size / 4; return `<rect x="${1 + (i % row) * 5}" y="${1 + Math.floor(i / row) * 11.5}" width="3" height="9"/>`; }).join('')}</svg><p></p><small></small>`; }
  [...$('#thr svg').children].forEach((r, i) => r.classList.toggle('on', (i * 37 + 5) % size < c.on)); $('#thr p').textContent = `${c.on} of ${c.of} threads`; $('#thr small').textContent = c.note;
}

$('#score').innerHTML = `<table class="ver"><caption>Four versions of the implant</caption><thead><tr><td></td><th scope="col">Seen in</th><th scope="col">Electrodes</th><th scope="col">Threads</th><th scope="col">Shape</th></tr></thead><tbody>${VERSIONS.map(([v, ...c]) => `<tr><th scope="row">${v}</th>${c.map(x => `<td>${x || '<span aria-label="not stated">–</span>'}</td>`).join('')}</tr>`).join('')}</tbody></table><table class="due"><caption>Promised, and what happened</caption><tbody>${PROMISES.map(([when, what, real, late]) => `<tr><th scope="row">${when}</th><td>${what}</td><td class="${late ? 'bad' : ''}">${real}</td></tr>`).join('')}</tbody></table><p class="note">Scenes are not to scale: threads are drawn thicker and deeper than they are, and hours take seconds. Most results come from Neuralink itself. People are plain figures, not likenesses, and only those who have gone public are named.</p>`;

const ring = (x, y) => `<circle class="dot" cx="${x}" cy="${y}" r="6.5"/><circle class="pin" cx="${x}" cy="${y}" r="2.2"/>`;
scenePage({
  entries: ENTRIES, scenes: SCENES, newest: 'pivotal', onClock: count, quiet: ['hard'], marks: { hard: ring },
  filters: [['all', 'Everything', () => true], ['people', 'People', m => m.date >= '2024' && m.kind !== 'plan' && m.kind !== 'hard'], ['hard', 'Hardware', m => m.kind === 'hard' || ['gertrude', 'first-person'].includes(m.id)], ['losses', 'Setbacks', m => m.kind === 'loss']],
});
