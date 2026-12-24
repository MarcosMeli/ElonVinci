// The launch tower and the two pads: how they were built, what broke, and where the fire goes.
import * as T from 'three';
import { mats, mesh, box, cyl, at, grp, rod, bake, words, clamp, span, ease, out, inn, lerp, key, keys, path } from '../shared/kit.js';
import { burn } from './raptor.js';
import { ship, booster, tower, legs1, ring1, plate1, mount2, PAD } from './vehicles.js';
import { burst, debris, splash, stream } from '../shared/effects.js';
import { stage, put, cord } from '../shared/stage.js';

// ---- the ground, cut open at the front so that craters and trenches show
const solid = (pts, m, d = 3.6) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); return mesh(g, m); };
const shadowed = o => { o.traverse(m => { if (m.isMesh) m.castShadow = m.receiveShadow = true; }); return o; };
// notch: points from left to right, y measured down from the surface
const ground = (x0, x1, h, notch = []) => shadowed(solid([[x0, 0], [x0, h], ...notch.map(([x, y]) => [x, h + y]), [x1, h], [x1, 0]], mats.soil));
const bowl = (half, deep, rough = 0) => Array.from({ length: 25 }, (_, i) => { const q = i / 12 - 1; return [q * half, Math.abs(q) === 1 ? 0 : -deep * (1 - q * q) ** .8 - rough * Math.sin(i * 2.3) * (1 - q * q)]; });
const TRENCH = [[-2.5, 0], [-1.75, -.72], [1.75, -.72], [2.5, 0]]; // in vehicle units
const ridge = d => { const side = s => Array.from({ length: 9 }, (_, i) => { const q = i / 8; return [s * (.05 + .95 * q ** 1.7), -.72 + .8 * (1 - q) ** 1.5]; }); return shadowed(solid([...side(-1).reverse(), ...side(1)], mats.steel, d)); };
const fill = (notch, m, d = 3.58) => shadowed(solid(notch, m, d));
const scaled = (k, ...o) => { const g = grp(...o); g.scale.setScalar(k); return g; };
const see = (o, on) => { o.visible = on; return o; };

function crane(s, x, tip, z = -.4, y = 0) {
  const [tx, ty] = tip; s.add(bake(grp(box(1.1, .5, .9, mats.ink, x, y + .45, z), [-.4, .4].map(d => box(1.3, .2, .25, mats.ink, x, y + .1, z + d)), [-.12, .12].map(d => rod([x - .2, y + .6, z + d], [tx, ty, z], .04, mats.mid)), Array.from({ length: 14 }, (_, i) => { const p = q => [lerp(x - .2, tx, q), lerp(y + .6, ty, q)], a = p(i / 14), b = p((i + 1) / 14), w = .12 * (1 - i / 14) + .02; return rod([...a, z + (i % 2 ? w : -w)], [...b, z + (i % 2 ? -w : w)], .018, mats.mid, 5); }), rod([x + .5, y + .6, z], [x + .9, ty * .5, z], .035, mats.mid), rod([x + .9, ty * .5, z], [tx, ty, z], .014, mats.mid, 5))));
  const c = cord(s, .018); return (px, py, pz = 0) => c([tx, ty, z], [px, py, pz]);
}
// a part that waits out of sight, comes down from above and settles
const lower = (o, t, t0, t1, from, y = 0) => { o.visible = t >= t0; o.position.y = y + from * (1 - ease(span(t, t0, t1))); };

