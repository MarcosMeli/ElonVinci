// Every Falcon, to one scale: one unit is 10 metres, so a Falcon 1 is 2.1 tall and a Falcon 9 is 7.
// A booster stands with its engines at y = 0. userData: H (height), flame, legs(q), fins(q).
import * as T from 'three';
import { mats, mesh, box, cyl, ball, ring, lathe, rot, at, grp, rod, bake, words, toon, lerp, clamp } from '../shared/kit.js';
import { plume, PLAN } from './merlin.js';

export const R = .183, R1 = .085;
const std = (color, roughness, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
export const paint = { white: std(0xf1f1ee, .55), black: std(0x1d1e21, .6), grey: std(0x8d9094, .55, .4), foil: std(0xb79a5a, .4, .7), deck: std(0x2b2d30, .85), mark: std(0xe9e9e6, .8), hull: std(0x5b6470, .7), solar: std(0x23345c, .35, .5), glass: std(0x111318, .2, .3) };
const SOOT = new T.Color(0x57514b), WHITE = paint.white.color, worn = [];
// on a light page white paint is a little darker, or the rockets would disappear into the background
const day = matchMedia('(prefers-color-scheme: light)'), tone = () => { WHITE.set(day.matches ? 0xc6c9cc : 0xf1f1ee); worn.forEach(f => f()); }; tone(); day.addEventListener('change', tone);
const ogive = (r, y, h, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const q = i / n; return [Math.max(.001, r * Math.sqrt(1 - q ** 2)), y + h * q]; });
const engines = (plan, r, k = 1) => PLAN[plan].map(([x, z]) => at(lathe([[.021, .02], [.036, -.03], [.046, -.09], [.038, -.09], [.02, 0]], paint.grey, 0, Math.PI * 2, 14), x * r * .92, 0, z * r * .92, k));
const flameOf = (g, r, h) => { const f = plume(r, h); f.position.y = -.09; g.add(f); return f; };
const shadow = g => { g.traverse(m => { if (m.isMesh && !m.material.transparent) m.castShadow = m.receiveShadow = true; }); return g; };
const name = (text, h, r, y, color) => { const w = words(text, { h, color }); w.rotation.set(0, 0, Math.PI / 2); w.position.set(0, y, r + .004); return rot(grp(w), 0, .6); };

// ---- Falcon 1
export function falcon1() {
  const g = new T.Group(), H = 1.42, b = new T.Group(), u = new T.Group();
  b.add(bake(grp(cyl(R1, 1.2, paint.white, 0, .68), cyl(R1 + .002, .16, paint.black, 0, 1.34), cyl(R1 * .9, .1, paint.grey, 0, .05, 0, R1), ring(R1 + .001, .004, paint.grey, .62), box(.012, 1.1, .02, paint.grey, R1, .68, 0), at(engines('one', 0)[0], 0, .02, 0, 1.15)))); const f = flameOf(b, .05, 1); f.position.y = -.08; b.add(name('FALCON 1', .085, R1, .82, '#22304a')); b.userData = { flame: f, H };
  u.add(bake(grp(cyl(R1, .24, paint.white, 0, .16), lathe([[.012, .04], [.035, -.06], [.05, -.16], [.044, -.16], [.01, .02]], paint.grey, 0, Math.PI * 2, 14)))); const halves = [0, 1].map(i => { const h = grp(bake(grp(lathe([[R1, .28], [R1 + .004, .5], ...ogive(R1 + .004, .5, .24)], paint.white, i * Math.PI, Math.PI, 18)))); u.add(h); return h; }); const uf = plume(.05, .7, true); uf.position.y = -.16; u.add(uf);
  const load = at(bake(grp(cyl(.035, .1, paint.foil, 0, .05))), 0, .3); u.add(load); u.userData = { flame: uf, H: .74, halves, load }; return { b: shadow(b), u: shadow(u) };
}

