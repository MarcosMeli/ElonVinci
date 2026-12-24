// The page around the table: tabs, labels, the comparison below, and opening a page.
import '../shared/base.css';
import './page.css';
import { $, controls, start3D } from '../shared/controls.js';
import { PAGES } from './pages.js';
import { Table } from './table.js';
const by = id => PAGES.find(p => p.id === id), fromHash = () => by(decodeURIComponent(location.hash.slice(1)))?.id || null;
let sel = fromHash(), inside = false, table = null;

$('#tabs').innerHTML = PAGES.map(p => `<button id="tab-${p.id}" data-id="${p.id}">${p.name}</button>`).join('');
$('#tags').innerHTML = PAGES.map(p => `<button id="tag-${p.id}" data-id="${p.id}" tabindex="-1"${p.href ? '' : ' class="soon"'}>${p.name}</button>`).join('');

function show() {
  const p = by(sel); document.body.classList.toggle('picked', !!p); document.body.classList.toggle('inside', inside); $('#duo').hidden = !p;
  document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.id === sel)); document.querySelectorAll('#tags button').forEach(b => b.classList.toggle('on', b.dataset.id === sel));
  if (p && !inside) {
    const [y, h, t, s, u] = p.leo; $('#duo').innerHTML = `<div><b>${y}</b><div><p>Leonardo da Vinci, about ${y}</p><h2>${h}</h2><p>${t} <a href="${u}">${s}</a></p></div></div><div class="musk"><div><p>${p.name}${p.href ? '' : ', page still to come'}</p><h2>${p.musk[0]}</h2><p>${p.musk[1]}</p><p class="cta">${p.href ? `<a class="go" id="open" href="${p.href}">Open ${p.name}</a>` : ''}<button id="back">Back to the table</button></p></div></div>`;
    $('#tab-' + sel).scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  table?.go(sel, inside);
}
function pick(id) { if (id && id === sel) return open(); sel = id; inside = false; history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); show(); }
// The sheet spreads over the screen first, and then the page loads
function open() { const p = by(sel); if (!p.href || inside) return; if (!table) return location.assign(p.href); inside = true; table.onOpen = () => { table.onOpen = null; location.assign(p.href); }; show(); }

document.addEventListener('click', e => {
  const link = e.target.closest('#open'); if (link) { if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; e.preventDefault(); return open(); }
  const b = e.target.closest('button'); if (!b) return; if (b.id === 'back') { const last = sel; pick(null); $('#tab-' + last).focus(); } else if (b.dataset.id && !(b.closest('#tabs') && b.dataset.id === sel)) pick(b.dataset.id);
});
const step = d => { const i = PAGES.findIndex(p => p.id === sel), n = PAGES.length; if (!inside) pick(PAGES[i < 0 ? (d > 0 ? 0 : n - 1) : (i + d + n) % n].id); }, home = () => { if (!inside) pick(null); };
controls({ world: () => table, step, home, go: pick, escape: home });
addEventListener('hashchange', () => { sel = fromHash(); inside = false; show(); });
// The browser's back button can bring this page back exactly as it was left, with a sheet covering it
addEventListener('pageshow', e => { if (e.persisted) { inside = false; show(); } });

show();
(async () => {
  await Promise.race([document.fonts.load('60px "La Belle Aurore"'), new Promise(r => setTimeout(r, 2500))]).catch(() => {}); // the sheets are drawn once, so wait for the handwriting
  table = await start3D(canvas => new Table(canvas, PAGES, pick)); if (table) show(); else { $('#nogl').hidden = false; $('#tags').hidden = true; }
})();
