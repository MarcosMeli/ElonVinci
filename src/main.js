import './app.css';
import DATA from './milestones.json';
import PAIRS from './leonardo.json';
import { World, layout, time } from './world.js';
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const MON = 'January February March April May June July August September October November December'.split(' ');
const TODAY = '2026-12-23';
const day = d => { const [y, m, n] = d.split('-').map(Number); return (n ? n + ' ' : '') + (m ? MON[m - 1] + ' ' : '') + y; };
const when = m => m.dateText || (m.endDate ? `${day(m.date)} to ${day(m.endDate)}` : day(m.date));
const gap = (a, b) => { const days = Math.round((Date.parse(b.date) - Date.parse(a.date)) / 864e5); if (days < 90) return `${days} days`; const n = Math.round((time(b) - time(a)) * 12), y = n / 12 | 0, r = n % 12; return [y && `${y} year${y > 1 ? 's' : ''}`, r && `${r} month${r > 1 ? 's' : ''}`].filter(Boolean).join(' and '); };
const L = 'Leonardo da Vinci', E = 'Elon Musk';
// quotes sit where they mean something
const QUOTES = { 'idea-camera-only': ['Anyone relying on lidar is doomed.', E, 'Tesla Autonomy Day, 2019'], spacex: ['When something is important enough, you do it even if the odds are not in your favor.', E, '60 Minutes, 2012'], 'falcon1-failures': ['Obstacles cannot crush me. Every obstacle yields to stern resolve.', L, 'Notebooks 682'], 'brink-2008': ['A fourth failure would have been absolutely game over. Done.', E, '60 Minutes, 2014'], supercharger: ['Just as iron rusts unless it is used, so our intellect spoils unless it is kept in use.', L, 'Notebooks 1177'], landing: ['In her inventions nothing is wanting, and nothing is superfluous.', L, 'on nature, Notebooks 837'], amos6: ['If nothing else, we are committed to failing in a new way.', E, 'Wired Science, 2007'], 'production-hell': ['Closest we got was about a month.', E, 'on how near Tesla came to bankruptcy, 2020'], 'idea-flying-car': ['Simplicity is the ultimate sophistication.', 'Credited to Leonardo', 'no original source found'], cybertruck: ['The most common error of a smart engineer is to optimize something that should not exist.', E, 'Starbase tour, 2021'], optimus: ['Those who are in love with practice without knowledge are like the sailor who gets into a ship without rudder or compass.', L, 'Notebooks 19'], starship: ['The best part is no part. The best process is no process.', E, 'Starship update, 2019'], 'flying-car': ['The great bird will take its first flight, filling the universe with wonders.', L, 'Notebooks 1428, shortened'] };
const NOTE = 'https://www.gutenberg.org/cache/epub/5000/pg5000.html', LINK = { 'idea-camera-only': 'https://techcrunch.com/2019/04/22/anyone-relying-on-lidar-is-doomed-elon-musk-says/', 'brink-2008': 'https://www.space.com/25355-elon-musk-60-minutes-interview.html', 'production-hell': 'https://www.cnbc.com/amp/2020/11/03/musk-tesla-was-about-a-month-from-bankruptcy-during-model-3-ramp.html', cybertruck: 'https://everydayastronaut.com/starbase-tour-and-interview-with-elon-musk/', 'idea-flying-car': 'https://quoteinvestigator.com/2015/04/02/simple/' };
const LV = [['1', 'Everything'], ['2', 'Major'], ['3', 'Defining'], ['0', 'Ideas']], KD = [['all', 'All'], ['milestone', 'Milestones'], ['failure', 'Failures']];
const S = { lv: '1', kd: 'all', future: true, id: DATA[0].id, over: true, story: false, ride: false, duo: PAIRS[0].id }; let plan, world;
const pick = () => DATA.filter(m => m.kind === 'future' ? S.future && S.kd === 'all' : S.lv === '0' ? m.kind === 'idea' : (m.imp >= +S.lv || (S.lv === '1' && m.kind === 'idea')) && (S.kd === 'all' || m.kind === S.kd));
const idx = () => Math.max(0, plan.stops.findIndex(s => s.m.id === S.id));