// ---- Falcon 9
const BOOST = { '1.0': 3.4, '1.1': 4.77, ft: 4.77, 5: 4.77 };
function leg(v) {
  const m = v === '5' ? paint.black : paint.grey, L = 1.02, arm = grp(bake(grp(mesh(new T.CylinderGeometry(.012, .062, L, 5).translate(0, L / 2, 0), m), at(cyl(.05, .02, paint.black, 0, 0, 0), 0, L, 0)))); arm.scale.x = 1;
  const strut = cyl(.011, 1, mats.steel, 0, 0, 0, .016, 6), g = grp(arm, strut); return { g, set(q, y = 0) { const a = -.04 - 1.9 * q; arm.position.set(R + .015, .2, 0); arm.rotation.z = a; const p = [R + .015 - Math.sin(a) * L * .84, .2 + Math.cos(a) * L * .84], c = [R, lerp(1.02, .98, q)], d = Math.hypot(p[0] - c[0], p[1] - c[1]); strut.visible = q > .05; strut.position.set((p[0] + c[0]) / 2, (p[1] + c[1]) / 2, 0); strut.scale.y = d; strut.rotation.z = Math.atan2(-(p[0] - c[0]), p[1] - c[1]); } };
}
// o.soot 0..1, o.legs and o.fins can be false, o.nose closes the top (side boosters)
export function booster(v = 'ft', o = {}) {
  const H = BOOST[v], g = new T.Group(), late = v !== '1.0', inter = v === '5' ? paint.black : paint.white, body = late ? 4.1 : 2.85, tint = [0, 1, 2].map(() => paint.white.clone());
  const wear = s => { dirt = s; tint.forEach((m, i) => m.color.lerpColors(WHITE, SOOT, clamp(s * [1.15, .8, .38][i]))); }; let dirt; wear(o.soot || 0); worn.push(() => wear(dirt));
  const cuts = [.34, body * .42, body * .55, body], shell = tint.map((m, i) => cyl(R, cuts[i + 1] - cuts[i], m, 0, (cuts[i] + cuts[i + 1]) / 2)); g.add(...shell);
  g.add(bake(grp(lathe([[R * .96, .0], [R + .012, .02], [R + .012, .3], [R, .34]], v === '5' ? paint.black : late ? paint.grey : paint.white), cyl(R * .95, .02, paint.black, 0, .01), engines(late ? 'octa' : 'grid', R),
    o.nose ? lathe(ogive(R, body + .12, .62), paint.white) : cyl(R, H - body, inter, 0, (H + body) / 2), o.nose ? cyl(R, .14, paint.white, 0, body + .06) : null, ring(R + .001, .005, paint.grey, body), box(.02, body - .4, .034, v === '5' ? paint.black : paint.grey, 0, body / 2 + .1, -R), [1, -1].map(s => box(.05, .09, .05, paint.black, s * R, body + .1, 0)))));
  g.add(name(o.text || 'SPACEX', .2, R, body * .66, '#22304a'));
  const legs = late && o.legs !== false ? [0, 1, 2, 3].map(i => { const l = leg(v), h = grp(l.g); h.rotation.y = i * Math.PI / 2 + Math.PI / 4 * (o.turn ?? 0) + .6; g.add(h); return l; }) : [];
  const metal = v === '5' ? mats.dark : paint.grey, fins = late && o.fins !== false ? [0, 1, 2, 3].map(i => { const w = .15, plate = bake(grp([0, 1, 2, 3, 4].map(k => box(.012, .028, w, metal, .02 + w * k / 4, 0, 0)), [0, 1, 2, 3, 4].map(k => box(w, .028, .012, metal, .02 + w / 2, 0, -w / 2 + w * k / 4)))), f = grp(plate), h = grp(f); f.position.set(R + .005, body + (o.nose ? -.04 : .34), 0); h.rotation.y = i * Math.PI / 2 + .6 + Math.PI / 4; g.add(h); return f; }) : [];
  const f = flameOf(g, R * .92, 3.4); const one = flameOf(g, .06, 1.9);
  const u = g.userData = { H: o.nose ? body + .74 : H, flame: f, one, wear, tint, legList: legs, legs(q, bad, k = 1) { legs.forEach((l, i) => l.set(i === bad ? q * (1 - k) : q)); }, fins(q, wag = 0) { fins.forEach((x, i) => { x.rotation.z = Math.PI / 2 * (1 - q); x.rotation.x = wag * (i % 2 ? 1 : -1); }); } }; u.legs(0); u.fins(0); return shadow(g);
}
// the main flame for nine engines, the thin one for one or three
export const fire = (b, burn, all, few, t) => { burn(b.userData.flame, all, t); burn(b.userData.one, few, t); };

