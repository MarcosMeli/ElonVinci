// Every object is built from a few plain solids. Units: a big object is about 4 tall, standing on y = 0.
import * as T from 'three';
const ramp = new T.DataTexture(new Uint8Array([55, 55, 60, 70, 95, 140, 190, 255]), 8, 1, T.RedFormat); ramp.minFilter = ramp.magFilter = T.NearestFilter; ramp.needsUpdate = true;
const toon = (c, o = {}) => new T.MeshToonMaterial({ color: c, gradientMap: ramp, ...o });
export const RED = 0xe4002b;
export const mats = { ink: toon(0x5c5c5c), mid: toon(0x8c8c8c), pale: toon(0xf2f2f2), red: toon(RED), black: toon(0x191919), line: toon(0x191919), glass: toon(0xffffff, { transparent: true, opacity: .35, depthWrite: false, side: T.DoubleSide }) };
// a palette per kind: main body, detail, accent
const LIVE = { a: mats.ink, b: mats.pale, c: mats.red, d: mats.mid }, FAIL = { a: mats.pale, b: mats.ink, c: mats.black, d: mats.mid };

const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); return o; };
const box = (w, h, d, m, x, y, z) => mesh(new T.BoxGeometry(w, h, d), m, x, y, z);
const cyl = (r, h, m, x, y, z, r2 = r, n = 28) => mesh(new T.CylinderGeometry(r2, r, h, n), m, x, y, z);
const ball = (r, m, x, y, z, n = 24) => mesh(new T.SphereGeometry(r, n, n * .6 | 0), m, x, y, z);
const rot = (o, x = 0, y = 0, z = 0) => { o.rotation.set(x, y, z); return o; };
const grp = (...a) => { const g = new T.Group(); a.flat(9).forEach(o => o && g.add(o)); return g; };
const at = (o, x, y, z = 0, s = 1) => { o.position.set(x, y, z); o.scale.multiplyScalar(s); return o; };
const rod = (p, q, r, m) => { const a = new T.Vector3(...p), b = new T.Vector3(...q), o = cyl(r, a.distanceTo(b), m, 0, 0, 0, r, 10); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize()); return o; };
const lathe = (pts, m) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 32), m);
const smooth = p => new T.SplineCurve(p.map(q => new T.Vector2(...q))).getPoints(48).map(v => [v.x, v.y]);
const nose = (r, y, h) => Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [r * Math.sqrt(1 - t * t) || .001, y + h * t]; });
const tag = (name, o) => { o.name = name; return o; };
// engine flame, only seen while something flies
const burn = (r, h, y = 0) => { const g = tag('flame', grp(rot(mesh(new T.ConeGeometry(r, h, 18), mats.red, 0, -h / 2, 0), Math.PI))); g.position.y = y; g.visible = false; return g; };
const S = .022;
// flat outline in a 200 x 200 box, absolute M L H V C only
function shape(d) { const s = new T.Shape(); let x = 0, y = 0;
  for (const [, c, a] of d.matchAll(/([MLHVCZ])([^MLHVCZ]*)/g)) { const n = (a.match(/-?[\d.]+/g) || []).map(Number), P = (u, v) => [(u - 100) * S, (190 - v) * S];
    if (c === 'M') s.moveTo(...P(x = n[0], y = n[1])); else if (c === 'L') for (let i = 0; i < n.length; i += 2) s.lineTo(...P(x = n[i], y = n[i + 1]));
    else if (c === 'H') s.lineTo(...P(x = n[0], y)); else if (c === 'V') s.lineTo(...P(x, y = n[0]));
    else if (c === 'C') s.bezierCurveTo(...P(n[0], n[1]), ...P(n[2], n[3]), ...P(x = n[4], y = n[5])); }
  return s; }
