// The Merlin, version by version. One unit is one metre: a sea-level engine is about 2.4 m tall with a nozzle 1 m wide.
// All of them burn kerosene and oxygen, with one pump at the side whose turbine lets its sooty gas out through a pipe next to the nozzle.
// 1A has a dark composite nozzle that burns away, 1C a metal one with fuel in its walls, 1D is lighter and simpler, and Vacuum adds a very wide thin skirt.
import * as T from 'three';
import { mats, mesh, box, cyl, ball, ring, lathe, rot, at, grp, rod, tube, bake, random, toon } from '../shared/kit.js';

const flat = (color, o = {}) => new T.MeshBasicMaterial({ color, transparent: true, depthWrite: false, ...o });
const std = (color, roughness, metalness) => new T.MeshStandardMaterial({ color, roughness, metalness });
export const FIRE = { sheath: flat(0xff8a2a, { opacity: .78 }), core: flat(0xfff3cf, { opacity: .95 }), smoke: std(0x35312e, .95, 0) };
const M = { composite: std(0x26231f, .92, 0), wrap: std(0x3a342c, .85, 0), liner: std(0x7a5a3a, .9, 0), nozzle: std(0x7e7a76, .42, 1), black: std(0x3a3b3e, .5, .8) };

const bell = (exit, len, n = 22) => Array.from({ length: n }, (_, i) => { const q = i / (n - 1); return [.13 + (exit - .13) * (1 - (1 - q) ** 1.7), len * (1 - q)]; });
export const wallAt = (exit, len, y) => .13 + (exit - .13) * (1 - (y / len) ** 1.7);
const polar = (a, r, y) => [Math.cos(a) * r, y, Math.sin(a) * r];
const flange = (r, y, m = mats.dull, bolts = 14) => grp(cyl(r, .04, m, 0, y), Array.from({ length: bolts }, (_, i) => { const a = i / bolts * Math.PI * 2; return cyl(.011, .07, mats.dark, Math.cos(a) * (r - .018), y, Math.sin(a) * (r - .018), .011, 6); }));

export const SPEC = {
  '1a': { exit: .5, len: 1.15, pipes: 26, seed: 4 }, '1c': { exit: .5, len: 1.2, pipes: 20, seed: 8 }, '1d': { exit: .5, len: 1.12, pipes: 8, seed: 15 }, '5': { exit: .5, len: 1.12, pipes: 7, seed: 15 }, vac: { exit: .5, len: 1.12, pipes: 9, seed: 15, wide: 1.55, drop: 2.1 },
};

function nozzle(v, { exit, len }, cut) {
  const wall = bell(exit, len), from = cut ? Math.PI * .5 : 0, sweep = cut ? Math.PI : Math.PI * 2, thick = v === '1a' ? .07 : .03, L = (pts, m) => lathe(pts, m, from, sweep, cut ? 28 : 44), skin = v === '1a' ? M.composite : v === '1c' ? mats.copper : M.nozzle;
  const g = [L([...wall, ...wall.slice().reverse().map(([r, y]) => [Math.max(.03, r - thick), y])], skin), L(wall.map(([r, y]) => [Math.max(.02, r - thick - .003), y]), v === '1a' ? M.liner : mats.dark)];
  if (cut) return g;
  if (v === '1a') [.06, .16, .27, .39, .52, .66, .8].forEach(q => g.push(ring(wallAt(exit, len, len * q) + .004, .012, M.wrap, len * q)), g.push(ring(exit, .03, M.wrap, .02)));
  else if (v === '1c') { // the fuel channels show as fine ribs down the metal
    for (let i = 0; i < 44; i++) { const a = i / 44 * Math.PI * 2; g.push(tube([0, .3, .6, .95].map(q => polar(a, wallAt(exit, len, len * q) + .002, len * q)), .009, mats.copper, .5, 4)); }
    g.push(ring(exit + .012, .04, mats.steel, .03), [.36, .68].map(q => ring(wallAt(exit, len, len * q) + .01, .016, mats.steel, len * q)));
  } else { g.push(ring(exit + .008, .024, mats.steel, .02), [.3, .62].map(q => ring(wallAt(exit, len, len * q) + .008, v === '5' ? .02 : .012, mats.dull, len * q))); }
  return g;
}

