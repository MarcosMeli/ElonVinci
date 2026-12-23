import './app.css';
import DATA from './milestones.json';
import { World, layout, time } from './world.js';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const MON = 'January February March April May June July August September October November December'.split(' ');
const day = d => { const [y, m, n] = d.split('-').map(Number); return (n ? n + ' ' : '') + (m ? MON[m - 1] + ' ' : '') + y; };
const when = m => m.endDate ? `${day(m.date)} to ${day(m.endDate)}` : day(m.date);
const gap = (a, b) => { const n = Math.round((time(b) - time(a)) * 12), y = n / 12 | 0, r = n % 12; return [y && `${y} year${y > 1 ? 's' : ''}`, r && `${r} month${r > 1 ? 's' : ''}`].filter(Boolean).join(' and '); };
const L = 'Leonardo da Vinci', E = 'Elon Musk';
// quotes sit where they mean something
const QUOTES = { spacex: ['When something is important enough, you do it even if the odds are not in your favor.', E, '60 Minutes, 2012'], 'falcon1-failures': ['Obstacles cannot crush me. Every obstacle yields to stern resolve.', L, 'Notebooks 682'], 'brink-2008': ['A fourth failure would have been absolutely game over. Done.', E, '60 Minutes, 2014'], supercharger: ['Just as iron rusts unless it is used, so our intellect spoils unless it is kept in use.', L, 'Notebooks 1177'], landing: ['In her inventions nothing is wanting, and nothing is superfluous.', L, 'on nature, Notebooks 837'], amos6: ['If nothing else, we are committed to failing in a new way.', E, 'Wired Science, 2007'], 'production-hell': ['Closest we got was about a month.', E, 'on how near Tesla came to bankruptcy, 2020'], 'idea-flying-car': ['Simplicity is the ultimate sophistication.', 'Credited to Leonardo', 'no original source found'], cybertruck: ['The most common error of a smart engineer is to optimize something that should not exist.', E, 'Starbase tour, 2021'], optimus: ['Those who are in love with practice without knowledge are like the sailor who gets into a ship without rudder or compass.', L, 'Notebooks 19'], starship: ['The best part is no part. The best process is no process.', E, 'Starship update, 2019'], 'flying-car': ['The great bird will take its first flight, filling the universe with wonders.', L, 'Notebooks 1428, shortened'] };
const LV = [['1', 'Everything'], ['2', 'Major'], ['3', 'Defining'], ['0', 'Ideas']], KD = [['all', 'All'], ['milestone', 'Milestones'], ['failure', 'Failures']];
const S = { lv: '1', kd: 'all', id: DATA[0].id, over: true }; let plan, world;
const pick = () => DATA.filter(m => S.lv === '0' ? m.kind === 'idea' : (m.imp >= +S.lv || (S.lv === '1' && m.kind === 'idea')) && (S.kd === 'all' || m.kind === S.kd));
const idx = () => Math.max(0, plan.stops.findIndex(s => s.m.id === S.id));

