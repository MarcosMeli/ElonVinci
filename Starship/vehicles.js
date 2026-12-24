// Ships, boosters, prototypes and the launch tower. One unit is about 15.6 m, so a V1 stack is 7.8 tall.
// A ship stands on y = 0 with its heat shield on the +x side, so it faces down when the ship lies on its belly.
import * as T from 'three';
import { mats, mesh, box, cyl, lathe, rot, at, grp, rod, ring, bake } from '../shared/kit.js';
import { plume, RINGS } from './raptor.js';

export const R = .3;
const nosePts = (y, h, r = R, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const q = i / n; return [Math.max(.001, r * Math.sqrt(1 - q ** 2.1)), y + h * q]; });
const plate = (pts, side, thick = .035) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: thick, bevelEnabled: false }); g.translate(0, 0, -thick / 2); g.rotateY(side > 0 ? -Math.PI / 2 : Math.PI / 2); return g; };
const seams = (h, step = .24, r = R) => Array.from({ length: Math.floor(h / step) }, (_, i) => ring(r + .001, .0045, mats.dull, (i + 1) * step, 36));

function flap(pts, side, tiles) { const s = grp(mesh(plate(pts, side), tiles ? mats.tile : mats.steel)); s.position.z = side * (R - .02); return s; }

// v: 0 for the prototypes, then 1, 2, 3
export function ship(v = 1, o = {}) {
  const H = [3.2, 3.2, 3.32, 3.42][v], body = H - 1, tiles = o.tiles ?? v > 0, g = new T.Group();
  g.add(bake(grp(lathe([[.001, .05], [R, .05], [R, body], ...nosePts(body, 1)], o.scorched ? mats.rust : mats.steel), seams(body),
    lathe([[R + .001, 0], [R + .001, .16]], mats.dull), cyl(.07, .1, mats.dark, 0, .04, .12, .035), cyl(.07, .1, mats.dark, .1, .04, -.06, .035), cyl(.07, .1, mats.dark, -.1, .04, -.06, .035),
    v ? [0, 1, 2].map(i => { const a = i / 3 * Math.PI * 2 + .5; return cyl(.1, .16, mats.dark, Math.cos(a) * .19, .03, Math.sin(a) * .19, .04); }) : null,
    tiles ? lathe([[R + .007, .02], [R + .007, body], ...nosePts(body, 1, R + .007)], mats.tile, .12, Math.PI - .24, 24) : o.patch ? [[.5, .9], [1.1, .5], [1.6, .6]].map(([y, w]) => lathe([[R + .007, y], [R + .007, y + .3]], mats.tile, Math.PI / 2 - w / 2, w, 10)) : null,
    v ? box(.02, .05, .3, mats.dark, -R - .002, body - .16, 0) : null))); // payload slot
  // forward flaps are smaller and further from the heat shield from V2 on
  const late = v >= 2, fw = late ? .27 : .34, fl = grp(), sides = [1, -1];
  const fore = sides.map(s => { const f = flap([[0, body + .02], [fw * .55, body + .1], [fw * .8, body + .34], [0, body + .62]], s, tiles), h = grp(f); h.rotation.y = late ? -s * .32 : 0; h.userData.side = s; return h; });
  const aft = sides.map(s => { const h = grp(flap([[0, .04], [.44, .04], [.44, .42], [.1, 1.02], [0, 1.02]], s, tiles)); h.userData.side = s; return h; });
  fore.forEach((f, i) => { f.name = 'fore' + i; }); aft.forEach((f, i) => { f.name = 'aft' + i; }); g.add(...fore, ...aft, fl);
  const f = plume(.2, 1.9, v > 0); f.name = 'flame'; g.add(f); g.traverse(m => { if (m.isMesh && !m.material.transparent) m.castShadow = true; });
  g.userData = { flame: f, H, fore, aft }; return g;
}