// ---------------------------------------------------------------- the tower
const TX = -1.35;
function rise() {
  const s = stage(6, 6), tw = tower(false, { parts: true }), { parts, arms } = tw.userData; arms.visible = false; tw.position.x = TX; s.add(tw, bake(grp(legs1(), box(3.6, .06, 2, mats.mid, -.6, .03)))); const top = s.add(bake(ring1())), hook = crane(s, 4.2, [-.6, 13.6]);
  s.dur = 8.6; s.pose = t => { let h = [-.6, 11.5, -.2]; parts.forEach((p, i) => { const a = .7 + i * .5; lower(p, t, a, a + .48, 12.6 - i * 1.11); if (t >= a && t < a + .5) h = [TX + .3, Math.min(13.2, p.position.y + (i + 1) * 1.11), 0]; }); lower(top, t, 6.4, 7.8, 8); if (t >= 6.4 && t < 7.9) h = [0, top.position.y + 1.1, 0]; hook(...h); };
  s.cam = t => { const [y, h] = keys(t, [0, 3.6, 10], [2.4, 6.4, 15.5], [6, 6.4, 15.5], [7.6, 5.2, 13.4]); return [.7, y, h, 9.5]; }; s.rest = s.dur; return s;
}
function armsOn() {
  const s = stage(6, 6), tw = tower(), a = tw.userData.arms, hook = crane(s, 4.4, [-.1, 13.4]); tw.position.x = TX; s.add(tw, bake(grp(legs1(), ring1(), box(3.6, .06, 2, mats.mid, -.6, .03))));
  s.dur = 8.6; s.pose = t => { const [x, y] = path(t, [[1, 2.7, .5], [2.2, 2.7, 5], [3.4, .9, 7.6], [4, 0, 7.6]]); a.position.set(x, t < 4.4 ? y : key(t, [4.4, 7.6], [5.3, 2.6], [6.4, 6.6]), 0); tw.userData.open(key(t, [6.4, 0], [7, 1], [7.4, 1], [8.1, 0])); hook(...(t < 4.1 ? [TX + x + .5, a.position.y + .3] : [-.1 + ease(span(t, 4.1, 4.8)) * .4, lerp(7.9, 12.4, ease(span(t, 4.1, 4.8)))])); };
  s.cam = t => { const [x, y, h] = keys(t, [0, 1.6, 3, 9], [1.2, 1.4, 3.4, 9], [3.6, .5, 6.6, 14.4], [8, .3, 5.8, 13]); return [x, y, h, 9]; }; s.rest = s.dur; return s;
}
function firstLift() {
  const s = stage(6, 6), tw = tower(), a = tw.userData.arms, b = booster(1, { solid: true }), v = ship(1), reach = -TX, side = -1.2, wait = bake(grp(box(.9, .3, .9, mats.ink, 0, .15))); tw.position.x = TX; s.add(tw, b, v, wait, bake(grp(legs1(), ring1(), box(3.6, .06, 2, mats.mid, -.6, .03)))); b.position.y = PAD; b.rotation.y = -.6; [b, v].forEach(o => burn(o.userData.flame, 0));
  const spot = q => [TX + reach * Math.cos(q), reach * -Math.sin(q)], sat = PAD + b.userData.H - .02; const [wx, wz] = spot(side); wait.position.set(wx, 0, wz);
  s.dur = 8; s.pose = t => { const q = key(t, [4.2, side], [5.6, 0]), y = key(t, [2, .3], [4.2, sat + .7], [5.5, sat + .7], [6.5, sat]), [x, z] = spot(q); v.position.set(x, y, z); v.rotation.y = -.6 - q; a.rotation.y = q; a.position.y = y + 2.25; tw.userData.open(1 - ease(span(t, .8, 1.8)) + ease(span(t, 7, 7.7)) * .6); };
  s.cam = t => { const [y, h] = keys(t, [0, 2.4, 7.5], [1.8, 2.4, 7.5], [4.2, 5.6, 14], [8, 5.6, 13.6]); return [-.1, y, h, 8]; }; s.rest = s.dur; return s;
}