const slab = (d, depth, m, bevel = .05, taper) => { const g = new T.ExtrudeGeometry([].concat(d).map(shape), { depth: depth - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel * .6, bevelThickness: bevel, bevelSegments: 2, curveSegments: 14 }); g.translate(0, 0, -(depth / 2 - bevel));
  if (taper) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const h = p.getY(i) - taper[0]; if (h > 0) p.setZ(i, p.getZ(i) * (1 - taper[1] * h)); } g.computeVertexNormals(); } return mesh(g, m); };
const arch = (cx, r, y) => `L${cx + r} ${y}C${cx + r} ${y - r * 1.33} ${cx - r} ${y - r * 1.33} ${cx - r} ${y}`;

const wheels = (P, xs, y = .4, r = .4, w = .9) => xs.flatMap(x => [-1, 1].map(z => grp(rot(cyl(r, .34, P.a === mats.ink ? mats.black : mats.ink), Math.PI / 2), rot(cyl(r * .52, .38, P.d), Math.PI / 2)))
  .map((g, i) => at(g, (x - 100) * S, y, (i ? 1 : -1) * (w - .15))));
// The outlines are drawn facing left. The line runs to the right, so every car is turned round to face the way it drives.
const face = g => { g.rotation.y = Math.PI; return grp(g); };
const car = (P, body, glass, xs, o = {}) => { const belt = (190 - (o.belt || 127)) * S; return face(grp(slab(body, 2, P.a, .1, [belt, o.taper ?? .42]), slab(glass, 2.06, P.b, 0, [belt, o.taper ?? .42]), o.bare ? null : wheels(P, xs), box(.06, .1, 1.5, P.c, ((o.tail || 189) - 100) * S, (190 - 146) * S))); };
const BODY = {
  sport: ['M10 160C10 146 16 140 34 136C52 130 64 126 78 114C88 106 106 104 122 108C136 112 146 122 156 128C176 130 190 136 190 150L188 168' + arch(152, 22, 168) + arch(50, 22, 168) + 'L14 168Z', ['M81 125C90 114 108 111 119 114L133 125Z'], [50, 152]],
  sedan: ['M10 158C10 142 26 138 46 134C62 112 80 102 104 102C132 102 146 116 160 132C182 134 190 142 190 158L188 168' + arch(152, 22, 168) + arch(50, 22, 168) + 'L14 168Z', ['M62 131C72 118 84 111 100 110V131Z', 'M106 110C122 110 136 120 144 131H106Z'], [50, 152]],
  cab: ['M8 160C10 144 24 136 46 128C66 106 90 98 114 100C146 102 172 122 192 142L190 168' + arch(154, 23, 168) + arch(48, 23, 168) + 'L10 168Z', ['M60 127C76 112 94 108 112 108C128 109 142 116 154 127Z'], [48, 154]],
  truck: ['M6 140L80 92L194 124L191 166H180L172 146H139L131 166H72L63 146H31L23 166H8Z', ['M58 119L82 102L124 114V121Z'], [47, 155]]
};
const auto = (P, k, o) => car(P, ...BODY[k], o);

