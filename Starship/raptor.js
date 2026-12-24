// The Raptor, version by version. One unit is one metre: an engine is about 3.1 m tall with a 1.3 m nozzle.
// The big parts are the same in all three: nozzle, chamber, oxygen pump on top of it, methane pump beside it.
// What changes is everything around them: Raptor 1 is covered in pipes, Raptor 2 keeps a few, Raptor 3 has them inside.
import * as T from 'three';
import { mats, mesh, box, cyl, ball, ring, lathe, rot, at, grp, rod, tube, bake, random } from '../shared/kit.js';

const bell = (exit, len) => Array.from({ length: 22 }, (_, i) => { const q = i / 21; return [.13 + (exit - .13) * (1 - (1 - q) ** 1.75), len * (1 - q)]; });
const flange = (r, y, m, bolts = 16) => grp(cyl(r, .045, m, 0, y), Array.from({ length: bolts }, (_, i) => { const a = i / bolts * Math.PI * 2; return cyl(.013, .085, mats.dark, Math.cos(a) * (r - .02), y, Math.sin(a) * (r - .02), .013, 6); }));
const soft = pts => [[.001, pts[0][1]], ...new T.SplineCurve(pts.map(p => new T.Vector2(...p))).getPoints(44).map(p => [p.x, p.y]), [.001, pts.at(-1)[1]]];
const polar = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];

// what every version shares, with proportions that get tighter each time
function core(v, exit, len) {
  const clean = v === 3, skin = clean ? mats.bright : mats.steel, Y = len, g = [];
  const wall = bell(exit, len);
  g.push(lathe([...wall, ...wall.slice().reverse().map(([r, y]) => [Math.max(.02, r - .02), y])], clean ? mats.steel : mats.dull));
  g.push(lathe(wall.map(([r, y]) => [r - .022, y]), mats.dark));
  g.push(ring(exit, clean ? .018 : .028, clean ? mats.bright : mats.steel, .02));
  // chamber, injector and the oxygen pump, stacked on the nozzle
  if (clean) g.push(lathe(soft([[.13, Y - .02], [.19, Y + .1], [.225, Y + .28], [.235, Y + .46], [.29, Y + .6], [.305, Y + .78], [.28, Y + .94], [.235, Y + 1.06], [.225, Y + 1.18], [.18, Y + 1.32], [.165, Y + 1.44]]), skin), ring(.3, .012, mats.steel, Y + .69), ring(.236, .012, mats.steel, Y + 1.12), cyl(.2, .035, mats.steel, 0, Y + 1.41));
  else {
    g.push(lathe([[.13, Y], [.2, Y + .1], [.21, Y + .42], [.29, Y + .46], [.29, Y + .6], [.24, Y + .64], [.24, Y + .86], [.31, Y + .9], [.31, Y + 1.08], [.23, Y + 1.14], [.23, Y + 1.3], [.18, Y + 1.34], [.18, Y + 1.46], [.001, Y + 1.46]], skin));
    g.push(flange(.32, Y + .53, mats.dull), flange(.34, Y + .99, mats.dull), flange(.22, Y + 1.4, mats.dull, 12));
  }
  // methane pump at the side
  const px = clean ? .43 : .5, pr = clean ? .165 : .17;
  if (clean) g.push(at(grp(lathe(soft([[.07, 0], [.12, .06], [.155, .18], [.17, .34], [.15, .5], [.145, .62], [.16, .74], [.13, .88], [.1, 1.0]]), skin), ring(.152, .01, mats.steel, .5), cyl(.12, .03, mats.steel, 0, 1.0)), px, Y + .2));
  else g.push(at(grp(lathe([[.001, 0], [.12, 0], [.15, .1], [.15, .26], [.2, .3], [.2, .48], [.15, .52], [.15, .84], [.11, .92], [.11, 1.08], [.001, 1.08]], skin), flange(.205, .39, mats.dull, 14), flange(.14, 1.02, mats.dull, 10)), px, Y + .16));
  // hot gas duct from the methane pump to the injector, and the methane line down to the cooling ring round the nozzle
  g.push(tube([[px, Y + .56, 0], [px * .74, Y + .7, .02], [.16, Y + .72, 0]], clean ? .12 : .1, skin, .5, 14));
  const ry = len * (clean ? .36 : .42), rr = .13 + (exit - .13) * (1 - (ry / len) ** 1.75);
  g.push(ring(rr + .015, clean ? .035 : .05, skin, ry)); g.push(tube([[px, Y + .3, 0], [px + .08, Y + .05, 0], [px + .1, Y - .25, 0], [rr + .06, ry + .16, 0], [rr + .02, ry, 0]], clean ? .06 : .066, clean ? skin : mats.dull, .5, 12));
  // the mount it swivels on
  g.push(cyl(.1, .16, mats.dark, 0, Y + (clean ? 1.47 : 1.52)), box(.42, .06, .42, mats.dark, 0, Y + (clean ? 1.57 : 1.62)));
  return g;
}

