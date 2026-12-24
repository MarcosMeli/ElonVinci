// The devices: every implant version, the needle, each robot, the robotic arm, and the screens.
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { box, cyl, ball, ring, lathe, mesh, rot, at, grp, rod, tube, bake, words, random, clamp, lerp, ease } from '../shared/kit.js';
import { mats, shadowed, SIGNAL, GOLD } from './body.js';

const std = (color, roughness, metalness = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...o });
Object.assign(mats, {
  case: std(0xdfe1e0, .38), film: std(0xb8833a, .4, .35, { side: T.DoubleSide }), gold: std(0xd9a441, .3, 1), board: std(0x1d3a30, .6), chip: std(0x18191c, .35, .3), ferrite: std(0x3b3a3d, .8), white: std(0xf0f1f1, .35), mint: std(0xa9dccb, .5, 0, { side: T.DoubleSide }), tungsten: std(0x8f949b, .25, 1), lens: std(0x10131c, .08, .6), rubber: std(0x26272a, .8), blue: std(0x4a7fb5, .5),
});
export const rbox = (w, h, d, r, m, x = 0, y = 0, z = 0) => mesh(new RoundedBoxGeometry(w, h, d, 4, r), m, x, y, z);
const around = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * Math.PI * 2, i));

// ---------------------------------------------------------------- implants. A radius of 1 is 11.5 mm.
// The coin: Link 0.9 of 2020 and the N1. open(q) pulls its parts apart. more: the 3,000-channel version, with more chips and more outlets.
export function coin({ v = 'n1', more = false } = {}) {
  const g = new T.Group(), shell = v === '0.9' ? mats.bright : mats.case, H = v === '0.9' ? .7 : .78, asics = more ? 9 : 4;
  const lid = bake(grp(lathe([[0, .14], [.86, .14], [.95, .11], [.99, .04], [1, -.06], [.96, -.06], [.94, .02], [0, .06]].reverse(), shell, 0, Math.PI * 2, 64), ring(.62, .006, mats.mid, .143, 64)));
  const coil = bake(grp(cyl(.84, .035, mats.ferrite, 0, .035, 0, .84, 48), Array.from({ length: 9 }, (_, i) => ring(.42 + i * .046, .019, mats.copper, -.002, 56))));
  const battery = bake(grp(lathe([[0, -.1], [.56, -.1], [.6, -.07], [.6, .07], [.56, .1], [0, .1]], mats.steel, 0, Math.PI * 2, 48), ring(.5, .008, mats.dark, .1), box(.2, .012, .3, mats.gold, .66, .06, 0)));
  const chips = asics === 4 ? [[-.3, -.3], [.3, -.3], [-.3, .3], [.3, .3]] : Array.from({ length: 9 }, (_, i) => [(i % 3 - 1) * .4, ((i / 3 | 0) - 1) * .4]), k = asics === 4 ? .34 : .28;
  const board = bake(grp(cyl(.9, .04, mats.board, 0, 0, 0, .9, 48), chips.map(([x, z]) => [box(k, .05, k * .8, mats.chip, x, .045, z), box(k * .5, .012, k * .4, mats.steel, x, .072, z)]), around(28, (a, i) => box(.05, .035, .03, i % 3 ? mats.gold : mats.pale, Math.cos(a) * .78, .035, Math.sin(a) * .78))));
  const pan = bake(grp(lathe([[0, -.1], [.8, -.1], [.95, -.05], [1, .04], [1, .45], [.95, .45], [.95, .06], [0, -.04]], shell, 0, Math.PI * 2, 64), ring(1.0, .012, v === '0.9' ? mats.dull : mats.steel, .44, 64)));
  const foot = bake(grp(cyl(.46, .05, mats.gold, 0, -.02, 0, .5, 40), around(more ? 32 : 16, a => box(.05, .06, .05, mats.film, Math.cos(a) * .4, -.05, Math.sin(a) * .4)), cyl(.3, .03, mats.film, 0, -.05)));
  const parts = { lid, coil, battery, board, pan, foot }, shut = { lid: H - .14, coil: H - .16, battery: H - .33, board: .16, pan: .1, foot: 0 }, wide = { lid: 2.5, coil: 1.95, battery: 1.45, board: .92, pan: .35, foot: 0 };
  Object.values(parts).forEach(o => g.add(o)); g.userData = { parts, h: H, open: q => { for (const n in parts) parts[n].position.y = lerp(shut[n], wide[n], q); } }; g.userData.open(0); return shadowed(g);
}
// 2019, for rats: an open board of 23 by 18.5 by 2 mm with twelve chips of 256 channels, and a USB-C port
export function board2019() {
  const g = grp(box(2, .07, 1.61, mats.board, 0, .05, 0), Array.from({ length: 12 }, (_, i) => [box(.24, .05, .3, mats.chip, -.75 + (i % 6) * .3, .11, i < 6 ? -.42 : .1), box(.1, .012, .13, mats.steel, -.75 + (i % 6) * .3, .14, i < 6 ? -.42 : .1)]), Array.from({ length: 20 }, (_, i) => box(.05, .03, .03, i % 3 ? mats.gold : mats.pale, -.9 + i * .095, .1, -.7)), usb());
  const ribbon = mesh(new T.PlaneGeometry(1.7, .9, 1, 1), mats.film, 0, .06, 1.22); ribbon.rotation.x = -Math.PI / 2; g.add(ribbon, grp(Array.from({ length: 24 }, (_, i) => box(.016, .008, .9, mats.gold, -.79 + i * .069, .07, 1.22)))); return shadowed(bake(g));
}
export const usb = () => { const o = rbox(.42, .16, .4, .07, mats.steel, .98, .15, -.05); o.rotation.y = Math.PI / 2; const hole = rbox(.34, .09, .02, .04, mats.hole, 1.19, .15, -.05); hole.rotation.y = Math.PI / 2; return grp(o, hole, box(.02, .025, .22, mats.gold, 1.2, .15, -.05)); };
export const plug = () => shadowed(bake(grp(rot(rbox(.33, .1, .3, .045, mats.steel, .15, 0, 0), 0, Math.PI / 2), rot(rbox(.5, .26, .7, .1, mats.white, .62, 0, 0), 0, Math.PI / 2), tube([[.95, 0, 0], [1.5, 0, .05], [2.2, .5, .2], [3.2, .6, .1], [4.6, 1.1, 0]], .06, mats.white, .5))));