// ---------------------------------------------------------------- close to the ground, about two and a half times larger
const K = 2.4, TOP = 2, lit = n => Array.from({ length: 33 }, (_, i) => i < n);
// fire that comes down and runs out along the flat ground
const spread = (r, y, k = K) => (u, [a, b]) => { const w = a * Math.PI * 2, d = u < .22 ? .1 + b * .2 : .3 + (u - .22) * r * (.5 + b * .5); return [Math.cos(w) * d * k * .8, y + (u < .22 ? (1 - u / .22) * k * .9 : .12 + (u - .22) ** 2 * k * 1.3 * b), Math.sin(w) * d * k * .45]; };
const fountain = (y, h, r, k = K) => (u, [a, b, c]) => { const w = a * Math.PI * 2, d = Math.sqrt(b) * r; return [Math.cos(w) * d * k * (1 + u * .5), y + 4 * u * (1 - u) * h * k * (.55 + c * .45), Math.sin(w) * d * k * (1 + u * .5)]; };
function site(s, notch, right = 6) {
  s.add(ground(-6, right, TOP, notch)); const piles = Array.from({ length: 6 }, (_, i) => { const a = (i + .5) / 6 * Math.PI * 2, x = Math.cos(a) * .62, z = Math.sin(a) * .62; return rod([x, -.6, z], [x, .02, z], .05, mats.mid); }), w = scaled(K, bake(grp(legs1(), ring1(), piles))); w.position.y = TOP; const tw = scaled(K, bake(tower().children[0])); tw.position.set(TX * K - .9, TOP, -.5); s.add(w, tw);
  const slab = grp(ground(-6, -2.1, .14), ground(2.1, right, .14)); slab.children.forEach(o => { o.material = mats.slab; }); slab.position.y = TOP; s.add(slab); return w;
}
const lift = (v, y) => { v.position.set(0, TOP + (PAD + y) * K, 0); v.rotation.y = -.6; };
const near = y => [.2, y, 7.6, 8.4];