const falcon1 = P => grp(lathe([[.001, 0], [.2, 0], [.17, .12], [.17, 3.1], [.23, 3.25], ...nose(.23, 3.75, .65)], P.a), cyl(.176, .5, P.b, 0, 1.2), cyl(.176, .08, P.c, 0, 2.6));
const legs = (P, n, r, h, out) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2 + .6; return rod([Math.cos(a) * r, h, Math.sin(a) * r], [Math.cos(a) * out, .04, Math.sin(a) * out], .055, P.d); });
const falcon9 = P => grp(lathe([[.001, .35], [.26, .35], [.26, 4.2], [.001, 4.2]], P.b), cyl(.265, 1, P.a, 0, 3.7), cyl(.265, .35, P.a, 0, .52), tag('legs', grp(legs(P, 4, .25, 1.35, 1.05), legs(P, 4, .25, .5, 1.05))), [0, 1, 2, 3].map(i => { const a = i * Math.PI / 2 + .6; return rot(at(box(.42, .06, .34, P.d), Math.cos(a) * .45, 3.95, Math.sin(a) * .45), 0, -a); }));
const ship = P => grp(lathe([[.001, 0], [.4, 0], [.4, 1.55], ...nose(.4, 1.55, .95)], P.a), [-1, 1].map(s => [slab(`M${100 + s * 18} 190L${100 + s * 40} 190V168L${100 + s * 18} 148Z`, .07, P.d, 0), slab(`M${100 + s * 14} 116L${100 + s * 32} 104V94L${100 + s * 14} 86Z`, .07, P.d, 0)]));
const booster = P => grp(cyl(.4, 2.5, P.d, 0, 1.25), cyl(.42, .22, P.a, 0, .11), cyl(.41, .16, P.a, 0, 2.42), [-1, 1].map(s => box(.34, .07, .3, P.a, s * .55, 2.15)));
const lattice = (P, h, w, x = 0) => { const c = [[-w, -w], [w, -w], [w, w], [-w, w]], n = Math.round(h / (w * 2.4)), g = []; c.forEach(([a, b], i) => { g.push(rod([x + a, 0, b], [x + a, h, b], .06, P.a)); const [e, f] = c[(i + 1) % 4]; for (let k = 0; k < n; k++) g.push(rod([x + (k % 2 ? a : e), h * k / n, k % 2 ? b : f], [x + (k % 2 ? e : a), h * (k + 1) / n, k % 2 ? f : b], .035, P.d)); }); return g; };
const chips = (P, list) => tag('chips', grp(list.map(([x, y, z, s], i) => rot(mesh(new T.TetrahedronGeometry(s), i % 3 ? P.a : P.d, x, y, z), i, i * 2, i * .7))));
const house = (P, n = 12) => { const g = [box(3, 1.7, 2.2, P.b, 0, .85, 0), box(.6, 1.1, .06, P.a, .7, .55, 1.12), box(.7, .55, .06, P.a, -.6, 1, 1.12), rot(at(slab('M20 190L100 128L180 190Z', 3.2, P.d, 0), 0, 1.7, 0, .74), 0, Math.PI / 2)];
  for (let i = 0; i < 12; i++) { if (i >= n) break; const c = i % 4, r = i / 4 | 0, t = (r + .5) / 3; g.push(tag('t' + i, rot(box(.76, .07, .5, P.a, -1.2 + c * .8, 1.72 + (1 - t) * 1.02, 1.32 * t + .04), .66))); } return g; };
const HEAD = 'M58 190V158C34 140 24 112 28 82C32 40 66 12 106 12C146 12 168 40 170 74L184 106C186 112 182 115 174 115V134C174 150 165 157 150 156L132 155V190Z';
const head = P => grp(slab(HEAD, 1.7, P.a, .32), tag('chip', at(grp(rot(cyl(.34, .1, P.b), Math.PI / 2), rot(cyl(.16, .14, P.c, 0, 0, .02), Math.PI / 2)), .28, 3.1, .86)));
const bubble = P => grp(slab('M30 26H170C180 26 186 32 186 42V130C186 140 180 146 170 146H96L56 184V146H30C20 146 14 140 14 130V42C14 32 20 26 30 26Z', .8, P.a, .12));
const cross = P => grp(tag('x1', rot(box(.95, 4.7, .7, P.a, 0, 2.05, 0), 0, 0, .66)), tag('x2', rot(box(.34, 4.7, .55, P.b, 0, 2.05, 0), 0, 0, -.66)));
const tunnel = P => rot(grp(tag('cut', at(grp(mesh(new T.TorusGeometry(1.75, .24, 14, 48), P.a), [0, 1, 2, 3, 4, 5, 6, 7].map(i => box(.22, .22, .2, P.d, Math.cos(i * Math.PI / 4) * 1.75, Math.sin(i * Math.PI / 4) * 1.75, .22))), 0, 1.95, .75)), tag('tube', at(mesh(new T.CylinderGeometry(1.75, 1.75, 2.6, 48, 1, true), new T.MeshToonMaterial({ color: 0x8c8c8c, gradientMap: ramp, side: T.DoubleSide })), 0, 1.95, -.55).rotateX(Math.PI / 2)), tag('road', box(2.7, .12, 2.7, P.b, 0, .82, -.45)), tag('car', at(rot(auto(P, 'sedan'), 0, -Math.PI / 2), 0, .88, .1, .42))), 0, -.55);