const gridFin = (w, h) => grp([0, 1, 2, 3, 4].map(i => box(.03, h, .025, mats.dark, w * i / 4, 0, 0)), [0, 1, 2, 3].map(i => box(w, .025, .025, mats.dark, w / 2, -h / 2 + h * i / 3, 0)));
export function booster(v = 1, o = {}) {
  const H = v === 3 ? 4.62 : 4.5, g = new T.Group(), fins = v === 3 ? [[0, 1.5], [Math.PI / 2, 1.5], [Math.PI, 1.5]] : [.35, .35 + 2.1, .35 + Math.PI, .35 + Math.PI + 2.1].map(a => [a, 1]), fy = v === 3 ? 3.75 : 4.12;
  g.add(bake(grp(cyl(R, H - .32, mats.steel, 0, (H - .32) / 2 + .02), seams(H - .4), lathe([[R + .01, 0], [R + .01, .22], [R, .26]], mats.dull),
    [.8, 2.4, 3.9, 5.5].map(a => at(rot(box(.07, 1.5, .1, mats.dull), 0, -a), Math.cos(a) * (R + .02), .95, Math.sin(a) * (R + .02))),
    // the ring between booster and ship: solid at first, vented from Flight 2, an open truss on V3
    v === 3 ? [ring(R - .01, .02, mats.dull, H), ring(R - .01, .02, mats.dull, H - .3), Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2, b = a + Math.PI / 12 * (i % 2 ? 1 : -1) * 2; return rod([Math.cos(a) * R, H - .3, Math.sin(a) * R], [Math.cos(b) * R, H, Math.sin(b) * R], .018, mats.dull, 6); }), lathe([[R - .02, H - .31], [.001, H - .14]], mats.dark)]
      : [cyl(R, .3, mats.steel, 0, H - .15), o.solid ? null : Array.from({ length: 16 }, (_, i) => { const a = i / 16 * Math.PI * 2; return at(rot(box(.012, .14, .055, mats.hole), 0, -a), Math.cos(a) * R, H - .12, Math.sin(a) * R); })],
    fins.map(([a, s]) => at(rot(grp(at(rot(gridFin(.3, .26), Math.PI / 2), 0, 0, 0, s)), 0, -a), Math.cos(a) * R, fy, Math.sin(a) * R)),
    RINGS.map(([x, z]) => cyl(.036, .12, mats.dark, x * R * .93, -.02, z * R * .93, .016, 8)))));
  const f = plume(.27, 3); f.name = 'flame'; f.position.y = -.06; g.add(f); g.userData = { flame: f, H }; return g;
}

// ---- the early vehicles
export function starhopper() {
  const g = new T.Group(), top = 1.25;
  g.add(bake(grp(cyl(.42, .95, mats.bright, 0, .72, 0, .42), lathe([[.42, 1.19], [.34, top + .06], [.001, top + .1]], mats.steel), [.5, .74, .98].map(y => ring(.421, .006, mats.dull, y)),
    [0, 1, 2].map(i => { const a = i / 3 * Math.PI * 2 + .5, c = Math.cos(a), s = Math.sin(a), p = [[0, .12], [.3, .08], [.24, .5], [.06, 1.1], [0, 1.1]]; const fin = mesh(plate(p, 1, .2), mats.bright); return grp(at(rot(grp(fin), 0, Math.PI / 2 - a), c * .36, 0, s * .36), rod([c * .6, .12, s * .6], [c * .63, 0, s * .63], .045, mats.dark), cyl(.1, .03, mats.dark, c * .63, .015, s * .63)); }),
    cyl(.07, .14, mats.dark, 0, .2, 0, .035), [0, 1, 2].map(i => cyl(.05, .3, mats.dull, Math.cos(i * 2.1) * .2, top + .18, Math.sin(i * 2.1) * .2)))));
  const f = plume(.09, 1.3); f.position.y = .15; g.add(f); g.userData = { flame: f, H: top }; return g;
}
// a tank section without nose or flaps. `cap` adds the weight that SN5 and SN6 carried on top
export function tank({ h = 2, cap, legs } = {}) {
  const g = new T.Group();
  g.add(bake(grp(cyl(R, h - .1, mats.steel, 0, h / 2), seams(h - .15), lathe([[R, h - .05], [R * .8, h + .1], [.001, h + .17]], mats.dull), cap ? [cyl(R * .72, .22, mats.dark, 0, h + .16), cyl(.16, .2, mats.dull, .05, h + .36)] : null, cyl(.07, .12, mats.dark, .08, .02, 0, .035), lathe([[R + .004, .02], [R + .004, .16]], mats.dull))));
  if (legs) { const l = grp(Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2; return rod([Math.cos(a) * .24, .04, Math.sin(a) * .24], [Math.cos(a) * .29, -.17, Math.sin(a) * .29], .02, mats.dark); })); l.name = 'legs'; g.add(l); }
  const f = plume(.09, 1.5); f.position.set(.08, 0, 0); g.add(f); g.userData = { flame: f, H: h + .3 }; return g;
}
// Mk1 in two pieces: the tank, and the nose that flew off
export function mk1() { const low = grp(cyl(R, 1.7, mats.bright, 0, .87), seams(1.7, .3), [1, -1].map(s => at(mesh(plate([[0, 0], [.5, 0], [.42, .5], [0, 1.3]], s, .05), mats.steel), 0, .05, s * (R - .02))), [.3, 2.3, 4.2].map(a => rod([Math.cos(a) * .24, .1, Math.sin(a) * .24], [Math.cos(a) * .3, -.02, Math.sin(a) * .3], .04, mats.dark))), dome = lathe([[R, 0], [R * .86, .1], [R * .5, .17], [.001, .2]], mats.dull); return { low: bake(low), dome: bake(grp(dome)) }; }