// ---------------------------------------------------------------- the needle, far larger than life. Its tip is at 0, 0.
export function needle(L = 5) { return shadowed(grp(lathe([[0, 0], [.03, .1], [.06, .42], [.065, L]], mats.tungsten, 0, Math.PI * 2, 20), cyl(.2, L - 1.6, mats.steel, .1, 1.6 + (L - 1.6) / 2, 0), rod([-.03, .12, .02], [-.12, 1.7, .02], .022, mats.dull))); }
// one thread seen close up: a film with a loop for the needle and round electrodes
export function film(n = 9) {
  const s = new T.Shape(); s.moveTo(-.09, 0); s.lineTo(-.09, 4.4); s.lineTo(.09, 4.4); s.lineTo(.09, 0); s.absarc(0, -.02, .1, 0, Math.PI, true); const h = new T.Path(); h.absellipse(0, 0, .045, .06, 0, Math.PI * 2); s.holes.push(h);
  const g = grp(mesh(new T.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }), mats.film)), m = Array.from({ length: n }, () => new T.MeshBasicMaterial({ color: GOLD })), hot = new T.Color(0xfff0b0), idle = new T.Color(0x8a5d18); m.forEach((k, i) => g.add(mesh(new T.CircleGeometry(.05, 18), k, .012, .3 + i * .24, .026))); for (let i = 0; i < 5; i++) g.add(box(.008, 4.1, .004, mats.gold, -.065 + i * .013, 2.3, .022));
  g.userData.fire = (t, on) => m.forEach((k, i) => k.color.lerpColors(idle, hot, on * Math.max(0, Math.sin(t * 7 + i * 1.9)) ** 4)); return g;
}