// pay: 'fairing', 'cargo' (first Dragon), 'crew', 'qual' (a plain Dragon shell) or a group to put inside the fairing
export function upper(v = 'ft', pay = 'fairing', inside) {
  const g = new T.Group(), h = v === '1.0' ? .78 : v === '1.1' ? .79 : .92; g.add(bake(grp(cyl(R, h, paint.white, 0, h / 2), ring(R + .001, .004, paint.grey, .06), lathe([[.02, .06], [.06, -.06], [.12, -.22], [.155, -.36], [.148, -.36], [.018, .04]], paint.grey, 0, Math.PI * 2, 20)))); const f = plume(.15, 1.5, true); f.position.y = -.36; g.add(f);
  const u = g.userData = { flame: f, H: h, top: h }; if (pay === 'fairing') { const r = .26; u.halves = [0, 1].map(i => { const k = grp(bake(grp(lathe([[R, 0], [r, .13], [r, .74], ...ogive(r, .74, .57)], paint.white, i * Math.PI, Math.PI, 20)))); k.position.y = h; g.add(k); return k; }); u.load = at(inside || satellite(), 0, h + .1); g.add(u.load); u.H = h + 1.31; }
  else { u.dragon = at(dragon(pay), 0, h); g.add(u.dragon); u.H = h + u.dragon.userData.H; } return shadow(g);
}
// a side fairing half falls away: q from 0 to 1
export const openFairing = (u, q) => u.userData.halves?.forEach((h, i) => { const s = i ? -1 : 1; h.position.x = s * q * 1.5; h.position.y = u.userData.top - q * q * .8; h.rotation.z = -s * q * 1.3; h.visible = q < .98; });

export function dragon(kind) {
  const g = new T.Group(), crew = kind === 'crew', T0 = crew ? .37 : .25, c = grp(bake(grp(lathe([[.001, 0], [R + .004, .01], [R + .006, .05], [.155, .2], [.1, crew ? .36 : .3], ...ogive(.1, crew ? .36 : .3, .09, 8)], paint.white), cyl(R + .004, .02, paint.black, 0, .012), crew ? [-.5, .1, .7].map(a => at(rot(box(.05, .05, .012, paint.glass), -.32, a), Math.sin(a) * .15, .2, Math.cos(a) * .15)) : null, crew ? [1, -1].map(s => at(box(.05, .13, .1, paint.white), s * .165, .09, 0)) : null))); c.position.y = T0; g.add(c);
  const trunk = bake(grp(cyl(R, T0, crew ? paint.white : paint.grey, 0, T0 / 2), crew ? [lathe([[R + .003, .02], [R + .003, T0 - .02]], paint.solar, 0, Math.PI), [0, 1, 2, 3].map(i => at(rot(box(.09, .2, .01, paint.white), 0, -i * Math.PI / 2), Math.cos(i * Math.PI / 2) * (R + .04), .1, Math.sin(i * Math.PI / 2) * (R + .04)))] : null)); g.add(trunk);
  const wings = kind === 'cargo' ? [1, -1].map(s => { const w = bake(grp(box(.85, .24, .012, paint.solar, s * .43, 0, 0), [1, 2, 3].map(i => box(.012, .25, .016, paint.white, s * .21 * i, 0, 0)))), h = grp(w); h.position.set(s * R, T0 / 2, 0); g.add(h); return h; }) : []; const f = grp([1, -1].map(s => { const p = plume(.03, .7); p.position.set(s * .17, .06, 0); p.rotation.z = s * .25; p.visible = true; return p; })); f.position.y = T0; f.visible = false; g.add(f);
  g.userData = { H: T0 + (crew ? .45 : .39), capsule: c, trunk, flame: f, wings: q => wings.forEach(w => { w.scale.x = Math.max(.01, q); w.visible = q > 0; }) }; g.userData.wings(0); return shadow(g);
}
export function chutes(n = 4) { const m = toon(0xf2f2f2), o = toon(0xe8743b); return grp(Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + .4, x = Math.cos(a) * .42, z = Math.sin(a) * .42; return grp(at(grp(mesh(new T.SphereGeometry(.4, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? m : o)), x, 1.7, z), [0, 1, 2, 3].map(k => rod([0, .4, 0], [x + Math.cos(k * 1.57) * .38, 1.72, z + Math.sin(k * 1.57) * .38], .005, mats.ink, 4))); })); }