function concreteTest() {
  const s = stage(6.6, 6.6), hole = bowl(1.5, .42, .04); site(s, hole); const rim = shadowed(solid([[-2.1, 0], [-2.1, .14], [2.1, .14], [2.1, 0], [1.5, 0], ...hole.slice(1, -1).reverse(), [-1.5, 0]], mats.slab, 3.58)), broken = shadowed(solid([[-2.1, 0], [-2.1, .14], [-1.3, .14], [-1.5, 0]], mats.slab, 3.58)), other = shadowed(solid([[2.1, 0], [2.1, .14], [1.3, .14], [1.5, 0]], mats.slab, 3.58)), char = fill(hole.map(([x, y]) => [x, y]).concat(hole.slice(1, -1).reverse().map(([x, y]) => [x, y - .05])), mats.dark, 3.6); [rim, broken, other, char].forEach(o => { o.position.y = TOP; s.add(o); });
  const b = scaled(K, booster(1, { solid: true })); s.add(b); const f = b.children[0].userData.flame;
  s.at(1, stream('fire', { n: 150, life: .7, last: 2.1, size: .42, path: spread(2.2, TOP + .1) })); s.at(1.1, stream('dust', { n: 130, life: 1.8, last: 2, size: .7, seed: 3, path: spread(3, TOP + .1) })); s.at(2.6, debris({ n: 34, size: 1.15, y: TOP + .3, floor: TOP + .16, mat: mats.slab, tile: 0, scale: .16, push: [0, 2.4], seed: 6 }));
  s.dur = 7; s.pose = t => { lift(b, 0); const on = span(t, 1, 1.2) * (1 - span(t, 3, 3.2)); burn(f, on * .5, t); const bad = t > 2.4 && t < 5.2; see(broken, bad); see(other, bad); see(char, bad); see(rim, !bad); s.ages(t); };
  s.eng = t => ({ b: lit(t > 1 && t < 3.1 ? 14 : 0) }); s.cam = t => near(key(t, [0, 4.6], [1.6, 4.2], [3.4, 3.5])); s.rest = 3.5; return s;
}
function crater() {
  const s = stage(6.8, 10.5), hole = bowl(2, 1.18, .07); site(s, hole, 6.4); s.add(box(4, 1.7, 3.6, mats.sea, 8.4, .85));
  const plug = grp(fill(hole, mats.soil), shadowed(solid([[-2.1, 0], [-2.1, .14], [2.1, .14], [2.1, 0]], mats.slab, 3.58))); plug.position.y = TOP; s.add(plug);
  const b = scaled(K, booster(1, { solid: true })), f = b.children[0].userData.flame; s.add(b);
  s.at(1, stream('fire', { n: 200, life: .7, last: 2.4, size: .5, path: spread(2.8, TOP + .1) })); s.at(1.3, stream('dust', { n: 220, life: 2.2, last: 1.8, size: .95, seed: 4, path: (u, [a, b, c]) => { const w = a * Math.PI * 2, d = .4 + u * 3.4 * (.4 + b); return [Math.cos(w) * d, TOP + u * (1 + c * 3.4) - u * u * .8, Math.sin(w) * d * .5]; } }));
  s.at(1.5, debris({ n: 60, size: 1.5, y: TOP + .3, floor: TOP + .16, mat: mats.slab, tile: 0, scale: .26, push: [0, 4], seed: 8 }));
  const far = [[1.6, 7.3, 6.4, .3], [1.8, 8.6, 7.4, -.6], [2.1, 7.9, 6.8, .8], [2.3, 9.3, 7.8, .1]].map(([t0, x, h, z], i) => { const o = s.add(box(.42, .3, .36, mats.slab, 0, 0, 0)); o.castShadow = true; s.at(t0 + 2, at(splash({ size: .7, seed: 20 + i }), x, 1.62, z)); return { o, t0, x, h, z }; });
  s.dur = 7.6; s.pose = t => { const u = Math.max(0, t - 1.9); lift(b, .35 * u * u); see(b, t < 5); burn(f, span(t, 1, 1.25) * .9, t); f.scale.y *= Math.min(1, (3.4 + .35 * u * u) / 6.5); see(plug, t < 1.55); far.forEach(({ o, t0, x, h, z }) => { const q = (t - t0) / 2; see(o, q > 0 && q < 1.02); o.position.set(x * q, lerp(TOP, 1.6, q) + 4 * q * (1 - q) * (h - TOP), z * q); o.rotation.set(q * 9, q * 5, q * 7); }); s.ages(t); };
  s.eng = t => t < 4.4 ? { b: Array.from({ length: 33 }, (_, i) => t > 1 && ![32, 17, 8].includes(i)) } : null;
  s.cam = t => keys(t, [0, .2, 4.2, 7.6, 8.4], [1.6, .2, 4, 7.6, 8.4], [2.7, 2.6, 4.4, 10, 14], [4.4, 2.6, 4, 9.6, 14], [6, 0, 2.7, 5.8, 7]); s.rest = s.dur; return s;
}
function plateScene() {
  const s = stage(6.6, 6.6), hole = bowl(2, 1.18, .07); site(s, hole); const patch = grp(fill(hole, mats.slab), shadowed(solid([[-2.1, 0], [-2.1, .14], [2.1, .14], [2.1, 0]], mats.slab, 3.58))); s.add(patch); const pl = s.add(scaled(K, bake(plate1()))), y0 = TOP + .14;
  const b = scaled(K, booster(1)), f = b.children[0].userData.flame; s.add(b);
  s.at(3.4, stream('water', { n: 420, life: 1, last: 2.2, size: .085, path: fountain(y0 + .1, .8, .52) })); s.at(3.7, stream('steam', { n: 60, life: 1.6, last: 1.8, size: .4, seed: 6, path: spread(2.2, y0) }));
  s.at(7.2, stream('water', { n: 420, life: .8, last: 2.9, size: .085, seed: 2, path: fountain(y0 + .1, .45, .52) })); s.at(7.6, stream('fire', { n: 90, life: .4, last: 2, size: .3, seed: 5, path: spread(1.4, y0) })); s.at(7.7, stream('steam', { n: 240, life: 2, last: 2.3, size: .95, seed: 7, path: spread(4.2, y0) }));
  s.dur = 11.6; s.pose = t => { patch.position.y = TOP - 1.2 * (1 - ease(span(t, .3, 1.5))); const q = ease(span(t, 1.6, 3)); see(pl, t > 1.6); pl.position.set(4.6 * (1 - ease(span(t, 1.6, 2.6))), y0 + 1.3 * (1 - ease(span(t, 2.4, 3))) * (q < 1 ? 1 : 0), 0); lift(b, 4.4 * (1 - ease(span(t, 6, 7.2)))); see(b, t > 6); burn(f, span(t, 7.6, 7.8) * (1 - span(t, 9.7, 9.9)) * .5, t); s.ages(t); };
  s.eng = t => t < 6.4 ? null : { b: lit(t > 7.6 && t < 9.8 ? t < 8.8 ? 33 : 29 : 0) }; s.cam = t => { const [y, h] = keys(t, [0, 2.6, 5.8], [3, 2.8, 5.8], [3.8, 3.7, 7], [6, 3.7, 7], [7.2, 4.2, 7.8]); return [.2, y, h, 8.4]; }; s.rest = 5; return s;
}