// ---------------------------------------------------------------- robots. The head's needle points down; move(x, y) sends its tip there.
const optics = (dark) => grp(cyl(.3, .5, dark ? mats.chip : mats.steel, 0, .62, 0), ring(.26, .035, mats.glow, .36), around(5, a => grp(cyl(.075, .26, mats.rubber, Math.cos(a) * .24, .42, Math.sin(a) * .24), rot(mesh(new T.CircleGeometry(.055, 16), mats.lens, Math.cos(a) * .24, .288, Math.sin(a) * .24), Math.PI / 2))), cyl(.012, .5, mats.tungsten, 0, .25, 0, .02, 10), cyl(.05, .16, mats.steel, 0, .4, 0));
export function robot(v) {
  const g = new T.Group(), head = new T.Group(); let home = [0, 0], follow = () => {};
  if (v === 2019) { // an open instrument: steel stage, cameras, no cover
    head.add(bake(grp(optics(), box(.7, .9, .5, mats.steel, 0, 1.25, 0), box(.34, .5, .56, mats.dark, 0, 1.3, 0), rot(cyl(.12, .7, mats.rubber, .42, .72, 0), 0, 0, .7), rot(cyl(.12, .7, mats.rubber, -.42, .72, 0), 0, 0, -.7))));
    g.add(bake(grp(box(5, .24, 2, mats.dull, 0, .12, -.3), [-2.1, 2.1].map(x => [box(.4, 4.6, .5, mats.steel, x, 2.5, -.9), box(.12, 4.4, .1, mats.dark, x, 2.5, -.62)]), box(5, .5, .45, mats.steel, 0, 4.7, -.9), box(4.4, .1, .1, mats.dark, 0, 4.7, -.64))));
    const cart = bake(grp(box(.9, .8, .3, mats.dark, 0, 4.7, -.55), box(.4, 2.2, .24, mats.dull, 0, 4, -.38))); g.add(cart); follow = x => { cart.position.x = x; };
  } else if (v === 2020) { // the white robot shown by Woke Studios: a leaning body and a helmet with a mint inside
    const s = new T.Shape(); s.moveTo(1.2, 0); s.lineTo(3.1, 0); s.bezierCurveTo(3.5, 2.4, 3.2, 5.2, 1.5, 6.2); s.bezierCurveTo(.7, 6.6, -.4, 6.4, -.6, 5.7); s.bezierCurveTo(-.6, 5.2, .1, 5, .6, 4.8); s.bezierCurveTo(1.8, 4.2, 1.7, 2, 1.2, 0);
    const b = mesh(new T.ExtrudeGeometry(s, { depth: .7, bevelEnabled: true, bevelThickness: .35, bevelSize: .3, bevelSegments: 8, curveSegments: 40 }), mats.white, 0, .3, -.95); g.add(shadowed(grp(b, rbox(3.4, .5, 2.2, .22, mats.white, 1.9, .26, -.3), rbox(3.42, .1, 2.22, .05, mats.mid, 1.9, .1, -.3))));
    head.add(bake(grp(optics(), lathe([[.95, .5], [1.05, .8], [1, 1.35], [.72, 1.8], [.3, 2.02], [0, 2.05]], mats.white, 0, Math.PI * 2, 48), lathe([[0, 1.9], [.3, 1.86], [.68, 1.66], [.92, 1.3], [.97, .82], [.95, .5]], mats.mint, 0, Math.PI * 2, 48)))); home = [-.35, 3.2];
  } else { // R1 and the one after it: a tall cabinet, a three-axis stage, and a head full of cameras
    const next = v === 'next', body = next ? mats.rubber : mats.white;
    g.add(bake(grp(rbox(1.7, 5.6, 1.7, .28, body, 2.2, 2.95, -.4), rbox(2.1, .4, 2.1, .15, mats.dark, 2.2, .2, -.4), box(.05, 4.4, .9, mats.dark, 1.34, 3.2, -.3), rbox(1, .5, .05, .02, mats.lens, 2.2, 4.7, .46), box(1.2, .05, .02, next ? mats.signal : mats.mid, 2.2, 3.9, .46))));
    const boom = bake(grp(rbox(2.2, .62, .8, .18, body, .5, .0, -.35), rbox(.7, .9, 1, .2, mats.dark, 1.3, 0, -.35))), z = bake(rbox(.62, 1.5, .5, .12, mats.steel, 0, 0, -.2)); g.add(boom, z); head.add(bake(grp(optics(true), rbox(.95, .95, .9, .2, body, 0, 1.2, 0), rbox(.6, .3, .05, .02, mats.lens, 0, 1.25, .45)))); follow = (x, y) => { boom.position.set(x * .5, 4.75, 0); z.position.set(x, Math.min(4.7, y + 2.2), 0); };
  }
  g.add(head); g.userData = { head, home, move: (x, y, zz = 0) => { head.position.set(x, y, zz); follow(x, y); } }; g.userData.move(home[0], home[1] || 2.4); return shadowed(g);
}