// ---- test vehicles
export function hopper(dev) { // Grasshopper on its steel frame, or F9R Dev1 with folding legs
  if (dev) { const b = booster('1.1', { text: 'F9R' }); return b; }
  const g = new T.Group(); g.add(bake(grp(cyl(R, 2.5, paint.white, 0, 1.65), cyl(R * .98, .1, paint.grey, 0, 2.94), ring(R + .001, .005, paint.grey, 1.6), [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + .5, c = Math.cos(a), s = Math.sin(a); return [rod([c * R, .5, s * R], [c * .62, .02, s * .62], .022, mats.dark), rod([c * R, 1.25, s * R], [c * .62, .02, s * .62], .022, mats.dark), cyl(.07, .025, mats.dark, c * .62, .012, s * .62)]; }), at(grp(engines('one', 0)), 0, .34, 0, 1.2)))); g.add(name('GRASSHOPPER', .17, R, 1.8, '#22304a')); const f = plume(.07, 1.7); f.position.y = .24; g.add(f); g.userData = { H: 3, flame: f, one: f }; return shadow(g);
}

// ---- payloads
export function satellite(k = 1) { return at(bake(grp(box(.18, .26, .18, paint.foil, 0, .13), [1, -1].map(s => box(.16, .2, .012, paint.solar, s * .17, .14)), at(lathe([[.001, 0], [.07, .03]], paint.white), 0, .27))), 0, 0, 0, k); }
export function starlink() { return bake(grp(box(.34, .016, .16, paint.grey), box(.4, .008, .15, paint.solar, .38, .02))); }
export function roadster() { // the first Tesla, with its top off and a dummy in a white suit
  const pts = [[-.34, .05], [-.35, .11], [-.33, .155], [-.2, .165], [-.13, .15], [-.1, .1], [.07, .1], [.1, .15], [.22, .125], [.33, .085], [.345, .05]], side = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: .22, bevelEnabled: true, bevelSize: .018, bevelThickness: .025, bevelSegments: 3 }); side.translate(0, 0, -.11);
  return bake(grp(mesh(side, mats.red), rot(box(.008, .085, .2, paint.glass, .085, .18), 0, 0, .55), box(.16, .02, .18, paint.black, -.01, .105), [-.055, .055].map(z => box(.03, .1, .07, paint.black, -.09, .15, z)), box(.04, .08, .06, paint.white, -.05, .15, .055), ball(.032, paint.white, -.045, .215, .055), rod([-.03, .17, .08], [.05, .165, .1], .011, paint.white), [[-.22, .125], [.22, .125], [-.22, -.125], [.22, -.125]].map(([x, z]) => [rot(cyl(.058, .035, paint.black, x, .055, z), Math.PI / 2), rot(cyl(.035, .04, paint.grey, x, .055, z), Math.PI / 2)])));
}
export function clipper() { const w = q => bake(grp(box(1.4, .32, .012, paint.solar, q * .82, .25), [1, 2, 3, 4].map(i => box(.012, .33, .018, paint.grey, q * (.12 + i * .28), .25)))), g = grp(bake(grp(box(.2, .5, .2, paint.foil, 0, .25), at(rot(lathe([[.001, 0], [.1, .02], [.16, .07]], paint.white), 0, 0, 0), 0, .5))), at(w(1), 0, 0), at(w(-1), 0, 0)); g.userData.wings = [g.children[1], g.children[2]]; return g; }
export function roman() { const g = grp(bake(grp(cyl(.14, .5, paint.foil, 0, .42), cyl(.13, .02, paint.black, 0, .67), box(.3, .14, .3, paint.foil, 0, .1), at(rot(lathe([[.001, 0], [.08, .02], [.13, .06]], paint.white), Math.PI, 0, 0), 0, .02))), bake(grp(box(.9, .62, .012, paint.solar, 0, .36, -.18), [-.3, 0, .3].map(x => box(.01, .63, .018, paint.grey, x, .36, -.18))))); g.userData.wings = [g.children[1]]; return g; }
export function station() { return bake(grp(rod([-2.6, 0, 0], [2.6, 0, 0], .05, paint.grey), [-2.4, -1.8, 1.8, 2.4].map(x => [1, -1].map(s => box(.42, 1.15, .012, paint.solar, x, s * .68, 0))), rot(cyl(.13, 1.6, paint.white, 0, -.2, .1), 0, 0, Math.PI / 2), rot(cyl(.12, .7, paint.white, .25, -.2, .4), Math.PI / 2), cyl(.11, .6, paint.white, -.5, -.45, .1), [-.8, .8].map(x => box(.5, .5, .01, paint.white, x, .35, 0)))); }
export function lander() { return bake(grp(box(.5, .16, .5, paint.foil, 0, .3), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => [rod([x * .2, .26, z * .2], [x * .4, .03, z * .4], .018, paint.grey), cyl(.06, .02, paint.grey, x * .4, .015, z * .4)]), box(.44, .012, .44, paint.solar, 0, .39), box(.18, .1, .12, paint.white, 0, .44), cyl(.05, .12, paint.grey, 0, .18, 0, .02))); }