function filters() { $('#flt').innerHTML = [['lv', LV, 'Importance'], ['kd', KD, 'Kind']].map(([k, o, n]) => `<span role="group" aria-label="${n}">${o.map(([v, t]) => `<button id="${k}-${v}" data-${k}="${v}" aria-pressed="${S[k] === v}">${t}</button>`).join('')}</span>`).join(''); }
function panel() {
  const m = DATA.find(d => d.id === S.id), i = idx(), other = DATA.find(d => m.kind === 'idea' ? d.id === m.relatedTo : d.id === m.ideaId), p = $('#panel');
  p.className = m.kind; const b = (h, t) => t ? `<div><h3>${h}</h3><p>${esc(t)}</p></div>` : '';
  const nav = `<div class="nav"><button id="prev" data-step="-1" ${i ? '' : 'disabled'} aria-label="Previous"><svg viewBox="0 0 24 24"><path d="M15 4L7 12L15 20"/></svg></button><button id="next" data-step="1" ${i < plan.stops.length - 1 ? '' : 'disabled'} aria-label="Next"><svg viewBox="0 0 24 24"><path d="M9 4L17 12L9 20"/></svg></button></div>`;
  p.innerHTML = `<div class="side"><div class="yr">${m.date.slice(0, 4)}</div>${nav}</div><div class="txt"><p class="d">${when(m)}${m.dateMeaning ? ', ' + esc(m.dateMeaning[0].toLowerCase() + m.dateMeaning.slice(1)) : m.kind === 'idea' ? ', only an idea' : ''}</p><h2>${esc(m.name)}</h2><p>${esc(m.summary)} ${esc(m.what)}</p>${other ? `<button class="lk" id="twin" data-go="${other.id}">${m.kind === 'idea' ? `Went live ${gap(m, other)} later` : `First an idea, ${gap(other, m)} earlier`}</button>` : ''}</div>
    <div class="more">${m.kind === 'failure' ? b('What came after', m.status) : m.kind === 'idea' ? b('What went live', m.status) : b('How it helps', m.benefit) + b(m.statusLabel || 'Today', m.status) + b('What comes next', m.next)}${m.caveat ? `<p class="src"><b>Worth knowing:</b> ${esc(m.caveat)}</p>` : ''}<p class="src">Sources: ${m.src.map(([t, u]) => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(', ')}</p></div>`;
  p.scrollTop = 0; const q = QUOTES[m.id]; if (q) p.querySelector('.txt').insertAdjacentHTML('beforeend', `<p class="mq">${q[0]}<span>${q[1]}, ${q[2]}</span></p>`); $('#quote').innerHTML = q && !S.over ? `<p>${q[0]}</p><footer>${q[1]}, ${q[2]}</footer>` : '';
}
function mini() {
  const box = $('#mini'), W = Math.max(box.clientWidth, plan.stops.length * 26), H = 104, P = 22, X = x => P + x / Math.max(1, plan.width) * (W - P * 2), Y = y => 78 - y / Math.max(1, plan.top) * 62, on = idx();
  const pts = []; for (let i = 0; i <= 500; i++) { const x = plan.width * i / 500; pts.push(`${X(x).toFixed(1)} ${Y(plan.yAt(x)).toFixed(1)}`); }
  let last = -99; box.innerHTML = `<svg width="${W}" height="${H}" role="group" aria-label="Timeline">${plan.falls.map(f => `<path fill="#e4002b" d="M${X(f.a.x)} ${Y(f.a.y)}L${X(f.b.x)} ${Y(f.b.y)}L${f.pts.slice().reverse().map(p => X(p[0]) + ' ' + Y(p[1])).join('L')}Z"/>`).join('')}<path d="M0 80H${W}" stroke="#e4002b" stroke-width="2"/><path fill="none" stroke="#000" stroke-width="2.5" stroke-linejoin="round" d="M${pts.join('L')}"/>
    ${plan.stops.map((s, i) => { const y = s.m.date.slice(0, 4), x = X(s.x), lab = (!i || plan.stops[i - 1].m.date.slice(0, 4) !== y) && x - last > 38 ? (last = x, `<text x="${x}" y="98" text-anchor="middle">${y}</text>`) : '', f = s.m.kind === 'failure', d = s.m.kind === 'idea';
      return `${lab}<g role="button" tabindex="0" data-go="${s.m.id}" aria-label="${esc(s.m.name)}, ${y}" ${!S.over && i === on ? 'aria-current="true"' : ''}><title>${esc(s.m.name)}, ${y}</title><rect x="${x - 13}" y="0" width="26" height="104" fill="transparent"/>${!S.over && i === on ? `<circle cx="${x}" cy="${Y(s.y)}" r="11" fill="#fff" stroke="#000" stroke-width="2.5"/>` : ''}<circle cx="${x}" cy="${Y(s.y)}" r="${d ? 3.5 : 3 + s.m.imp}" fill="${d ? '#fff' : f ? '#e4002b' : '#000'}" stroke="${d ? '#000' : '#fff'}" stroke-width="1.5"/></g>`; }).join('')}</svg>`;
  box.scrollLeft = S.over ? 0 : X(plan.stops[on].x) - box.clientWidth / 2;
}
function draw() { document.body.classList.toggle('over', S.over); filters(); panel(); mini(); }
function go(id, jump) { S.id = id; S.over = false; draw(); world?.go(idx(), jump); flat(); }
const step = d => { if (S.over) return d > 0 && go(plan.stops[0].m.id); if (d < 0 && !idx()) return home(); const s = plan.stops[idx() + d]; if (s) go(s.m.id); };
function home(jump) { S.over = true; draw(); world?.overview(jump); }
function rebuild() { const L = pick(); if (!L.some(m => m.id === S.id)) { const t = time(DATA.find(d => d.id === S.id)); S.id = L.reduce((a, m) => Math.abs(time(m) - t) < Math.abs(time(a) - t) ? m : a).id; } plan = layout(L); world?.set(plan); draw(); S.over ? world?.overview(true) : world?.go(idx(), true); }
const flat = () => { if (!world) $('#nogl').textContent = 'This browser cannot show the 3D line. The timeline and every text below still work.'; };

addEventListener('click', e => { const b = e.target.closest('button,g[data-go]'); if (!b) return; const d = b.dataset, id = b.id;
  if (d.go) { if (!plan.stops.some(s => s.m.id === d.go)) { S.lv = '1'; S.kd = 'all'; S.id = d.go; S.over = false; rebuild(); } else go(d.go); }
  else if (d.step) step(+d.step); else if (d.lv) { S.lv = d.lv; if (d.lv === '0') S.kd = 'all'; rebuild(); } else if (d.kd) { S.kd = d.kd; if (S.lv === '0') S.lv = '1'; rebuild(); } else if (id === 'start') go(plan.stops[0].m.id); else if (id === 'home') home();
  if (id && e.detail === 0) document.getElementById(id)?.focus(); });
addEventListener('keydown', e => { const k = e.key; if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); step(k === 'ArrowRight' ? 1 : -1); } else if (k === 'Home') home(); else if ((k === 'Enter' || k === ' ') && e.target.matches?.('g[data-go]')) { e.preventDefault(); const id = e.target.dataset.go; go(id); document.querySelector(`#mini [data-go="${id}"]`)?.focus(); } });
let wheel = 0, wt = 0; $('#view').addEventListener('wheel', e => { e.preventDefault(); const n = performance.now(); if (n - wt > 260) wheel = 0; if (n < wt) return; wheel += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY; wt = n; if (Math.abs(wheel) > 50) { step(Math.sign(wheel)); wheel = 0; wt = n + 420; } }, { passive: false });

plan = layout(pick()); draw();
await Promise.race([document.fonts.load('800 60px Archivo', '2008'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
try { world = new World($('#gl'), i => go(plan.stops[i].m.id)); } catch (e) { console.warn(e); $('#gl').remove(); flat(); }
rebuild(); const ro = new ResizeObserver(() => { world?.size(); mini(); }); ro.observe($('#view'));
window.rise = { ready: true, test(x) { const [k, v] = x.split(':'); if (k === 'over') home(true); else if (k === 'go') go(v, true); else { S[k] = v; rebuild(); } } };