// ---------------------------------------------------------------- an arm with seven joints. reach(x, y, turn) puts the gripper there
export function arm7() {
  const A = 1.75, B = 1.65, w = mats.white, d = mats.dark, base = bake(grp(cyl(.42, .2, d, 0, .1, 0), cyl(.3, .7, w, 0, .5, 0, .26), ball(.32, d, 0, .92, 0))), link = L => { const g = grp(cyl(.2, L, w, 0, L / 2, 0, .16), ball(.24, d, 0, L, 0), ring(.2, .03, mats.blue, L * .5)); return g; }, up = grp(link(A)), low = grp(link(B)), hand = grp(cyl(.14, .4, w, 0, .2, 0), cyl(.17, .12, d, 0, .42, 0)), f = [-1, 1].map(s => { const o = grp(box(.07, .42, .16, mats.steel, 0, .68, 0), box(.05, .16, .17, mats.rubber, -s * .03, .82, 0)); o.userData.s = s; hand.add(o); return o; }), g = grp(base, up, low, hand);
  g.userData.reach = (x, y, turn = 0, grip = .5) => { // the wrist sits behind the gripper
    const wx = x - Math.sin(turn) * .8, wy = y - Math.cos(turn) * .8 - .92, r = clamp(Math.hypot(wx, wy), .4, A + B - .01), th = Math.atan2(wx, wy) - Math.acos(clamp((A * A + r * r - B * B) / (2 * A * r), -1, 1)), ex = Math.sin(th) * A, ey = Math.cos(th) * A;
    up.position.set(0, .92, 0); up.rotation.z = -th; low.position.set(ex, ey + .92, 0); low.rotation.z = -Math.atan2(wx - ex, wy - ey); hand.position.set(wx, wy + .92, 0); hand.rotation.z = -turn; f.forEach(o => { o.position.x = o.userData.s * lerp(.07, .19, grip); }); };
  return shadowed(g);
}