// ---------------------------------------------------------------- the trench
const BASE = 1.2;
const dig = () => { const o = fill([...TRENCH].reverse().map(([x, y]) => [x, y + .72]), mats.soil); return { o, to(q) { see(o, q < 1); o.position.y = BASE - .72; o.scale.y = Math.max(.001, 1 - q); } }; };
function padTwo() {
  const s = stage(6.4, 6.4), tw = tower(true, { parts: true }), { parts, arms } = tw.userData, soil = dig(); s.add(ground(-6, 5.6, BASE, TRENCH), soil.o); tw.position.set(-3.2, BASE, -.6); s.add(tw);
  // the real trench runs past the tower, here the tower stands at its end to keep the cut in view
  const wedge = s.add(ridge(2.2)), m = s.add(bake(mount2(true))), hook = crane(s, 4.6, [-1.2, 14.2], -.6, BASE);
  s.dur = 9.4; s.pose = t => { let h = [-1.2, BASE + 11, -.6]; parts.forEach((p, i) => { const a = .3 + i * .25; lower(p, t, a, a + .24, 12 - i * 1.1); if (t >= a && t < a + .25) h = [-3.1, Math.min(BASE + 12, BASE + p.position.y + (i + 1) * 1.11), -.6]; }); soil.to(ease(span(t, 3.4, 4.8))); see(arms, t > 4.8); arms.position.y = key(t, [4.8, .6], [6, 5.6]); tw.userData.open(.5); lower(wedge, t, 6, 6.8, 5, BASE); lower(m, t, 7, 8.4, 7, BASE); if (t > 7 && t < 8.5) h = [0, m.position.y + 1.1, 0]; hook(...h); };
  s.cam = t => { const [x, y, h] = keys(t, [0, -1, 6.6, 15], [3.2, -1, 6.6, 15], [4.2, -.4, 5.6, 13.4], [6, -.4, 5.6, 13.4], [7.2, 0, 3, 8.4]); return [x, y, h, 9.6]; }; s.rest = s.dur; return s;
}
function rebuild() {
  const s = stage(6.4, 6.4), tw = tower(), a = tw.userData.arms, soil = dig(), legs = legs1().map(o => s.add(shadowed(grp(o)))), top = s.add(bake(ring1())), pl = s.add(bake(plate1())); s.add(ground(-6, 5.6, BASE, TRENCH), soil.o); tw.position.set(-3.2, BASE, -.6); s.add(tw);
  const next = s.add(mount2(true)), wedge = s.add(ridge(2.2)); [next, wedge].forEach(o => { o.position.y = BASE; o.traverse(m => { if (m.isMesh) { m.material = mats.ghost; m.castShadow = false; } }); }); s.at(1, burst('dust', { y: BASE + .9, size: .8, n: 40, seed: 5 }));
  const away = (o, t, t0) => { const q = inn(span(t, t0, t0 + 1.3)); see(o, q < 1); o.position.set(0, BASE + 9 * q, 0); };
  s.dur = 9; s.pose = t => { away(top, t, 1.3); legs.forEach((o, i) => away(o, t, 2.2 + i * .3)); away(pl, t, 4.2); a.position.y = key(t, [.6, 5.6], [2.2, 2.4]); a.scale.x = 1 - .14 * ease(span(t, 3.2, 4.2)); tw.userData.open(.25); soil.to(ease(span(t, 5.6, 7.2))); see(next, t > 7.4); see(wedge, t > 7.4); s.ages(t); };
  s.cam = t => { const [x, y, h] = keys(t, [0, -.7, 4.6, 11.4], [1, -.7, 4.6, 11.4], [5.4, -.4, 3.4, 9], [8, -.3, 3, 8.4]); return [x, y, h, 9.4]; }; s.rest = s.dur; return s;
}
function twoPads() {
  const s = stage(9.4, 9.4), k = 1.5, H = 1.5, L = -4.6, Rr = 4.4, side = x => { const g = new T.Group(); g.position.x = x; s.add(g); return g; }, one = side(L), two = side(Rr), up = (o, y) => { o.position.y = y; return o; };
  one.add(ground(-3.9, 3.9, H), up(scaled(k, bake(grp(legs1(), ring1(), plate1()))), H)); two.add(ground(-4.3, 4.3, H, TRENCH.map(([x, y]) => [x * k, y * k])), up(scaled(k, bake(mount2(true)), ridge(2.1)), H));
  [[one, 'Pad 1'], [two, 'Pad 2']].forEach(([g, n]) => { const w = words(n, { h: .42, color: '#191919' }); w.position.set(-2.9, .3, 1.82); g.add(w); });
  const b1 = up(scaled(k, booster(2)), H + PAD * k), b2 = up(scaled(k, booster(3)), H + PAD * k), f1 = b1.children[0].userData.flame, f2 = b2.children[0].userData.flame; one.add(b1); two.add(b2);
  const flow = (g, t0, ...a) => { const o = stream(...a); g.add(o); s.fx.push([t0, o]); };
  // down the ridge, along the floor and up the ramps
  const run = (out, wide) => (u, [a, b, c, d]) => { const sgn = a < .5 ? -1 : 1, [x, y] = path(u, [[0, .06 + b * .2, .95], [.16, .12 + b * .2, .1], [.36, .85, -.46], [.6, 1.75, -.5], [.78, 2.45, .05], [1, out, .75 + c * .9]]); return [sgn * x * k, H + (y + .12 * d) * k, (c - .5) * wide * k]; };
  flow(one, .8, 'water', { n: 260, life: .8, last: 3.2, size: .06, path: fountain(H + .1, .5, .52, k) }); flow(one, 1.1, 'fire', { n: 170, life: .8, last: 2.6, size: .3, path: spread(2.6, H + .1, k) }); flow(one, 1.3, 'steam', { n: 170, life: 1.8, last: 2.5, size: .55, seed: 3, path: spread(3.4, H + .1, k) });
  flow(two, 4.6, 'water', { n: 260, life: .9, last: 4, size: .06, seed: 4, path: run(2.7, 1.3) }); flow(two, 5.6, 'fire', { n: 260, life: .9, last: 2.6, size: .3, seed: 5, path: run(2.9, .8) }); flow(two, 5.9, 'steam', { n: 200, life: 1.7, last: 2.4, size: .6, seed: 6, path: (u, [a, b, c]) => [(a < .5 ? -1 : 1) * (2.3 + u * .9) * k, H + (.1 + u * (1 + b * 1.4)) * k, (c - .5) * 1.4 * k] });
  s.dur = 10; s.pose = t => { b1.children[0].rotation.y = b2.children[0].rotation.y = -.6; burn(f1, span(t, 1, 1.2) * (1 - span(t, 3.7, 3.9)) * .42, t); burn(f2, span(t, 5.5, 5.7) * (1 - span(t, 8.2, 8.4)) * .42, t); s.ages(t); };
  s.cam = t => { const [x, h, w] = keys(t, [0, 0, 7.6, 17], [.9, L, 6.4, 9], [4, L, 6.4, 9], [5, Rr, 6.4, 9.6], [8.6, Rr, 6.4, 9.6], [9.8, 0, 7.6, 17]); return [x, 3.1, h, w]; }; s.rest = 0; return s;
}

export const PAD_SCENES = { tower: rise, 'tower-arms': armsOn, 'tower-lift': firstLift, 'pad-concrete': concreteTest, 'pad-crater': crater, 'pad-plate': plateScene, 'pad-2': padTwo, 'pad-1-rebuild': rebuild, 'pad-2-water': twoPads };