// ---- the launch site
// Pad 1 is a ring on six legs over flat ground. Pad 2 is a square table over a trench that lets the fire out on both sides.
export const legs1 = () => Array.from({ length: 6 }, (_, i) => { const a = (i + .5) / 6 * Math.PI * 2; return rod([Math.cos(a) * .62, 0, Math.sin(a) * .62], [Math.cos(a) * .52, .9, Math.sin(a) * .52], .07, mats.ink, 12); });
const clamps = () => Array.from({ length: 20 }, (_, i) => { const a = i / 20 * Math.PI * 2; return at(rot(box(.1, .08, .05, mats.dark), 0, -a), Math.cos(a) * .36, 1.09, Math.sin(a) * .36); });
export const ring1 = () => grp(lathe([[.37, .88], [.64, .88], [.64, 1.06], [.37, 1.06], [.37, .88]], mats.mid), ring(.645, .02, mats.ink, 1.05), clamps());
export const plate1 = () => grp(cyl(.6, .05, mats.steel, 0, .025), [0, .14, .27, .4, .52].flatMap((r, k) => Array.from({ length: Math.max(1, k * 7) }, (_, i) => { const a = i / Math.max(1, k * 7) * Math.PI * 2; return cyl(.014, .004, mats.hole, Math.cos(a) * r, .052, Math.sin(a) * r, .014, 8); })));
// `open` leaves out the front wall, to look inside, and reaches down to the floor of the trench
export const mount2 = open => grp([[0, -.56, 1.6, .5], [0, .56, 1.6, .5], [-.59, 0, .42, .62], [.59, 0, .42, .62]].map(([x, z, w, d]) => box(w, .24, d, mats.mid, x, .94, z)), open ? [box(1.5, 1.56, .16, mats.ink, 0, .05, -.7), [-.69, .69].map(x => box(.12, 1.56, .12, mats.ink, x, .05, .72))] : [-1, 1].map(z => box(1.5, .84, .16, mats.ink, 0, .41, z * .7)), clamps());
export function pad(second, { plate } = {}) { return bake(grp(box(1.8, .06, 1.8, mats.mid, 0, .03), second ? mount2() : [legs1(), ring1(), plate ? at(plate1(), 0, .06) : null])); }
export const PAD = 1.1; // how high the rocket stands on the mount
// `parts` keeps the sections apart, so that a scene can stack them
export function tower(second, { parts } = {}) {
  const h = 10, w = .42, L = [[-w, -w], [w, -w], [w, w], [-w, w]], n = 9, y = k => h * k / n;
  const g = Array.from({ length: n }, (_, k) => grp(L.map(([a, b], i) => { const [c, d] = L[(i + 1) % 4]; return [rod([a, y(k), b], [a, y(k + 1), b], .07, mats.ink), rod([a, y(k), b], [c, y(k), d], .035, mats.mid, 5), rod([k % 2 ? a : c, y(k), k % 2 ? b : d], [k % 2 ? c : a, y(k + 1), k % 2 ? d : b], .035, mats.mid, 5)]; }), second ? box(.5, h / n * .96, .1, mats.mid, -.1, y(k + .5), -.55) : null));
  g.push(grp(box(1.1, .14, 1.1, mats.ink, 0, h), rod([0, h, 0], [0, h + 1, 0], .03, mats.mid, 5), box(.5, .3, .5, mats.mid, 0, h + .2)));
  const len = second ? 1.75 : 2, arm = s => { const a = bake(grp(box(len, .2, .13, mats.mid, len / 2, 0, 0), box(len, .06, .05, mats.ink, len / 2, .19, 0), Array.from({ length: 6 }, (_, i) => rod([len * i / 6, .1, 0], [len * (i + .5) / 6, .19, 0], .02, mats.ink, 5)), box(len * .5, .05, .06, mats.pale, len * .72, .06, -s * .08))); const p = grp(a); p.position.z = s * .43; return p; };
  const arms = grp(box(1, .5, 1.05, mats.ink, 0, .05), arm(1), arm(-1)); arms.name = 'arms'; const baked = parts ? g.map(bake) : [bake(grp(g))], t = grp(baked, arms); t.userData = { arms, parts: baked, open(q) { arms.children[1].rotation.y = -.62 * q; arms.children[2].rotation.y = .62 * q; } }; return t;
}
export function stand() { return bake(grp(box(1.5, .3, 1.5, mats.ink, 0, .15), [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => rod([x * .5, .3, z * .5], [x * .28, .6, z * .28], .05, mats.mid)), rod([-1.2, 0, -.5], [-1.2, 2.6, -.5], .06, mats.ink), rod([-1.2, 1.9, -.5], [-.3, 1.9, -.1], .035, mats.mid))); }
export function satellite() { return bake(grp(box(.3, .035, .16, mats.sat), box(.34, .012, .15, mats.panel, .34, .02), box(.34, .012, .15, mats.panel, -.34, .02))); }