export const MODELS = {
  spacex: P => grp(ball(1.55, P.c, 0, 1.5, 0, 32), [[.5, 2.5, 1.12, .3], [-.75, 1.7, 1.2, .24], [.35, .9, 1.38, .2]].map(([x, y, z, r]) => { const o = cyl(r, .1, P.a, x, y, z); o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(x, y - 1.5, z).normalize()); return o; }), tag('rk', at(falcon1(P), 0, 2.98, 0, .42)), rot(at(grp(tag('ring', grp(mesh(new T.TorusGeometry(2.05, .035, 8, 64), P.a), ball(.12, P.a, 2.05, 0, 0)))), 0, 1.5), 1.25, .3)),
  tesla: P => auto(P, 'sport'),
  falcon: P => grp(tag('rk', grp(falcon1(P), burn(.2, 1.5)))),
  supercharger: P => grp(slab(['M66 190V34C66 18 78 10 94 10C110 10 122 18 122 34V190H106V44C106 32 100 28 94 28C88 28 82 32 82 44V190Z'], .7, P.b, .06), tag('bar', box(.34, 2.9, .5, P.c, -.13, 1.6, 0)), box(1.7, .14, 1.1, P.a, -.13, .07), new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[.45, 2.7, 0], [1.1, 2.6, 0], [1.35, 1.5, .1], [1.1, .6, .2], [.75, .9, .3], [.7, 1.5, .36]].map(p => new T.Vector3(...p))), 40, .07, 10), P.a), box(.2, .5, .24, P.a, .7, 1.7, .36)),
  openai: P => { const N = [[-1.7, 3.1, 0], [-1.7, 2, .5], [-1.7, .9, 0], [0, 3.6, -.3], [0, 2.55, .5], [0, 1.5, -.4], [0, .5, .4], [1.7, 2.6, 0], [1.7, 1.5, .2]], g = N.map((n, i) => tag('n' + i, ball(.27, i > 6 ? P.c : P.a, ...n))), links = []; [[0, 1, 2], [3, 4, 5, 6], [7, 8]].reduce((a, b) => { a.forEach(i => b.forEach(j => links.push(rod(N[i], N[j], .03, P.d)))); return b; }); return grp(g, tag('links', grp(links))); },
  landing: P => grp(tag('rk', grp(falcon9(P), burn(.24, 2.2, .3)))),
  'crew-dragon': P => grp(lathe([[.001, .45], [1.3, .45], [1.38, .62], [1.3, .8], [.72, 2.6], [.5, 2.85], [.001, 2.9]], P.b), cyl(1.36, .3, P.a, 0, .58), [-.42, .42].map(a => rot(at(box(.42, .5, .1, P.a), Math.sin(a) * 1.06, 1.75, Math.cos(a) * 1.02), -.3, a)), legs(P, 4, 1, .5, 1.35), cyl(.5, .12, P.c, 0, 2.9, 0, .42)),
  starlink: P => grp(tag('sat', at(grp(box(.85, 1.1, .7, P.a), [-1, 1].map(s => tag('w' + s, grp(rod([0, 0, 0], [s * .8, 0, 0], .05, P.d), [0, 1, 2].map(i => box(.6, 1.15, .05, i % 2 ? P.d : P.a, s * (.98 + i * .66), 0))))), cyl(.24, .3, P.c, 0, -.68, 0, .06)), 0, 3.05, 0, .92).rotateZ(.16)), at(grp(tag('dish', rot(lathe([[.001, 0], [.35, .04], [.7, .2], [.95, .45], [.9, .47], [.66, .26], [.001, .1]], P.b), .25, 0, .35)), rod([0, 0, 0], [0, -.65, 0], .07, P.a), cyl(.5, .1, P.a, 0, -.68)), 0, .75)),
  boring: P => grp(tunnel(P)), 'solar-roof': P => grp(house(P)),
  x: cross,
  xai: P => grp([-1, 0, 1].map(i => tag('r' + (i + 1), grp(box(1.05, 3.5, 1.3, P.a, i * 1.25, 1.75), [0, 1, 2, 3, 4, 5].map(k => [box(.82, .32, .06, P.d, i * 1.25, .5 + k * .52, .66), box(.1, .1, .05, (i + k) % 3 ? P.b : P.c, i * 1.25 + .28, .5 + k * .52, .7)]))))),
  grok: P => grp(bubble(P), [62, 100, 138].map((x, i) => tag('d' + i, rot(cyl(.23, .9, P.b, (x - 100) * S, 2.3, 0), Math.PI / 2)))),
  cybertruck: P => auto(P, 'truck', { belt: 124, taper: .34, tail: 192 }),
  neuralink: head,
  'grok-bot': P => grp(at(bubble(P), 0, -.3), tag('eyes', at(grp([66, 134].map(x => box(.42, .7, .9, P.b, (x - 100) * S, 0, 0))), 0, 2)), rod([0, 3.2, 0], [0, 3.8, 0], .06, P.d), tag('tip', ball(.2, P.c, 0, 3.95))),
  cybercab: P => auto(P, 'cab', { taper: .36, tail: 191 }),
  starship: P => grp(tag('boost', grp(booster(P), burn(.36, 2.4))), tag('ship', at(ship(P), 0, 2.5))),
  'flying-car': P => grp(at(auto(P, 'sport'), 0, 1.5).rotateZ(.1), tag('jets', at(grp([[-1.1, .7], [-1.1, -.7], [1.15, .7], [1.15, -.7]].map(([x, z]) => rot(at(mesh(new T.ConeGeometry(.2, 1.25, 20), P.c), x, -.62 + x * .1, z), Math.PI))), 0, 1.6))),
  optimus: P => grp(box(.62, .74, .6, P.b, 0, 3.72), box(.5, .32, .06, P.a, 0, 3.74, .3), cyl(.13, .2, P.d, 0, 3.25), slab('M62 65H138L124 112H76Z', .72, P.a, .08), cyl(.3, .22, P.d, 0, 1.62), [-1, 1].map(s => [tag(s > 0 ? 'arm' : 'arm2', at(grp(ball(.24, P.d, 0, 0), box(.28, .85, .32, P.b, s * .06, -.53), ball(.15, P.d, s * .06, -1.05), box(.24, .75, .28, P.a, s * .06, -1.45, .06), box(.2, .22, .26, P.d, s * .06, -1.93, .08)), s * .98, 2.85)), box(.42, .72, .46, P.b, s * .3, 1.12), ball(.17, P.d, s * .3, .72), box(.34, .6, .4, P.a, s * .3, .36), box(.4, .12, .66, P.d, s * .3, .06, .1)])),
  'double-catch': P => grp(at(grp(lattice(P, 4.7, .42)), -1.35, 0), [2.95, 3.05].map((y, i) => tag('a' + i, at(grp(box(1.9, .14, .14, P.d, .95)), -1.05, y, i ? .5 : -.5))), tag('rk', at(grp(booster(P), at(ship(P), 0, 2.5), burn(.36, 2.2)), .75, .9, 0, .82))),
  // setbacks
  'falcon1-failures': P => grp(tag('k0', rot(at(falcon1(P), -1.6, .1, .3, .72), 0, 0, .5)), tag('k1', rot(at(falcon1(P), .75, 2.5, -.2, .72), 0, 0, 2.55)), tag('k2', rot(at(falcon1(P), 1.75, .16, .7, .72), 0, .4, 1.5)), chips(P, [[-.6, .2, .8, .16], [.2, .16, .9, .22], [.7, .3, .5, .14], [-.2, .9, .2, .12]])),
  'brink-2008': P => grp(cyl(1.15, .2, P.b, 0, .1), cyl(1.15, .2, P.b, 0, 4.1), [0, 1, 2].map(i => { const a = i * 2.1 + .5; return rod([Math.cos(a) * 1, .1, Math.sin(a) * 1], [Math.cos(a) * 1, 4.1, Math.sin(a) * 1], .055, P.b); }), lathe(smooth([[.85, .2], [.84, .8], [.6, 1.5], [.12, 2.02], [.12, 2.18], [.6, 2.7], [.84, 3.4], [.85, 4]]), mats.glass), tag('pile', mesh(new T.ConeGeometry(.76, .95, 32), P.c, 0, .68)), mesh(new T.SphereGeometry(.13, 12, 8), P.c, 0, 2.2), cyl(.022, 1, P.c, 0, 1.6), tag('left', mesh(new T.ConeGeometry(.5, .8, 32), P.c, 0, 2.7).rotateX(Math.PI))),
  crs7: P => grp(lathe([[.001, 0], [.34, 0], [.34, 1.75], [.001, 1.5]], P.a), tag('top', rot(at(grp(lathe([[.001, 0], [.34, .2], [.34, 1], ...nose(.34, 1, .8)], P.a)), .75, 2.5, 0), 0, 0, -.6)), chips(P, [[-.6, 2.1, .3, .24], [.15, 2.3, .4, .3], [-.3, 2.8, -.2, .18], [-1, 2.8, .2, .16], [.6, 1.9, .5, .15], [1.2, 1.7, .1, .2], [-.9, 1.5, .5, .14]])),
  amos6: P => grp([[0, .75, 0, .95], [-.95, .6, .2, .75], [.9, .55, .3, .7], [-.4, 1.5, 0, .7], [.45, 1.6, -.1, .62], [0, 2.25, 0, .48], [-1.5, .35, .3, .42], [1.5, .3, 0, .4]].map(([x, y, z, r], i) => tag('c' + i, mesh(new T.IcosahedronGeometry(r, 1), i % 3 === 2 ? P.d : P.a, x - .4, y, z))), at(grp(lattice(P, 4.3, .26)), 1.55, 0, -.5), chips(P, [[-1.4, 2.4, 0, .16], [.7, 2.9, .2, .18], [-.6, 3.1, 0, .13]])),
  'production-hell': P => grp(at(auto(P, 'sedan', { bare: 1 }), 0, .1), box(.6, .5, 1.6, P.b, 0, .25), box(4.6, .12, 2.6, P.d, 0, .02), tag('arm', at(grp(cyl(.3, .5, P.b, 0, .25), rod([0, .4, 0], [-.35, 2.6, 0], .15, P.a), ball(.24, P.b, -.35, 2.65), rod([-.35, 2.65, 0], [1.5, 3.05, .4], .12, P.a), ball(.18, P.b, 1.5, 3.05, .4), rod([1.5, 3.05, .4], [1.65, 2.35, .4], .09, P.a), box(.4, .1, .2, P.b, 1.65, 2.3, .4)), -1.7, 0, -1.2))),
  'starship-first': P => grp(tag('rk', rot(at(grp(booster(P), at(ship(P), 0, 2.5)), -1.1, 1, 0, .74), 0, 0, -1.05)), chips(P, [[-1.4, .2, .7, .3], [-.8, .3, .8, .22], [-1.8, .9, .2, .2], [-.3, .15, .9, .26], [.6, .2, .8, .2], [-1.6, 1.7, 0, .15]]), mesh(new T.TorusGeometry(1, .16, 6, 9), P.d, -1, .1).rotateX(Math.PI / 2)),
  'twitter-value': P => grp(tag('fall', rot(at(cross(P), .3, .15), 0, 0, -.42)), chips(P, [[-1.2, .15, .5, .24], [1.3, .18, .5, .28], [.4, .12, .8, .18]])),
  'neuralink-threads': P => grp(head(P), tag('threads', grp([0, 1, 2, 3, 4].map(i => new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[.28, 3, .95], [.05 + i * .14, 2.6, 1.15], [-.2 + i * .25, 2.1, 1.05 + i * .05], [-.35 + i * .33, 1.6 - (i % 2) * .3, 1.35]].map(p => new T.Vector3(...p))), 20, .03, 6), P.c))))),
  'grok-harm': P => grp(rot(at(grp(bubble(P)), .1, -.2), 0, 0, -.16), box(.36, 1.3, .95, P.c, .25, 2.55), box(.36, .34, .95, P.c, .1, 1.5)),
  'openai-verdict': P => grp(tag('gavel', rot(at(grp(rot(cyl(.55, 1.6, P.a), 0, 0, Math.PI / 2), [-.85, .85].map(x => rot(cyl(.65, .24, P.b, x), 0, 0, Math.PI / 2)), rod([0, 0, 0], [0, 0, 2.6], .13, P.d)), -.2, 1.75, -.7), .25, .35, -.35)), cyl(1.15, .3, P.a, -.3, .15), cyl(.95, .2, P.b, -.3, .4)),
  'solar-roof-end': P => grp(house(P, 5), [[1.5, .1, 1.7, .2], [.6, .07, 1.9, 1], [-1.6, .12, 1.7, 2]].map(([x, y, z, r], i) => tag('f' + i, rot(box(.76, .07, .5, P.a, x, y, z), .06, r)))),
  'cybertruck-end': P => grp(tag('truck', rot(at(face(grp(slab(BODY.truck[0], 2, P.a, .1, [(190 - 124) * S, .34]), slab(BODY.truck[1], 2.06, P.b, 0, [(190 - 124) * S, .34]), wheels(P, [155]))), 0, .1), 0, 0, -.13)), tag('wheel', rot(at(cyl(.4, .34, P.b), 1.9, .2, 1.2), .15)), chips(P, [[.9, .15, 1.4, .16], [.5, .1, 1.5, .12], [1.2, .1, 1.7, .1]]))
};