// pipes, valves and wiring, routed round the engine with square bends
function plumbing(v, Y, exit, count, seed) {
  const r = random(seed), g = [];
  for (let i = 0; i < count; i++) {
    let a = i / count * Math.PI * 2 + r() * .4, y = Y + .1 + r() * 1.2, d = .3 + r() * .14; const pts = [polar(a, .2, y), polar(a, d, y)], hops = 2 + (r() * 3 | 0);
    for (let k = 0; k < hops; k++) { if (k % 2 ^ i % 2) y = Y + .05 + r() * 1.3; else { const turn = (r() - .5) * 2.2, a0 = a; for (let s = 1; s <= 3; s++) pts.push(polar(a0 + turn * s / 3, d, y)); a += turn; continue; } pts.push(polar(a, d, y)); }
    pts.push(polar(a, .2, y)); const kind = i % 5; g.push(tube(pts, kind === 0 ? .032 : kind === 3 ? .024 : .012 + r() * .01, kind === 1 ? mats.cable : kind === 4 ? mats.copper : mats.bright, .08, 7));
    if (v === 1 && i % 2) g.push(ball(.034, mats.dull, ...pts[2], 10));
  }
  return g;
}

function parts(v, { exit = .65, len = 1.62 } = {}) {
  const Y = len, extra = [];
  if (v === 1) {
    extra.push(plumbing(1, Y, exit, 52, 7));
    // sensor lines and cables that run down the nozzle, held by hoops
    const wall = y => .13 + (exit - .13) * (1 - (y / len) ** 1.75), r = random(3);
    [.16, .3, .56, .72].forEach(q => extra.push(ring(wall(len * q) + .012, .018, mats.steel, len * q)));
    for (let i = 0; i < 11; i++) { const a = i / 11 * Math.PI * 2 + r() * .3, end = len * (.1 + r() * .3), pts = [polar(a, .33, Y + .3)]; for (let k = 0; k <= 5; k++) { const y = Y - .06 + (end - Y + .06) * k / 5; pts.push(polar(a + (k % 2 ? .04 : 0), wall(y) + .05, y)); } extra.push(tube(pts, i % 3 ? .011 : .02, i % 3 === 1 ? mats.cable : mats.bright, .3, 6)); }
    // wiring looms, controller boxes, valves with their actuators
    [.6, 2.3, 4.1].forEach((a, i) => extra.push(tube([polar(a, .3, Y + 1.3), polar(a + .2, .46, Y + 1.1), polar(a + .7, .47, Y + .75), polar(a + .8, .45, Y + .35), polar(a + .4, .34, Y + .12)], .04 - i * .006, mats.cable, .5, 8)));
    [[1.2, .95], [2.5, .5], [3.3, 1.1], [4.4, .7], [5.3, .3]].forEach(([a, y], i) => { const [x, , z] = polar(a, .45, 0); extra.push(at(rot(grp(box(.09, .2, .17, i % 2 ? mats.cable : mats.dark), rot(cyl(.04, .15, mats.bright, .1, .03), 0, 0, Math.PI / 2)), 0, -a), x, Y + y, z)); });
    extra.push(tube([[.5, Y + 1.2, 0], [.5, Y + 1.42, .02], [.36, Y + 1.5, .1], [.16, Y + 1.42, .14]], .045, mats.dull, .4, 10), tube([[-.24, Y + .95, 0], [-.44, Y + .92, .05], [-.46, Y + .4, .1], [-.2, Y + .25, .08]], .058, mats.dull, .4, 10), tube([[-.1, Y + 1.1, -.22], [-.12, Y + 1.05, -.44], [.2, Y + .7, -.46], [.42, Y + .6, -.18]], .05, mats.dull, .4, 10));
  } else if (v === 2) {
    extra.push(plumbing(2, Y, exit, 12, 21)); const wall = y => .13 + (exit - .13) * (1 - (y / len) ** 1.75); [.2].forEach(q => extra.push(ring(wall(len * q) + .01, .015, mats.steel, len * q)));
    extra.push(tube([[-.24, Y + .98, 0], [-.42, Y + .94, .04], [-.42, Y + .4, .06], [-.2, Y + .28, .05]], .05, mats.dull, .4, 10));
    [[2.4, .75], [4.5, .5]].forEach(([a, y]) => { const [x, , z] = polar(a, .37, 0); extra.push(at(rot(box(.08, .18, .14, mats.dark), 0, -a), x, Y + y, z)); });
  } else extra.push(tube([[-.22, Y + .86, .02], [-.36, Y + .74, .03], [-.34, Y + .4, .03], [-.2, Y + .26, .02]], .055, mats.bright, .6, 12)); // Raptor 3: one visible line, the rest is cast into the parts
  return { core: core(v, exit, len), extra };
}
// `shed` keeps each pipe apart, for the scene where they fall away
export function raptor(v, o = {}) {
  const { core: c, extra } = parts(v, o), y = (o.len || 1.62), flame = plume(o.exit || .65, o.fire || 4.2, o.vac); flame.name = 'flame'; const g = grp(bake(grp(c))); g.children[0].name = 'core';
  if (o.shed) { const list = extra.flat(9).map(e => bake(grp(e))); g.userData.pipes = list; list.forEach(p => { p.geometry; g.add(p); }); } else { const e = bake(grp(extra)); e.name = 'pipes'; g.add(e); }
  g.add(flame); g.userData.flame = flame; g.userData.height = y + 1.6; return g;
}