// The kind filter still works, but its buttons are hidden for now
function filters() { $('#flt').innerHTML = [['lv', LV, 'Importance'], ['kd', KD, 'Kind']].map(([k, o, n]) => `<span role="group" aria-label="${n}"${k === 'kd' ? ' hidden' : ''}>${o.map(([v, t]) => `<button id="${k}-${v}" data-${k}="${v}" aria-pressed="${S[k] === v}">${t}</button>`).join('')}</span>`).join('') + `<span><button id="future" aria-pressed="${S.future}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${S.future ? 'M4 13L10 19L20 6' : 'M4 4H20V20H4Z'}"/></svg>Future</button></span>`; }
const look = m => m.kind === 'future' ? 'idea future' : m.kind; // plans share the outlined look of ideas
function panel() {
  const m = DATA.find(d => d.id === S.id), i = idx(), other = DATA.find(d => m.kind === 'idea' ? d.id === m.relatedTo : d.id === m.ideaId), p = $('#panel');
  p.className = look(m); const b = (h, t) => t ? `<div><h3>${h}</h3><p>${esc(t)}</p></div>` : '';
  const nav = `<div class="nav"><button id="prev" data-step="-1" ${i ? '' : 'disabled'} aria-label="Previous"><svg viewBox="0 0 24 24"><path d="M15 4L7 12L15 20"/></svg></button><button id="next" data-step="1" ${i < plan.stops.length - 1 ? '' : 'disabled'} aria-label="Next"><svg viewBox="0 0 24 24"><path d="M9 4L17 12L9 20"/></svg></button></div>`;
  p.innerHTML = `<div class="side"><div class="yr">${m.date.slice(0, 4)}</div>${nav}</div><div class="txt"><p class="d">${when(m)}${m.dateMeaning ? ', ' + esc(m.dateMeaning[0].toLowerCase() + m.dateMeaning.slice(1)) : m.kind === 'idea' ? ', only an idea' : m.kind === 'future' ? ', planned, not done' : ''}</p><h2>${esc(m.name)}</h2><p>${esc(m.summary)}</p><div class="act"><button class="full" id="full">Full story</button>${m.id === 'brink-2008' && world && !world.calm.matches ? '<button class="full line" id="again">Play 2008 again</button>' : ''}${other && world ? '<button class="full line" id="both">Zoom out to see both</button>' : ''}${other ? `<button class="lk" id="twin" data-go="${other.id}">${m.kind === 'idea' ? `Went live ${gap(m, other)} later` : `First an idea, ${gap(other, m)} earlier`}</button>` : ''}</div></div>
    <div class="more">${m.kind === 'failure' ? b('What came after', m.status) : m.kind === 'idea' ? b('What went live', m.status) : m.kind === 'future' ? b('How it could help', m.benefit) + b('Today', m.status) + b('What has to happen first', m.next) : b('How it helps', m.benefit) + b(m.statusLabel || 'Today', m.status) + b('What comes next', m.next)}</div>`;
  p.scrollTop = 0; const q = QUOTES[m.id]; if (q) p.querySelector('.txt').insertAdjacentHTML('beforeend', `<p class="mq">${q[0]}<span>${q[1]}, ${q[2]}</span></p>`); $('#quote').innerHTML = q && !S.over ? `<p>${q[0]}</p><footer>${q[1]}, ${q[2]}</footer>` : '';
}
// Landing page: Leonardo on the left, Musk on the right
function duo() {
  const p = PAIRS.find(d => d.id === S.duo), [ly, lh, lt, ls, lu] = p.leo, [ey, eh, et, es, eu] = p.elon, n = ey - ly;
  $('#duo').innerHTML = `<div class="tabs"><h2>Leonardo and Musk${n ? `, ${n} years apart` : ''}</h2><div role="group" aria-label="Compare them on">${PAIRS.map(d => `<button id="duo-${d.id}" data-duo="${d.id}" aria-pressed="${d === p}">${d.tab}</button>`).join('')}</div></div>
    <div class="half leo"><div class="yr">${ly}</div><div><p class="who">Leonardo da Vinci</p><h3>${lh}</h3><p>${lt}</p><p class="from"><a href="${lu}" target="_blank" rel="noopener">${ls}</a></p></div></div>
    <div class="half elon"><div class="yr${n ? '' : ' word'}">${ey}</div><div><p class="who">Elon Musk</p><h3>${eh}</h3><p>${et}</p><p class="from">${es ? `<a href="${eu}" target="_blank" rel="noopener">${es}</a>` : `<button data-go="${p.go}">See it on the line</button>`}</p></div></div>`;
}
// The wait between an idea and its launch, drawn over the 3D view when zoomed out
function wait() {
  const el = $('#wait'), pts = world.arcOnScreen(), on = pts && pts.every(Boolean); el.classList.toggle('on', !!on); if (!on) return;
  const { a, b } = world.pair, W = el.clientWidth, H = el.clientHeight, [A, , B] = [pts[0], 0, pts.at(-1)], top = pts[30], min = W < 620 ? 8 : 70, put = (q, x, y) => { const w = q.offsetWidth / 2; q.style.transform = `translate(${Math.max(8, Math.min(W - w * 2 - 8, x - w))}px,${Math.max(min, Math.min(H - q.offsetHeight - 8, y))}px)`; };
  el.querySelector('path').setAttribute('d', 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L'));
  const [t, i, l] = el.querySelectorAll('p'), key = a.m.id; if (el.dataset.k !== key) { el.dataset.k = key; t.innerHTML = `<b>${gap(a.m, b.m)}</b> from idea to launch`; i.innerHTML = `<b>${day(a.m.date)}</b> Idea`; l.innerHTML = `<b>${day(b.m.date)}</b> Live`; }
  put(t, top[0], top[1] - t.offsetHeight - 6); const low = W < 620 || B[0] - A[0] < 340; put(i, A[0], low ? A[1] + 44 : A[1] - i.offsetHeight - 6); put(l, B[0], low ? B[1] + 84 : B[1] - l.offsetHeight - 6);
}

// The full story: everything the research holds about one entry
function story() {
  const el = $('#story'); el.hidden = !S.story; document.body.classList.toggle('reading', S.story); if (!S.story) return;
  const m = DATA.find(d => d.id === S.id), i = idx(), root = m.keyDates ? m : DATA.find(d => d.id === m.relatedTo) || m, now = time({ date: TODAY });
  const dates = (root.keyDates || []).map(([date, text]) => ({ date, text })); let mine = dates.find(k => k.date === m.date);
  if (dates.length && !mine) dates.push(mine = { date: m.date, text: m.name, dateText: m.dateText });
  dates.sort((a, b) => time(a) - time(b));
  const kin = DATA.filter(d => d !== m && (d.relatedTo === root.id || d.id === root.id)), bad = kin.filter(d => d.kind === 'failure'), rest = kin.filter(d => d.kind !== 'failure');
  const sec = (h, t) => t ? `<section><h3>${h}</h3>${t}</section>` : '', para = t => t ? `<p>${esc(t)}</p>` : '', links = a => a.length && `<ul class="kin">${a.map(d => `<li><button data-go="${d.id}"><b>${d.date.slice(0, 4)}</b><span>${esc(d.name)}${d.kind === 'idea' ? ', the idea' : d.kind === 'future' ? ', planned' : ''}</span></button></li>`).join('')}</ul>`;
  const q = QUOTES[m.id], url = q && (LINK[m.id] || (q[1] === L && NOTE)), kinds = [['official', 'Official'], ['press', 'Press'], ['reference', 'Reference']];
  el.className = look(m); el.innerHTML = `<header><div class="bar"><button id="story-prev" data-step="-1" ${i ? '' : 'disabled'} aria-label="Previous"><svg viewBox="0 0 24 24"><path d="M15 4L7 12L15 20"/></svg></button><button id="story-next" data-step="1" ${i < plan.stops.length - 1 ? '' : 'disabled'} aria-label="Next"><svg viewBox="0 0 24 24"><path d="M9 4L17 12L9 20"/></svg></button><button id="story-close" aria-label="Close the full story"><svg viewBox="0 0 24 24"><path d="M5 5L19 19M19 5L5 19"/></svg></button></div>
    <p>${when(m)}${m.dateMeaning ? ', ' + esc(m.dateMeaning[0].toLowerCase() + m.dateMeaning.slice(1)) : ''}</p><h2 id="story-h">${esc(m.name)}</h2><p>${esc(m.area)}, ${m.kind === 'future' ? 'planned, not done' : ['only an idea', 'a smaller step', 'a major ', 'a defining '][m.imp]}${m.imp > 1 && m.kind !== 'future' ? m.kind : ''}</p></header>
    <div class="body"><p class="lead">${esc(m.summary)}</p>${para(m.what)}
    ${sec(m.kind === 'failure' ? 'What came after' : m.kind === 'idea' ? 'What went live' : m.statusLabel ? `Today: ${esc(m.statusLabel[0].toLowerCase() + m.statusLabel.slice(1))}` : 'Today', para(m.status))}${sec(m.kind === 'future' ? 'How it could help people' : 'How it helps people', para(m.benefit))}${sec(m.kind === 'future' ? 'What has to happen first' : 'What comes next', para(m.next))}
    ${sec(root === m ? 'Key dates' : `Where it sits in the ${esc(root.name)} story`, dates.length ? `<ol class="dates">${dates.map(k => `<li class="${k === mine ? 'me' : ''}${time(k) > now ? ' soon' : ''}"><b>${when(k)}</b><span>${esc(k.text)}</span></li>`).join('')}</ol>` : '')}
    ${sec(m.kind === 'failure' ? 'Other setbacks in this story' : 'What went wrong on the way', links(bad))}${sec('Part of the same story', links(rest))}${sec('Worth knowing', para(m.caveat))}
    ${q ? `<blockquote><p>${q[0]}</p><footer>${q[1]}, ${url ? `<a href="${url}" target="_blank" rel="noopener">${q[2]}</a>` : q[2]}</footer></blockquote>` : ''}
    ${sec('Sources', kinds.map(([k, n]) => { const s = m.src.filter(x => x[2] === k); return s.length ? `<p class="kind">${n}</p><ul class="srcs">${s.map(([t, u]) => `<li><a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a></li>`).join('')}</ul>` : ''; }).join(''))}</div>`;
  el.scrollTop = 0;
}
function inset() { if (!world) return; const v = $('#view').getBoundingClientRect(), s = $('#story').getBoundingClientRect(); if (!S.story) return world.setInset(0, 0); if (innerWidth > 1000) world.setInset((v.right - s.left) / 2 + v.width * .05, 0); else world.setInset(0, Math.max(0, v.bottom - s.top) / 2); }
let back = null;
function openStory() { if (S.ride) pause(true); world?.resetView(); back = document.activeElement?.id; S.story = true; draw(); world?.size(); inset(); $('#story').focus({ preventScroll: true }); }
function closeStory() { S.story = false; draw(); world?.size(); inset(); if (back) document.getElementById(back)?.focus(); }

// The ride: Musk on a small Starship, along the whole line
const closeSheet = () => { document.body.classList.remove('sheet'); $('#bar-sheet').setAttribute('aria-expanded', 'false'); };
function rideOn() {
  closeSheet();
  if (!world) return go(plan.stops[0].m.id); const from = S.over || idx() >= plan.stops.length - 1 ? null : S.id;
  S.story = false; S.lv = '1'; S.kd = 'all'; S.ride = true; S.over = false; plan = layout(pick()); world.set(plan); if (!from) S.id = plan.stops[0].m.id; draw(); caption('2002', 'Musk starts SpaceX', 'Hold on. The line climbs with what went live and drops with what failed.');
  world.size(); inset(); $('#ride-speed').setAttribute('aria-pressed', 'false'); pause(false); $('#ride-pause').focus();
  world.startRide(from ? idx() : 0, i => { const m = plan.stops[i].m; S.id = m.id; caption(m.date.slice(0, 4), m.name, m.kind === 'idea' ? 'Only an idea for now.' : m.kind === 'future' ? `Planned, not done. ${when(m)}.` : m.summary, m.kind); mini(); }, () => { const n = k => DATA.filter(d => d.kind === k).length; caption('Next', 'The ride ends here, for now', `${n('milestone')} milestones and ${n('failure')} failures since 2002${S.future ? `, and ${n('future')} plans still to prove` : ''}.`); $('#ride-pause').textContent = 'Ride again'; });
}
function caption(y, h, t, kind = '') { const r = $('#ride'); r.className = kind; r.querySelector('.yr').textContent = y; r.querySelector('h2').textContent = h; r.querySelector('p').textContent = t; }
function pause(on) { if (world?.ride) world.ride.paused = on; $('#ride-pause').textContent = on ? 'Resume' : 'Pause'; }
function rideOff() { S.ride = false; world?.stopRide(); go(S.id); }

function mini() {
  const box = $('#mini'), W = Math.max(box.clientWidth, plan.stops.length * 22), H = 104, P = 22, X = x => P + x / Math.max(1, plan.width) * (W - P * 2), Y = y => 78 - y / Math.max(1, plan.top) * 62, on = idx();
  const pts = [], k0 = plan.stops.findIndex(s => s.m.kind === 'future'), end = k0 < 0 ? plan.width : k0 ? plan.stops[k0 - 1].x : 0; for (let i = 0; i <= 500; i++) { const x = end * i / 500; pts.push(`${X(x).toFixed(1)} ${Y(plan.yAt(x)).toFixed(1)}`); }
  let last = -99; box.innerHTML = `<svg width="${W}" height="${H}" role="group" aria-label="Timeline">${plan.falls.map(f => `<path fill="#e4002b" d="M${X(f.a.x)} ${Y(f.a.y)}L${X(f.b.x)} ${Y(f.b.y)}L${f.pts.slice().reverse().map(p => X(p[0]) + ' ' + Y(p[1])).join('L')}Z"/>`).join('')}<path d="M0 80H${W}" stroke="#e4002b" stroke-width="2"/><path style="stroke:var(--fg)" fill="none" stroke-width="2.5" stroke-linejoin="round" d="M${pts.join('L')}"/>${k0 < 0 ? '' : `<path style="stroke:var(--fg)" fill="none" stroke-width="2.5" stroke-dasharray="5 4" d="M${X(end)} ${Y(plan.yAt(end))}H${X(plan.width)}"/>`}
    ${plan.stops.map((s, i) => { const y = s.m.date.slice(0, 4), x = X(s.x), lab = (!i || plan.stops[i - 1].m.date.slice(0, 4) !== y) && x - last > 38 ? (last = x, `<text x="${x}" y="98" text-anchor="middle">${y}</text>`) : '', f = s.m.kind === 'failure', p = s.m.kind === 'future', d = p || s.m.kind === 'idea';
      return `${lab}<g role="button" tabindex="0" data-go="${s.m.id}" aria-label="${esc(s.m.name)}, ${y}" ${!S.over && i === on ? 'aria-current="true"' : ''}><title>${esc(s.m.name)}, ${y}</title><rect x="${x - 11}" y="0" width="22" height="104" fill="transparent"/>${!S.over && i === on ? `<circle style="fill:var(--bg);stroke:var(--fg)" cx="${x}" cy="${Y(s.y)}" r="11" stroke-width="2.5"/>` : ''}<circle style="fill:${d ? 'var(--bg)' : f ? '#e4002b' : 'var(--fg)'};stroke:${d ? 'var(--fg)' : 'var(--bg)'}" cx="${x}" cy="${Y(s.y)}" r="${p ? 4.5 : d ? 3.5 : 3 + s.m.imp}" stroke-width="1.5" ${p ? 'stroke-dasharray="2.4 2"' : ''}/></g>`; }).join('')}</svg>`;
  box.scrollLeft = S.over ? 0 : X(plan.stops[on].x) - box.clientWidth / 2;
}
function draw() { document.body.classList.toggle('over', S.over); document.body.classList.toggle('riding', S.ride); if (!S.over) scrollTo(0, 0); $('#bar-prev').disabled = !idx(); $('#bar-next').disabled = idx() >= plan.stops.length - 1; filters(); panel(); mini(); story(); if (S.over) duo(); }
function go(id, jump) { if (S.ride && world?.ride) { S.id = id; world.skip(idx()); draw(); return; } S.id = id; S.over = false; draw(); world?.go(idx(), jump); inset(); flat(); }
const step = d => { if (S.over) return d > 0 && go(plan.stops[0].m.id); if (d < 0 && !idx()) return home(); const s = plan.stops[idx() + d]; if (s) go(s.m.id); };
function home(jump) { if (S.ride) { S.ride = false; world?.stopRide(); } S.story = false; S.over = true; draw(); world?.overview(jump); }
function rebuild() { const L = pick(); if (!L.some(m => m.id === S.id)) { const t = time(DATA.find(d => d.id === S.id)); S.id = L.reduce((a, m) => Math.abs(time(m) - t) < Math.abs(time(a) - t) ? m : a).id; } plan = layout(L); world?.set(plan); draw(); S.over ? world?.overview(true) : world?.go(idx(), true); }
const flat = () => { if (!world) $('#nogl').textContent = 'This browser cannot show the 3D line. The timeline and every text below still work.'; };

addEventListener('click', e => { const b = e.target.closest('button,g[data-go]'); if (!b) return; const d = b.dataset, id = b.id;
  if (d.duo) { S.duo = d.duo; duo(); return document.getElementById(id).focus(); } if (id === 'bar-sheet') { b.setAttribute('aria-expanded', document.body.classList.toggle('sheet')); return mini(); } if (id === 'screen') return toggleScreen(); if (id === 'future') { S.future = !S.future; rebuild(); return document.getElementById(id).focus(); } if (id === 'zoom-in') return world.zoomBy(.7); if (id === 'zoom-out') return world.zoomBy(1.45); if (id === 'zoom-reset') return world.resetView();
  if (id === 'again') return world.play2008(); if (id === 'both') { closeSheet(); const m = DATA.find(x => x.id === S.id), o = m.ideaId || m.relatedTo; if (!plan.stops.some(s => s.m.id === o) || !plan.stops.some(s => s.m.id === m.id)) { S.lv = '1'; S.kd = 'all'; rebuild(); } return world.showPair(); }
  if ('ride' in d) return rideOn(); if (id === 'ride-end') return rideOff(); if (id === 'full' || id === 'ride-story') return openStory(); if (id === 'story-close') return closeStory();
  if (id === 'ride-pause') { if (b.textContent === 'Ride again') { S.over = true; return rideOn(); } if (S.story) closeStory(); return pause(b.textContent === 'Pause'); }
  if (id === 'ride-speed') { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); if (world.ride) world.ride.speed = on ? 2 : 1; return; }
  if (d.go) { if (!plan.stops.some(s => s.m.id === d.go)) { S.lv = '1'; S.kd = 'all'; if (DATA.find(m => m.id === d.go).kind === 'future') S.future = true; S.id = d.go; S.over = false; rebuild(); } else go(d.go); }
  else if (d.step) step(+d.step); else if (d.lv) { S.lv = d.lv; if (d.lv === '0') S.kd = 'all'; rebuild(); } else if (d.kd) { S.kd = d.kd; if (S.lv === '0') S.lv = '1'; rebuild(); } else if (id === 'start') go(plan.stops[0].m.id); else if (id === 'home') home();
  if (id && (S.story || e.detail === 0)) document.getElementById(id)?.focus(); });