export function falconOne() { const g = grp(falcon1({ a: mats.pale, b: mats.ink, c: mats.red, d: mats.mid }), burn(.2, 1.5)); g.traverse(o => { if (o.isMesh) o.castShadow = true; }); return g; }

// A small simple figure of Musk riding a Starship. It flies along +x. userData holds the parts that move.
export function rider() {
  const P = { a: mats.pale, b: mats.ink, c: mats.red, d: mats.mid }, skin = toon(0xd9d9d9), rocket = grp(ship(P)); rocket.rotation.set(0, Math.PI / 2 - .3, -Math.PI / 2, 'ZYX');
  const flame = grp(rot(mesh(new T.ConeGeometry(.3, 1.5, 20), mats.red, -.75), 0, 0, Math.PI / 2), rot(mesh(new T.ConeGeometry(.15, .85, 16), mats.pale, -.42), 0, 0, Math.PI / 2));
  const arm = s => { const g = grp(rod([0, 0, 0], [.3, -.06, s * .06], .085, mats.black), rod([.3, -.06, s * .06], [.6, .1, s * .02], .07, mats.black), ball(.09, skin, .66, .13, s * .02)); g.position.set(.02, .74, s * .26); return g; };
  const L = arm(1), R = arm(-1), head = grp(ball(.25, skin, 0, .27, 0), rot(mesh(new T.SphereGeometry(.28, 24, 12, 0, Math.PI * 2, 0, Math.PI * .5), mats.black, -.02, .3, 0), 0, 0, .55), box(.07, .07, .09, skin, .25, .25), cyl(.09, .16, skin, 0, .02)); head.position.set(.02, .92, 0);
  const man = grp(at(mesh(new T.CapsuleGeometry(.23, .42, 6, 16), mats.black), 0, .5), head, L, R, [-1, 1].map(s => [rod([0, .16, s * .16], [.42, .12, s * .42], .12, mats.ink), rod([.42, .12, s * .42], [.36, -.42, s * .46], .1, mats.ink), box(.3, .12, .17, mats.black, .42, -.5, s * .46)]));
  man.position.set(1.05, .36, 0); man.scale.setScalar(1.12);
  const g = grp(rocket, man), solids = []; g.traverse(o => o.isMesh && solids.push(o)); solids.forEach(o => { o.castShadow = true; o.add(new T.Mesh(o.geometry, hull)); });
  const body = grp(g, flame); body.position.x = -1.2; const out = grp(body); out.userData = { flame, L, R, man }; return out;
}