// ---------------------------------------------------------------- screens. Things put on one are flat, in its own units from its middle
const flat = (color, o = {}) => new T.MeshBasicMaterial({ color, ...o });
const C = { bg: flat(0x101114), line: flat(0x4b4e56), key: flat(0x2b2d33), text: 0xf2f2f2, hit: flat(SIGNAL), dim: flat(0x7b7d84), white: flat(0xffffff) };
export { C as ink };
export const pane = (w, h, m, x = 0, y = 0, z = .01) => mesh(new T.PlaneGeometry(w, h), m, x, y, z);
export function screen(w, h, { stand = 0, bg } = {}) { const g = grp(shadowed(rbox(w + .2, h + .2, .16, .07, mats.rubber, 0, 0, -.09))); if (stand) g.add(shadowed(bake(grp(cyl(.09, stand, mats.mid, 0, -h / 2 - stand / 2, -.12), rbox(1.3, .08, .8, .03, mats.mid, 0, -h / 2 - stand + .04, -.12))))); const p = pane(w, h, bg || C.bg, 0, 0, 0); g.add(p); g.userData.pane = p; return g; }
// text that changes: say('8.0') redraws it only when it is new
export function live(h, { color = '#f2f2f2', weight = 800, wide = 6, left } = {}) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), px = 96; c.height = 120; c.width = 120 * wide; const tx = new T.CanvasTexture(c); tx.anisotropy = 8; const o = mesh(new T.PlaneGeometry(h * wide, h), new T.MeshBasicMaterial({ color, alphaMap: tx, transparent: true, depthWrite: false, fog: false })); let was; if (left) o.geometry.translate(h * wide / 2, 0, 0);
  o.userData.say = s => { if (s === was) return o; was = s; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.font = `${weight} ${px}px Archivo, Arial, sans-serif`; g.textBaseline = 'middle'; g.textAlign = left ? 'left' : 'center'; g.fillText(s, left ? 4 : c.width / 2, 64); tx.needsUpdate = true; return o; }; o.userData.say(' '); return o;
}
export const cursor = (k = 1, color = 0xffffff) => { const s = new T.Shape([[0, 0], [0, -.42], [.1, -.33], [.17, -.48], [.24, -.45], [.17, -.3], [.3, -.29]].map(p => new T.Vector2(...p))), o = mesh(new T.ShapeGeometry(s), flat(color, { side: T.DoubleSide })); o.scale.setScalar(k); o.position.z = .05; return o; };
// the test Neuralink uses: click the lit square, then the next. run(n): n squares have been hit so far, with a fraction for the way to the next
export function grid(size = 3, n = 12, seed = 3, color = SIGNAL) {
  const r = random(seed), cell = size / n, spots = Array.from({ length: 90 }, () => [r() * n | 0, r() * n | 0].map(i => (i + .5) * cell - size / 2)), lines = bake(grp(Array.from({ length: n + 1 }, (_, i) => [pane(size, .014, C.line, 0, i * cell - size / 2, .012), pane(.014, size, C.line, i * cell - size / 2, 0, .012)]))), hit = pane(cell, cell, flat(color), 0, 0, .02), c = cursor(size / 3), g = grp(lines, hit, c);
  g.userData.run = (k, wobble = 0, t = 0) => { const i = Math.floor(k) % 89, q = ease(clamp((k % 1) * 1.15)), a = spots[i], b = spots[i + 1]; hit.position.set(b[0], b[1], .02); c.position.set(lerp(a[0], b[0], q) + wobble * Math.sin(t * 9) * .3, lerp(a[1], b[1], q) + wobble * Math.cos(t * 7.3) * .3, .05); }; return g;
}
// letters or words that arrive one after another, as [text, x, y]; show(n) shows the first n
export function typed(items, h, color = '#f2f2f2') { const g = grp(items.map(([s, x, y]) => { const o = words(s, { h, color, weight: 700, pad: 2 }); o.position.set(x + o.geometry.parameters.width / 2, y, .03); return o; })); g.userData.show = n => g.children.forEach((o, i) => { o.visible = i < n; }); g.userData.show(0); return g; }
export function wrap(text, h, width, x0, y0, step = 1.35) { const c = document.createElement('canvas').getContext('2d'); c.font = '700 110px Archivo, Arial, sans-serif'; let x = 0, y = 0; return text.split(' ').map(s => { const w = c.measureText(s).width / 126 * h; if (x + w > width) { x = 0; y -= h * step; } const p = [s, x0 + x, y0 + y]; x += w + h * .3; return p; }); }
export const label = (s, h = .32, color = '#8a8a8a') => words(s, { h, color });
// white on a dark plate, for scenes that stand in front of the red of a loss
export const plate = (s, h = .32) => { const w = words(s, { h, color: '#ffffff' }), W = w.geometry.parameters.width, g = grp(w, mesh(new T.PlaneGeometry(W + h * .5, h * 1.35), new T.MeshBasicMaterial({ color: 0x121212, fog: false }), 0, 0, -.02)); g.userData.w = W; return g; };
