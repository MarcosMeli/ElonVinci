// How each object moves when you arrive at it. Every movement ends in the object's normal resting pose.
// Ideas stay still because they were only drawings. The one exception is the Cybertruck, whose window broke on stage in 2019.
const cl = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
const out = q => 1 - (1 - q) ** 3, inn = q => q ** 3, io = q => q * q * (3 - 2 * q);
const bounce = q => q < .7 ? (q / .7) ** 2 : 1 - .16 * Math.sin((q - .7) / .3 * Math.PI);
const wave = (t, a, b, n) => Math.sin(cl(t, a, b) * Math.PI * 2 * n) * (1 - cl(t, a, b)); // fades to rest

// $ gives a tagged part back in its resting pose, ready to be offset
const drive = (from, d = 2) => [d, ($, t) => { $('all').position.x += from * (1 - out(cl(t, 0, d))); }];
const pop = ($, n, q) => $(n).scale.multiplyScalar(Math.max(.001, q));
const flame = ($, on) => { $('flame').visible = on > .02; $('flame').scale.y *= Math.max(.01, on); };

export const MOTION = {
  'tesla-chip': [2.4, ($, t) => { [0, 1].forEach(i => { const q = bounce(cl(t, .2 + i * .7, .9 + i * .7)), o = $('die' + i); o.position.y += 2.6 * (1 - q); pop($, 'die' + i, t > .2 + i * .7 ? 1 : 0); }); }],
  fsd: [3.6, ($, t) => { $('turn').rotation.z += 1.9 * Math.sin(cl(t, .2, 3.6) * Math.PI * 2) * (1 - .35 * cl(t, .2, 3.6)); }],
  'camera-only': [3.4, ($, t) => { $('eye').rotation.y += .75 * Math.sin(cl(t, .2, 3.4) * Math.PI * 2); }],
  colossus: [3, ($, t) => { for (let i = 0; i < 12; i++) $('k' + i).scale.y *= Math.max(.01, out(cl(t, i * .17, i * .17 + .8))); }],
  'reality-view': [2.8, ($, t) => { $('mini').position.y -= .5 * (1 - out(cl(t, .1, 1.6))); pop($, 'mini', out(cl(t, .1, .8))); [0, 1, 2, 3].forEach(i => pop($, 'tree' + i, bounce(cl(t, .7 + i * .35, 1.4 + i * .35)))); }],
  spacex: [2.8, ($, t) => { $('ring').rotation.z += (1 - out(cl(t, 0, 2.8))) * 9; const q = out(cl(t, .5, 1.9)); $('rk').position.y += -1.2 * (1 - q); pop($, 'rk', q); }],
  tesla: drive(-3),
  falcon: [4.2, ($, t) => { const up = inn(cl(t, .7, 2.7)), next = out(cl(t, 3.1, 4.1)), o = $('rk'); if (t < 2.9) { o.position.y += up * 14; o.position.x += wave(t, 0, .9, 8) * .05; flame($, cl(t, .3, .7) * (.2 + .8 * up)); } else { flame($, 0); pop($, 'rk', next); } }],
  supercharger: [2, ($, t) => { const q = io(cl(t, .3, 1.9)), o = $('bar'); o.scale.y *= Math.max(.01, q); o.position.y -= 1.45 * (1 - q); }],
  openai: [2.6, ($, t) => { $('all').rotation.y -= 1.6 * (1 - out(cl(t, 0, 2.6))); for (let i = 0; i < 9; i++) pop($, 'n' + i, out(cl(t, i * .18, i * .18 + .5))); pop($, 'links', t > 1.5 ? 1 : 0); }],
  landing: [4, ($, t) => { const q = cl(t, 0, 3), o = $('rk'); o.position.y += 15 * (1 - q) ** 2.4; o.rotation.z += .1 * Math.sin(q * 9) * (1 - q); pop($, 'legs', .15 + .85 * out(cl(t, 1.9, 2.8))); flame($, t < 3.05 ? .12 + .88 * Math.min(1, 6 * (1 - q) ** 2.4) : 0); }],
  'crew-dragon': [3, ($, t) => { const q = cl(t, 0, 2.4); $('all').position.y += 9 * (1 - q) ** 2; $('all').rotation.z += .16 * Math.sin(q * 8) * (1 - q); }],
  starlink: [3, ($, t) => { $('sat').position.x -= 4 * (1 - out(cl(t, 0, 1.6))); ['w-1', 'w1'].forEach(n => { $(n).scale.x *= Math.max(.02, io(cl(t, 1, 2.4))); }); $('dish').rotation.z += .7 * (1 - io(cl(t, 1.2, 2.8))); }],
  boring: [4, ($, t) => { const q = io(cl(t, 0, 2.4)), cut = $('cut'); cut.rotation.z -= q * 12; cut.position.z -= 2.6 * (1 - q); $('tube').scale.y *= Math.max(.02, q); $('tube').position.z -= 1.3 * (1 - q); $('road').scale.z *= Math.max(.02, q); $('road').position.z -= 1.35 * (1 - q); $('car').position.z -= 2.4 * (1 - out(cl(t, 2.3, 3.8))); pop($, 'car', t > 2.3 ? 1 : 0); }],
  x: [1.8, ($, t) => { ['x1', 'x2'].forEach((n, i) => { $(n).scale.y *= Math.max(.01, io(cl(t, i * .7, i * .7 + .9))); }); }],
  xai: [2.2, ($, t) => { [0, 1, 2].forEach(i => { $('r' + i).scale.y *= Math.max(.01, out(cl(t, i * .5, i * .5 + 1))); }); }],
  grok: [3, ($, t) => { [0, 1, 2].forEach(i => { $('d' + i).position.y += .3 * Math.max(0, Math.sin(t * 6 - i * .8)) * (1 - cl(t, 2.2, 3)); }); }],
  cybertruck: drive(-3.4, 2.4),
  neuralink: [2.6, ($, t) => { const q = io(cl(t, .2, 1.4)); $('chip').position.z += 2.6 * (1 - q); $('chip').scale.multiplyScalar(1 + .35 * Math.abs(wave(t, 1.4, 2.6, 2))); }],
  'grok-bot': [2.6, ($, t) => { $('eyes').scale.y *= 1 - .92 * (Math.sin(cl(t, .5, .8) * Math.PI) + Math.sin(cl(t, 1.3, 1.6) * Math.PI)); $('all').rotation.z += .14 * wave(t, 0, 2.6, 2); $('tip').scale.multiplyScalar(1 + .6 * Math.abs(wave(t, 0, 2.6, 3))); }],
  cybercab: drive(-4, 2.6),
  starship: [5.2, ($, t) => { const lift = inn(cl(t, .5, 2.2)) * 7, down = 1 - io(cl(t, 2.4, 3.8)), late = 1 - io(cl(t, 3.6, 5)); $('boost').position.y += lift * down; $('ship').position.y += lift * late + 1.8 * cl(t, 2, 2.6) * late; $('boost').position.x += wave(t, 0, .6, 6) * .04; flame($, t < 2.2 ? cl(t, .2, .6) * (.2 + .8 * Math.min(1, lift)) : t < 3.8 ? .5 : 0); }],
  'flying-car': [3, ($, t) => { const q = cl(t, .8, 3), up = t < .8 ? 0 : 1 + Math.sin(Math.PI * Math.min(1, q * 1.4)) * 1.3 * (q < .72 ? 1 : 0); $('all').position.y -= 1.05 * (1 - Math.min(up, 1) * io(cl(t, .8, 1.2))); $('all').position.y += Math.max(0, up - 1) * 1.4; $('jets').scale.multiplyScalar(Math.max(.01, io(cl(t, .5, .9)))); }],
  optimus: [3.4, ($, t) => { const up = io(cl(t, .1, .7)) * (1 - io(cl(t, 2.7, 3.4))); $('arm').rotation.z += up * (2.6 + .35 * Math.sin(t * 9)); }],
  'double-catch': [4.4, ($, t) => { const q = cl(t, 0, 3), o = $('rk'); o.position.y += 11 * (1 - q) ** 2; o.rotation.z += .08 * Math.sin(q * 7) * (1 - q); const open = 1 - io(cl(t, 2.6, 3.6)); $('a0').rotation.y += .7 * open; $('a1').rotation.y -= .7 * open; flame($, t < 3.1 ? .7 : 0); }],
  'solar-roof': [2.8, ($, t) => { for (let i = 0; i < 12; i++) { const q = bounce(cl(t, i * .16, i * .16 + .6)); $('t' + i).position.y += 3.4 * (1 - q); pop($, 't' + i, t > i * .16 ? 1 : 0); } }],
  // planned: the movement shows what is meant to happen, and the object stays see-through
  'future-fsd': [3.2, ($, t) => { $('all').position.x -= 3.4 * (1 - out(cl(t, 0, 2.4))); $('turn').rotation.z += 1.5 * Math.sin(cl(t, .2, 3.2) * Math.PI * 2) * (1 - .4 * cl(t, .2, 3.2)); }],
  'future-terafab': [3, ($, t) => { [0, 1].forEach(i => { const q = Math.max(.01, io(cl(t, i * .4, 1 + i * .4))), o = $('stack' + i); o.scale.y *= q; o.position.y -= 1.65 * (1 - q); }); const q = out(cl(t, 1.4, 2.8)); $('chip').position.z += 1.6 * Math.sin(q * Math.PI); $('chip').position.y += .9 * Math.sin(q * Math.PI); pop($, 'chip', out(cl(t, 1.3, 1.8))); }],
  'future-starmind': [3.2, ($, t) => { $('all').position.x -= 3.5 * (1 - out(cl(t, 0, 1.7))); $('all').position.y += 1.2 * (1 - out(cl(t, 0, 1.7))); ['w-1', 'w1'].forEach(n => { $(n).scale.x *= Math.max(.02, io(cl(t, 1.2, 2.8))); }); }],
  'future-moon-landing': [3.8, ($, t) => { const q = cl(t, 0, 3), o = $('rk'); o.position.y += 9 * (1 - q) ** 2; o.rotation.z += .1 * Math.sin(q * 8) * (1 - q); flame($, t < 3.05 ? .25 + .75 * Math.min(1, 4 * (1 - q)) : 0); }],
  'future-optimus': [4, ($, t) => { [0, 1, 2].forEach(i => { const a = i * .5, up = io(cl(t, .1 + a, .6 + a)) * (1 - io(cl(t, 2.2 + a, 2.9 + a))); $('wave' + i).rotation.z += up * (2.6 + .3 * Math.sin(t * 9 + i)); }); }],
  'future-artemis': [3.4, ($, t) => { $('man').position.y += .9 * Math.abs(Math.sin(cl(t, 0, 2.2) * Math.PI * 2)) * (1 - .5 * cl(t, 0, 2.2)); const q = bounce(cl(t, 1.9, 2.9)); $('flag').position.y += 3 * (1 - q); pop($, 'flag', t > 1.9 ? 1 : 0); }],
  'future-mars': [4, ($, t) => { [0, 1].forEach(i => { $('s' + i).position.y += 8 * (1 - cl(t, i * .8, 2 + i * .8)) ** 2; }); pop($, 'd0', out(cl(t, 2.6, 3.8))); }],
  'future-moon-city': [3.6, ($, t) => { [0, 1, 2, 3].forEach(i => pop($, 'd' + i, out(cl(t, .1 + i * .5, 1.1 + i * .5)))); $('s0').position.y += 7 * (1 - cl(t, 1, 3.4)) ** 2; }],
  // what broke
  'idea-cybertruck': [2.6, ($, t) => { const hit = cl(t, .3, .9), o = $('ball'), off = cl(t, .9, 2); const a = 1 - off; o.position.x += 1.8 * (1 - hit) - .8 * a; o.position.y += .9 * (1 - hit) + 1.57 * (1 - bounce(off)); o.position.z += 6 * (1 - hit) - .3 * a; o.visible = t > .3; pop($, 'crack', t >= .9 ? .35 + .65 * out(cl(t, .9, 1.15)) : 0); $('all').rotation.z += .05 * wave(t, .9, 1.6, 2); }],
  'falcon1-failures': [2.4, ($, t) => { [0, 1, 2].forEach(i => { const q = bounce(cl(t, i * .45, i * .45 + 1)); $('k' + i).position.y += 8 * (1 - q); $('k' + i).rotation.z += 2.4 * (1 - q); }); pop($, 'chips', out(cl(t, .7, 1.4))); }],
  'brink-2008': [5, ($, t) => { const q = cl(t, 0, 5); $('pile').scale.multiplyScalar(.35 + .65 * q); $('pile').position.y -= .31 * (1 - q); $('left').visible = q < .98; $('left').scale.multiplyScalar(Math.max(.01, 1 - q)); }],
  crs7: [2.4, ($, t) => { const q = out(cl(t, .7, 2)), o = $('top'); o.position.x -= .75 * (1 - q); o.position.y -= .75 * (1 - q); o.rotation.z += .6 * (1 - q); pop($, 'chips', q); $('all').position.y += -2 * (1 - out(cl(t, 0, .7))); }],
  amos6: [2.2, ($, t) => { for (let i = 0; i < 8; i++) pop($, 'c' + i, bounce(cl(t, .2 + i * .1, .8 + i * .12))); pop($, 'chips', out(cl(t, .3, 1))); $('all').position.x += .08 * wave(t, .2, 1.4, 8); }],
  'production-hell': [3.4, ($, t) => { $('arm').rotation.y += .7 * wave(t, 0, 3.4, 3); }],
  'starship-first': [2.4, ($, t) => { const q = bounce(cl(t, 0, 1.2)); $('rk').position.y += 7 * (1 - q); $('rk').rotation.z += 1.6 * (1 - q); pop($, 'chips', out(cl(t, .8, 1.6))); }],
  'twitter-value': [1.8, ($, t) => { const q = bounce(cl(t, .5, 1.5)); $('fall').rotation.z += .42 * (1 - q); pop($, 'chips', out(cl(t, 1, 1.5))); }],
  'neuralink-threads': [2.6, ($, t) => { const q = 1 - io(cl(t, .6, 2.4)); $('threads').scale.y *= 1 + .3 * q; $('threads').position.y -= .9 * q; }],
  'grok-harm': [1.6, ($, t) => { $('all').rotation.z += .12 * wave(t, 0, 1.6, 5); }],
  'openai-verdict': [1.8, ($, t) => { const up = t < .8 ? Math.sin(cl(t, 0, .8) * Math.PI) : Math.sin(cl(t, .8, 1.5) * Math.PI) * .7; $('gavel').rotation.x -= .5 * up; $('gavel').position.y += .8 * up; }],
  'solar-roof-end': [2, ($, t) => { [0, 1, 2].forEach(i => { const q = bounce(cl(t, .2 + i * .4, 1 + i * .4)); $('f' + i).position.y += 2.4 * (1 - q); $('f' + i).position.z -= .9 * (1 - q); $('f' + i).rotation.x += .6 * (1 - q); }); }],
  'cybertruck-end': [2, ($, t) => { const q = bounce(cl(t, .5, 1.3)); $('truck').rotation.z += .13 * (1 - q); $('wheel').position.x -= .7 * (1 - out(cl(t, .5, 1.8))); $('wheel').rotation.x += Math.PI / 2 * (1 - q); $('wheel').position.y += .2 * (1 - q); pop($, 'chips', out(cl(t, .9, 1.4))); }]
};

MOTION['future-roadster'] = MOTION['flying-car'];

// Poses one object at time t. Without a movement it does nothing.
export function pose(obj, id, t) {
  const m = MOTION[id]; if (!m) return; const parts = obj.userData.parts ||= {};
  const $ = n => { const p = parts[n] ||= (() => { const o = obj.getObjectByName(n); if (!o) throw new Error(`${id} has no part ${n}`); return { o, p: o.position.clone(), r: o.rotation.clone(), s: o.scale.clone(), v: o.visible, at: -1 }; })(); if (p.at !== stamp) { p.at = stamp; p.o.position.copy(p.p); p.o.rotation.copy(p.r); p.o.scale.copy(p.s); p.o.visible = p.v; } return p.o; };
  stamp++; m[1]($, Math.min(t, m[0])); if (t >= m[0]) { stamp++; Object.keys(parts).forEach($); }
}
let stamp = 0;