// ink outline drawn by a slightly inflated shell seen from the inside
const hull = new T.ShaderMaterial({ uniforms: { ink: { value: new T.Color(0x0d0d0d) } }, side: T.BackSide, vertexShader: 'void main(){vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);p.xyz+=n*.028;gl_Position=projectionMatrix*p;}', fragmentShader: 'uniform vec3 ink;void main(){gl_FragColor=vec4(ink,1.);\n#include <colorspace_fragment>\n}' });
const line = new T.LineBasicMaterial({ color: 0x3d3d3d }), blank = new T.MeshBasicMaterial({ color: 0xffffff, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
// the window that broke at the 2019 unveiling: a small star of lines
const crack = () => { const v = []; for (let i = 0; i < 9; i++) { const a = i * .7 + .2, r = .15 + (i * 7 % 5) * .035, q = [Math.cos(a) * r * .5, Math.sin(a) * r * .45, 0], e = [Math.cos(a + .25) * r * 1.5, Math.sin(a + .25) * r * .85, 0]; v.push([[0, 0, 0], q], [q, e]); } return at(grp(v.map(([p, q]) => rod(p, q, .012, mats.black))), .1, 1.73, .98, 1.25); };
// shades that must stand out from the background, for a light or a dark page
export function shade(light) {
  mats.ink.color.set(light ? 0x5c5c5c : 0x8f8f8f); mats.mid.color.set(light ? 0x8c8c8c : 0xb4b4b4); mats.black.color.set(light ? 0x191919 : 0x454545); mats.line.color.set(light ? 0x191919 : 0xd6d6d6);
  line.color.set(light ? 0x3d3d3d : 0xc4c4c4); blank.color.set(light ? 0xffffff : 0x333333); hull.uniforms.ink.value.set(light ? 0x0d0d0d : 0xe6e6e6);
}
export function build(m) {
  const P = m.kind === 'failure' ? FAIL : LIVE, g = (MODELS[m.kind === 'idea' ? m.relatedTo : m.id] || MODELS[m.relatedTo])(P);
  const solids = []; g.traverse(o => o.isMesh && solids.push(o));
  // an idea is only a drawing: white faces and ink edges
  solids.forEach(o => { if (m.kind === 'idea') { o.material = blank; o.add(new T.LineSegments(new T.EdgesGeometry(o.geometry, 32), line), new T.Mesh(o.geometry, hull)); } else { o.castShadow = o.material !== mats.glass; o.receiveShadow = true; } });
  if (m.id === 'idea-cybertruck') g.add(tag('ball', ball(.16, mats.black, .9, .16, 1.45)), tag('crack', crack()));
  const out = new T.Group(); g.name = 'all'; g.rotation.y += -.42; out.add(g); out.scale.setScalar([.62, .72, .86, 1][m.imp]); return out;
}