// ---- the ground and the sea
const cross = (r, m, y, w = .05) => [ring(r, w * .6, m, y), at(rot(box(r * 1.35, .012, w, m), 0, Math.PI / 4), 0, y, 0), at(rot(box(r * 1.35, .012, w, m), 0, -Math.PI / 4), 0, y, 0)];
export const lz = (r = 1.35) => bake(grp(cyl(r, .08, mats.mid, 0, .04, 0, r, 48), cross(r * .72, paint.mark, .085, .08), ring(r * .97, .02, mats.ink, .08)));
export function ship() { // an autonomous drone ship: a flat black deck with wings, thrusters and containers at the ends
  const g = bake(grp(box(6.6, .42, 3.4, paint.hull, 0, -.23), box(5.2, .05, 4.2, paint.deck, 0, .0), box(6.6, .05, 3.4, paint.deck, 0, .0), cross(1.05, paint.mark, .03, .07), ring(1.55, .018, paint.mark, .03), [-1, 1].map(s => [box(.5, .34, 1.1, paint.white, s * 3, .19, -.8), box(.42, .3, .6, mats.mid, s * 3, .17, .8), rod([s * 3.05, 0, -.1], [s * 3.05, .8, -.1], .025, paint.grey), cyl(.11, .36, paint.black, s * 3.05, -.3, 1.6), box(.02, .3, 3.2, paint.grey, s * 2.72, .15, 0)])));
  return g;
}
export const sea = (x, w, d = 5.4) => bake(grp(box(w, 1.25, d, mats.sea, x, -.52), Array.from({ length: Math.round(w * 1.3) }, (_, i) => box(.5 + i % 3 * .3, .02, .05, mats.pale, x - w / 2 + .5 + i / 1.3, .115, ((i * 7) % 9 - 4) * .56))));
export const PAD = .55;
export function pad(tall = 7, { x = -.62, small } = {}) { // launch mount and the frame that holds the rocket until the end
  const k = small ? .5 : 1; return bake(grp(box(2.2 * k, .08, 2.2 * k, mats.mid, 0, .04), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => rod([a * .4 * k, .06, b * .4 * k], [a * .26 * k, PAD * k - .04, b * .26 * k], .05 * k, mats.ink)), ring(.27 * k, .04 * k, mats.ink, PAD * k - .04), [-.13, .13].map(z => rod([x * k * 1.25, .06, z * k], [x * k * 1.25, tall, z * k], .03 * k, mats.ink)), Array.from({ length: Math.round(tall / (.55 * k)) }, (_, i) => rod([x * k * 1.25, .1 + i * .55 * k, (i % 2 ? .13 : -.13) * k], [x * k * 1.25, .1 + (i + 1) * .55 * k > tall ? tall : .1 + (i + 1) * .55 * k, (i % 2 ? -.13 : .13) * k], .018 * k, mats.mid, 5))));
}
export const masts = () => bake(grp([[-2, -1.4], [1.9, -1.4]].map(([x, z]) => [rod([x, 0, z], [x, 8.6, z], .05, mats.mid), rod([x, 8.6, z], [x, 9.4, z], .015, mats.mid, 5)])));