function head(v, { exit, len, pipes, seed }) {
  const Y = len, g = [], late = v === '1d' || v === '5' || v === 'vac', skin = late ? mats.steel : mats.dull, r = random(seed);
  // chamber, injector dome and the joint it swivels on
  g.push(lathe([[.13, Y - .02], [.2, Y + .12], [.215, Y + .2], [.215, Y + .5], [.27, Y + .52], [.27, Y + .6], [.2, Y + .7], [.09, Y + .78], [.001, Y + .79]], v === '1a' ? M.composite : v === '1c' ? mats.copper : skin), flange(.28, Y + .56), cyl(.07, .2, mats.dark, 0, Y + .87), box(.34, .05, .34, mats.dark, 0, Y + .97));
  // the pump, standing beside the chamber, with its turbine at the bottom
  const px = late ? .4 : .47, h = late ? .82 : .96;
  g.push(at(grp(lathe([[.001, 0], [.17, 0], [.19, .06], [.17, .14], [.1, .18], [.1, .28], [.15, .33], [.15, .5], [.11, .55], [.11, .64], [.14, .69], [.14, h - .08], [.08, h], [.001, h]], skin), flange(.195, .07, mats.dull, 12), flange(.16, .42, mats.dull, 12)), px, Y - .12));
  g.push(tube([[px, Y + h - .14, 0], [px, Y + h + .06, .01], [px * .55, Y + h + .1, .02], [.08, Y + .8, .02]], .055, skin, .5, 12)); // oxygen into the dome
  const ry = v === '1a' ? Y + .3 : v === '1c' ? .06 : Y * .3; if (v !== '1a') g.push(tube([[px, Y + .28, .12], [px + .12, Y + .1, .16], [px + .14, Y - .3, .16], [Math.max(.3, wallAt(exit, len, ry)) + .1, ry + .14, .1], [wallAt(exit, len, ry) + .02, ry, .02]], .045, skin, .5, 10), ring(wallAt(exit, len, ry) + .02, .032, skin, ry)); else g.push(tube([[px, Y + .28, .1], [.34, Y + .44, .2], [.2, Y + .5, .12]], .045, skin, .5, 10));
  // gas generator, and the turbine's exhaust pipe down beside the nozzle
  g.push(ball(.095, mats.dull, px + .2, Y + .22, -.12), tube([[px + .2, Y + .16, -.12], [px + .2, Y - .02, -.1], [px + .08, Y - .06, -.04]], .035, mats.dull, .5, 8));
  if (v === 'vac') g.push(tube([[px, Y - .1, 0], [px + .1, Y - .4, 0], [exit + .16, .3, 0], [exit + .04, .02, 0]], .085, M.black, .5, 14), ring(exit + .05, .075, M.black, 0));
  else g.push(tube([[px, Y - .1, 0], [px + .06, Y - .32, 0], [exit + .12, Y - .62, 0], [exit + .13, .12, 0]], late ? .07 : .09, late ? M.black : mats.dull, .5, 14), rod([exit - .06, Y * .3, 0], [exit + .12, Y * .3, 0], .018, mats.dark));
  // swivel arms, valves and small lines: fewer with each version
  [[-1, .35], [-.5, -.9]].forEach(([x, z]) => g.push(rod([x * .2, Y + .1, z * .2], [x * .42, Y + .88, z * .42], .03, mats.bright), rod([x * .3, Y + .48, z * .3], [x * .42, Y + .88, z * .42], .045, mats.dark)));
  for (let i = 0; i < pipes; i++) { let a = i / pipes * Math.PI * 2 + r() * .4, y = Y + r() * .6; const d = .27 + r() * .13, pts = [polar(a, .19, y), polar(a, d, y)]; for (let k = 0; k < 2 + (i % 3); k++) { if (k % 2 ^ i % 2) { y = Y - .1 + r() * .85; pts.push(polar(a, d, y)); } else { const w = (r() - .5) * 2; for (let q = 1; q <= 3; q++) pts.push(polar(a + w * q / 3, d, y)); a += w; } } pts.push(polar(a, .19, y)); g.push(tube(pts, i % 4 ? .01 + r() * .008 : .022, i % 5 === 1 ? mats.cable : i % 5 === 3 ? mats.copper : mats.bright, .1, 6)); }
  [[2.6, .4], [4.2, .16], ...(late ? [] : [[1.9, .05], [5.2, .5], [3.4, .62]])].forEach(([a, y]) => { const [x, , z] = polar(a, .33, 0); g.push(at(rot(box(.07, .17, .12, mats.dark), 0, -a), x, Y + y, z)); });
  return g;
}