addEventListener('keydown', e => { const k = e.key; if (k.toLowerCase() === 'f' && !e.ctrlKey && !e.metaKey && !e.altKey) return void (document.fullscreenEnabled && toggleScreen()); if (world && !e.ctrlKey && !e.metaKey && '+=-_0'.includes(k) && k) return k === '0' ? world.resetView() : world.zoomBy('+='.includes(k) ? .7 : 1.45); if (k === 'Escape') { if (S.story) closeStory(); else if (S.ride) rideOff(); return; } if (k === ' ' && S.ride && !e.target.closest?.('button,g,a')) { e.preventDefault(); return $('#ride-pause').click(); } if (k === 'ArrowRight' || k === 'ArrowLeft') { e.preventDefault(); step(k === 'ArrowRight' ? 1 : -1); } else if (k === 'Home') home(); else if ((k === 'Enter' || k === ' ') && e.target.matches?.('g[data-go]')) { e.preventDefault(); const id = e.target.dataset.go; go(id); document.querySelector(`#mini [data-go="${id}"]`)?.focus(); } });

// Full screen, where the browser allows it (iPhones do not)
const screenBtn = $('#screen'); screenBtn.hidden = !document.fullscreenEnabled;
const screenIcon = () => { const on = !!document.fullscreenElement; screenBtn.querySelector('path').setAttribute('d', on ? 'M9 3V9H3M15 3V9H21M9 21V15H3M15 21V15H21' : 'M3 9V3H9M21 9V3H15M3 15V21H9M21 15V21H15'); screenBtn.setAttribute('aria-label', on ? 'Leave full screen' : 'Full screen'); screenBtn.title = `${on ? 'Leave full screen' : 'Full screen'} (F)`; };
const toggleScreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {});
document.addEventListener('fullscreenchange', screenIcon); screenIcon();

