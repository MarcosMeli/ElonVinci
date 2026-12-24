import { scenePage } from '../shared/scene-page.js';
import './page.css';
import { ENTRIES, BATTERIES, MOTORS } from './entries.js';
import { SCENES } from './scenes.js';

const table = (name, rows, cls = '') => `<table class="${cls}"><caption>${name}</caption><tbody>${rows.map(([a, ...v]) => `<tr><th scope="row">${a}</th>${v.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
document.querySelector('#score').innerHTML = `${table('Four generations of battery cell', BATTERIES)}${table('Four generations of motor', MOTORS, 'ver')}<p class="note">Cars are drawn to scale with each other in most scenes, and so are battery cells. Time, distances and crowds are compressed. Numbers marked “says Tesla” have not been measured by anyone else.</p>`;

const of = (...g) => m => g.includes(m.group);
scenePage({
  entries: ENTRIES, scenes: SCENES, newest: 'own-cybercab',
  filters: [['all', 'Everything', () => true], ['cars', 'Cars', of('car', 'ending', 'plan')], ['crises', 'Crises', of('crisis')], ['factories', 'Factories', of('factory')], ['batteries', 'Batteries', of('battery')], ['motors', 'Motors', of('motor')]],
  quiet: ['factory', 'battery', 'motor'],
  marks: { factory: (x, y) => `<path class="dot" d="M${x - 7} ${y + 6}V${y - 6}L${x - 2} ${y - 1}V${y - 6}L${x + 3} ${y - 1}V${y - 6}H${x + 7}V${y + 6}Z"/>`, battery: (x, y) => `<path class="dot" d="M${x - 4} ${y + 7}V${y - 5}H${x - 2}V${y - 8}H${x + 2}V${y - 5}H${x + 4}V${y + 7}Z"/>`, motor: (x, y) => `<path class="dot" fill-rule="evenodd" d="M${x - 7} ${y}a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M${x - 3} ${y}a3 3 0 1 0 6 0a3 3 0 1 0 -6 0"/>` },
});