// A clean methane flame: a pale core with shock diamonds inside a red sheath
export function plume(r, h, wide) {
  const o = lathe(Array.from({ length: 13 }, (_, i) => { const q = i / 12; return [r * (.96 + (wide ? .9 : .2) * Math.sin(q * Math.PI * .75)) * (1 - q ** 2.4) + .001, -h * q]; }), mats.flame);
  const c = lathe(Array.from({ length: 25 }, (_, i) => { const q = i / 24; return [r * .62 * (1 - q) ** .7 * (1 + (wide ? 0 : .32) * Math.cos(q * Math.PI * 9)) + .001, -h * .72 * q]; }), mats.core); c.renderOrder = 2; o.renderOrder = 1;
  const g = grp(o, c); g.visible = false; return g;
}
export function burn(f, on, t = 0) { f.visible = on > .02; const k = 1 + .06 * Math.sin(t * 57) + .04 * Math.sin(t * 91); f.scale.set(.6 + .4 * Math.min(1, on), Math.max(.01, on * k), .6 + .4 * Math.min(1, on)); }

// 3 + 10 + 20: where the 33 engines sit under a booster of radius 1
export const RINGS = [[3, .2, .3], [10, .555, 0], [20, .905, .08]].flatMap(([n, r, a0], k) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [Math.cos(a) * r, Math.sin(a) * r, k]; }));