plan = layout(pick()); draw();
await Promise.race([document.fonts.load('800 60px Archivo', '2008'), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
try { world = new World($('#gl'), i => { const id = plan.stops[i].m.id; if (S.ride) { pause(true); S.id = id; world.skip(i); } else go(id); openStory(); });
  const light = matchMedia('(prefers-color-scheme: light)'); world.setTheme(light.matches); light.addEventListener('change', () => world.setTheme(light.matches));
  world.onDark = on => document.body.classList.toggle('dark', on);
  world.low.onBeat = b => { document.body.classList.toggle('scene', !!b); if (b) { $('#beat h3').textContent = b[1]; $('#beat p').textContent = b[2]; } };
  world.onView = on => document.body.classList.toggle('moved', on); world.onFrame = wait; } catch (e) { console.warn(e); $('#gl').remove(); document.querySelectorAll('[data-ride],#tools').forEach(b => b.remove()); flat(); }
rebuild(); const ro = new ResizeObserver(() => { world?.size(); inset(); mini(); }); ro.observe($('#view'));
window.rise = { ready: true, test(x) { const [k, v] = x.split(':'); if (k === 'over') home(true); else if (k === 'story') { go(v, true); openStory(); if (world) world.inset = [...world.insetGoal]; } else if (k === 'anim') { const [n, t] = v.split('@'); world.still = true; go(n, true); world.still = false; world.moving = []; world.probe(n, +t); } else if (k === 'low') { world.low.stop(); world.play2008(); world.low.t = +v; world.low.tick(.001); world.dark = world.low.dark; world.hold = true; } else if (k === 'both') { go(v, true); world.showPair(); world.view = { ...world.viewGoal }; world.mid = null; world.dirty = true; } else if (k === 'turn') world.turnBy(+v, 0); else if (k === 'duo') { home(true); S.duo = v; duo(); } else if (k === 'ride') { if (!S.ride) rideOn(); world.zoom = 0; const s = plan.stops.find(s => s.m.id === v); pause(true); S.id = v; world.skip(s.i); world.pos = world.goal = s.x + (+x.split(':')[2] || 0); world.y = null; world.dirty = true; } else if (k === 'go') go(v, true); else { S[k] = v; rebuild(); } } };