// `cut` leaves out the front half of the nozzle. `bare` gives the engine without its nozzle's inside, for the small ones under a rocket
export function merlin(v, { fire = 3.2, cut } = {}) {
  const p = SPEC[v], g = grp(bake(grp(nozzle(v, p, cut), head(v, p)))); let exit = p.exit, low = 0;
  if (v === 'vac') { const n = 16, pts = Array.from({ length: n }, (_, i) => { const q = i / (n - 1); return [exit + (p.wide - exit) * (1 - (1 - q) ** 1.6), -p.drop * q]; }), glow = new T.MeshStandardMaterial({ color: 0x8b8782, roughness: .45, metalness: .9, emissive: 0xff4a12, emissiveIntensity: 0, side: T.DoubleSide }), skirt = grp(mesh(new T.LatheGeometry(pts.map(q => new T.Vector2(...q)), 56), glow), [.3, .62, 1].map(q => { const w = pts[Math.round(q * (n - 1))]; return ring(w[0] + .008, .018, glow, w[1], 60); })); skirt.traverse(o => { o.castShadow = true; }); g.add(skirt); g.userData.skirt = skirt; g.userData.glow = glow; exit = p.wide; low = -p.drop; }
  const f = plume(exit * .92, fire); f.position.y = low; g.add(f); Object.assign(g.userData, { flame: f, height: p.len + 1, low, ...p }); return g;
}

// A kerosene flame: bright yellow and opaque, much longer than the engine is wide. In space it opens like a bell
export function plume(r, h, wide) {
  const a = lathe(Array.from({ length: 15 }, (_, i) => { const q = i / 14; return [r * (.98 + (wide ? 1.5 : .42) * Math.sin(q * Math.PI * .7)) * (1 - q ** 2.6) + .001, -h * q]; }), FIRE.sheath, 0, Math.PI * 2, 24);
  const b = lathe(Array.from({ length: 13 }, (_, i) => { const q = i / 12; return [r * .8 * (1 + (wide ? .5 : .16) * Math.sin(q * Math.PI)) * (1 - q ** 1.5) + .001, -h * .62 * q]; }), FIRE.core, 0, Math.PI * 2, 24); a.renderOrder = 1; b.renderOrder = 2;
  const g = grp(a, b); g.visible = false; return g;
}
export function burn(f, on, t = 0) { f.visible = on > .02; const k = 1 + .07 * Math.sin(t * 57) + .04 * Math.sin(t * 91), w = .6 + .4 * Math.min(1, on); f.scale.set(w, Math.max(.01, on * k), w); }

// where the engines sit under a rocket of radius 1
export const PLAN = {
  one: [[0, 0]],
  grid: [-1, 0, 1].flatMap(x => [-1, 0, 1].map(z => [x * .6, z * .6])),
  octa: [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i / 8 * Math.PI * 2 + .39) * .7, Math.sin(i / 8 * Math.PI * 2 + .39) * .7])],
};
