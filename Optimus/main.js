import { scenePage } from '../shared/scene-page.js';
import './page.css';
import { ENTRIES, VERSIONS, PROMISES } from './entries.js';
import { SCENES } from './scenes.js';

const $ = s => document.querySelector(s);

// who was in control of the robot in the scene that is showing
const ROBOT = '<path d="M12 8h20v15H12zM17 14v3M27 14v3M22 8V3M8 40V29h28v11"/>', PERSON = '<path d="M13 13a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9 9h26v8H9zM6 40c0-9 7-13 16-13s16 4 16 13"/>', OPEN = '<path d="M14 14c0-11 17-11 17 0c0 7-9 7-9 14M22 35v4"/>', WHO = { alone: ['Acting alone', ROBOT], person: ['Steered by a person', PERSON], open: ['Alone or steered?', OPEN] };
let shown;
function who({ entry: m }) { if (m === shown) return; shown = m; const w = WHO[m?.who], box = $('#who'); box.hidden = !w; if (!w) return; box.className = m.who; $('#who svg').innerHTML = w[1]; $('#who b').textContent = w[0]; $('#who span').textContent = m.by; }

$('#facts').innerHTML = `<table class="ver"><caption>Six versions</caption><tbody>${VERSIONS.map(([v, ...c]) => `<tr><th scope="row">${v}</th>${c.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table><table class="due"><caption>What Musk and Tesla promised</caption><tbody>${PROMISES.map(([v, w, r]) => `<tr><th scope="row">${v}</th><td>${w}</td><td class="bad">${r}</td></tr>`).join('')}</tbody></table>`;

scenePage({
  entries: ENTRIES, scenes: SCENES, intro: 'intro', newest: 'line-ready', onClock: who,
  filters: [['all', 'Everything', () => true], ['alone', 'Alone', m => m.who === 'alone'], ['steered', 'Steered', m => m.who === 'person' || m.who === 'open'], ['setbacks', 'Setbacks', m => m.kind === 'loss' || m.kind === 'mixed'], ['factory', 'Factory', m => ['no-hands', 'ten-thousand', 'line', 'production', 'line-ready', 'at-scale'].includes(m.id)]],
  quiet: ['factory'], marks: { factory: (x, y) => `<path class="dot" d="M${x - 7} ${y + 6}V${y - 5}L${x - 2} ${y - 1}V${y - 5}L${x + 3} ${y - 1}V${y - 5}H${x + 7}V${y + 6}Z"/>` },
});
