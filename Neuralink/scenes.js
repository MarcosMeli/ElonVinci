// One small stage per entry. Every scene is a pure function of time: pose(t) puts each part where it belongs,
// cam(t) says what to look at: [x, y, height, width] in the stage's own units.
// Most scenes move between three sizes: the room, the skull, and the threads inside the brain. dive() goes from one to the next.
import * as T from 'three';
import { words, mesh, box, cyl, ball, ring, rot, at, grp, rod, tube, bake, random, clamp, span, ease, out, inn, lerp, key, keys, path } from '../shared/kit.js';
import { stage, cord } from '../shared/stage.js';
import { burst } from '../shared/effects.js';
import { mats, see, shadowed, brain, onBrain, AREAS, area, lights, neuron, slice, threads, wave, CUT, person, pig, monkey, rat, SIGNAL, GOLD } from './body.js';
import { coin, board2019, plug, needle, film, robot, arm7, screen, pane, live, cursor, grid, typed, wrap, label, plate, rbox, ink } from './hardware.js';
import { LAND } from './land.js';

const AMBER = '#ffb300', GREY = '#8a8a8a', RED = '#e4002b';
const tag = (s, x, y, h = .32, c = GREY, z = 0) => at(label(s, h, c), x, y, z);
const sign = (s, x, y, h = .32, z = 0) => at(plate(s, h), x, y, z);
const pulse = (t, a, b, c, d) => span(t, a, b) * (1 - span(t, c, d));
const floor = (x, w, d = 2.8) => box(w, .06, d, mats.mid, x, .03, 0);
// from the point fa of layer a into layer b, which grows out of that point until it fills the stage
function dive(q, a, b, fa, fb = [0, 3.4, 0], K = 8) {
  const C = [0, 3.4, 0], go = (o, s, f) => { o.scale.setScalar(s); o.position.set(...f.map((v, i) => lerp(fa[i] || 0, C[i], q) - (v || 0) * s)); };
  see(a, q < .52); see(b, q >= .52); go(a, K ** q, fa); go(b, K ** (q - 1), fb);
}
const layers = (s, n = 2) => Array.from({ length: n }, () => s.add(new T.Group()));
const COIN = 1.5, SEAT = CUT.skull + CUT.bone + .3 - 1.17; // the implant's size in a slice, and its height when it is flush with the skin
const implant = (o = {}) => { const g = coin(o); g.scale.setScalar(COIN); return g; };
const sit = (g, y = 0) => { g.position.set(0, SEAT + y, 0); };
// a wave that travels along a path of points, for signals going from a head to a machine
function signal(s, pts, n = 14) { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), d = Array.from({ length: n }, () => s.add(ball(.055, mats.signal, 0, 0, 0, 8))); return (t, on = 1) => d.forEach((o, i) => { const u = (t * .7 + i / n) % 1; o.position.copy(c.getPoint(u)); o.scale.setScalar(Math.max(.001, on * (.5 + .8 * Math.sin(u * Math.PI)))); }); }
// rows of small dots on a screen, one per spike. set(t, i => 0 to 1): how strongly each row fires
function raster(w, h, rows = 14, cols = 46, seed = 6) {
  const r = random(seed), o = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: SIGNAL }), rows * cols), M = new T.Matrix4(), own = Array.from({ length: 997 }, r); o.position.z = .02; o.frustumCulled = false;
  o.userData.set = (t, f) => { const step = t * 14, base = Math.floor(step); for (let i = 0; i < rows; i++) for (let k = 0; k < cols; k++) { const n = base - k, x = w / 2 - (k + step % 1) / cols * w, on = n >= 0 && own[(n * 31 + i * 113) % 997] < f(n / 14, i); M.makeScale(on ? w / cols * .55 : 0, on ? h / rows * .62 : 0, 1).setPosition(x, h / 2 - (i + .5) / rows * h, 0); o.setMatrixAt(i * cols + k, M); } o.instanceMatrix.needsUpdate = true; }; o.userData.set(0, () => 0); return o;
}
const meter = (h = .7) => live(h, { wide: 7 });
const thr = (on, of, note) => ({ on, of, note });

// ---------------------------------------------------------------- 1, 2016: one cell fires, then a brain
function founded() {
  const s = stage(6, 6), [cell, all] = layers(s), m = mats.brainCell.clone(), n = neuron(3, m); m.emissive.set(SIGNAL); n.scale.setScalar(1.75); n.position.set(0, 3.6, 0); const more = [[-3.3, 2.6, -1.6, 1.1, 2], [3.2, 3.9, -1.8, 1.2, 5]].map(([x, y, z, k, i]) => { const c = m.clone(), o = neuron(i, c); o.scale.setScalar(k); o.position.set(x, y, z); cell.add(o); return c; }); cell.add(n);
  const run = ball(.1, mats.signal, 0, 0, 0), b = brain(2.35), l = lights(260, 2.35); run.userData.go = t => { const y = lerp(3.4, -.2, span(t, 1.4, 2.4)); run.position.set(.05, y, .1); see(run, t > 1.4 && t < 2.4); }; cell.add(run); const turn = grp(b, l); turn.position.y = 3.6; all.add(turn);
  s.dur = 8; s.pose = t => { m.emissiveIntensity = pulse(t, .9, 1.2, 1.7, 2.4); more.forEach((c, i) => { c.emissiveIntensity = pulse(t, 2 + i * .3, 2.2 + i * .3, 2.6, 3.1); }); run.userData.go(t); dive(1 - ease(span(t, 2.8, 4.8)), all, cell, [-.3, 5.2, 1.2]); l.userData.set(t, span(t, 4.2, 6.6) * 3); turn.rotation.y = -.35 + .5 * ease(span(t, 4, 8)); };
  s.cam = () => [0, 3.5, 6.8, 8]; s.rest = 8; return s;
}

// ---------------------------------------------------------------- 2, 2019: the needle hooks a thread, then the rat it was made for
function sewing() {
  const s = stage(6.4, 6.4), [near, room] = layers(s), slab = slice({ w: 4.4, dura: 'none' }); slab.userData.skull.visible = slab.userData.scalp.visible = false; const n = needle(5.4), f = film(9); n.scale.setScalar(1.7); f.scale.setScalar(1.7); near.add(slab, n, f); near.add(tube([[.75, wave(.75) + .05, -1.5], [.45, wave(.45) + .06, -.5], [.62, wave(.62) + .06, .3], [.5, wave(.5) + .05, 1.02], [.56, wave(.5) - 1, 1.04], [.45, .2, 1.04]], .1, mats.vessel, .5)); const no = sign('blood vessel', 1.85, 3.5, .24, 1); near.add(no);
  const r = robot(2019), an = rat(), bd = board2019(), us = plug(), sc = screen(3, 1.9, { stand: .9 }), ra = raster(2.7, 1.6, 16); r.scale.setScalar(1.05); r.position.set(-2.5, 0, -.6); an.scale.setScalar(.8); an.position.set(-2.7, .3, .3); bd.scale.setScalar(.8); bd.position.set(1.6, .1, 1); us.scale.setScalar(.8); sc.add(ra); sc.position.set(2.9, 2.2, -.9); room.add(r, an, bd, us, sc, floor(0, 11), tag('1,500 electrodes', 2.9, 3.6, .3, GREY, -.9));
  s.dur = 11; s.pose = t => {
    const x = key(t, [1.6, 1.5], [2.6, .5], [3.2, -.35]), y = keys(t, [0, 4.4], [1.4, 3.6], [3.2, 3.6], [4.4, 1.2], [4.7, 1.2], [5.8, 5])[0], loose = t > 4.6, fx = t < 1.4 ? 1.5 : x; n.position.set(t < 1.4 ? lerp(2.6, 1.5, ease(span(t, .3, 1.4))) : x, y, .75); f.position.set(loose ? -.35 : fx, loose ? 1.2 : Math.min(y, 3.6), .72); f.userData.fire(t, span(t, 5, 5.6)); slab.userData.fire(t, span(t, 5, 5.6)); see(no, t > 1.7 && t < 3.6);
    dive(1 - ease(span(t, 6, 7.4)), room, near, [-2.35, 1.35, .3]); r.userData.move(.45, 1.35 + .35 * Math.max(0, Math.sin(t * 5)), .6); us.position.set(lerp(4.8, 2.62, ease(span(t, 7.8, 8.6))), .21, .96); ra.userData.set(Math.max(0, t - 8.6), (_, i) => .1 + .3 * (i % 3 === 0)); };
  s.cam = t => keys(t, [0, .2, 3.1, 4.6, 5.6], [6, .2, 3.1, 4.6, 5.6], [7.6, .1, 2.9, 7.2, 11.6]); s.rest = 11; return s;
}

// ---------------------------------------------------------------- 3, 2020: the pig's snout
function gertrude() {
  const s = stage(6.4, 6.4), p = pig(), sc = screen(3.8, 2.4, { stand: 1.5 }), ra = raster(3.4, 1.7, 16), big = coin({ v: '0.9' }); p.position.set(-3.2, .06, 0); p.scale.setScalar(1.1); sc.position.set(2.6, 3.1, -1); ra.position.y = .2; const wave1 = Array.from({ length: 44 }, (_, i) => { const o = pane(.05, 1, ink.hit, -1.65 + i * .077, -.92, .02); sc.add(o); return o; }); sc.add(ra); s.add(p, sc, floor(0, 12), bake(grp(box(1.3, .4, 1, mats.ink, .05, .2, 0), Array.from({ length: 22 }, (_, i) => rod([-.5 + (i * 7 % 10) * .1, .4, -.4 + (i % 5) * .18], [-.4 + (i * 3 % 10) * .1, .62, -.35 + (i * 3 % 5) * .18], .025, mats.banana, 5)), [0, 1, 2, 3].map(i => rod([-5.8 + i * 1.6, 0, -1.4], [-5.8 + i * 1.6, 1.7, -1.4], .05, mats.mid)), [.7, 1.5].map(y => rod([-6, y, -1.4], [-.7, y, -1.4], .05, mats.mid)))));
  big.position.set(.5, 4.9, .6); big.rotation.x = .9; s.add(big, tag('23 × 8 mm', .5, 6.25, .3)); const touch = t => t < 1.4 || t > 7.6 ? 0 : Math.max(0, Math.sin((t - 1.4) * 2.6)) ** .6;
  s.dur = 9; s.pose = t => { const d = touch(t); p.userData.head.rotation.z = -.5 * d - .1; p.userData.head.position.y = 1.65 - .35 * d; ra.userData.set(t, (n, i) => .05 + touch(n) * (i % 4 ? .75 : .2)); wave1.forEach((o, i) => { o.scale.y = .03 + .3 * touch(t - (43 - i) * .03) * Math.abs(Math.sin(i * 1.7 + 2)); }); big.rotation.y = t * .5; };
  s.cam = t => keys(t, [0, -2.6, 2.3, 5.2, 6], [2.4, -.4, 3.2, 7, 11.6]); s.rest = 2; return s;
}

// ---------------------------------------------------------------- 4, 2021: Pong without a joystick
function pong() {
  const s = stage(6.4, 6.4), m = monkey(), sc = screen(5, 3.4, { stand: 1 }), W = 4.7, H = 3.1, bat = pane(.12, .8, ink.white, -W / 2 + .2, 0, .02), foe = pane(.12, .8, ink.dim, W / 2 - .2, 0, .02), bl = pane(.16, .16, ink.hit, 0, 0, .03), stick = grp(bake(grp(rbox(.5, .22, .5, .06, mats.rubber), cyl(.1, .1, mats.dark, 0, .14, 0)))), knob = grp(rod([0, .15, 0], [0, .62, 0], .04, mats.steel), ball(.13, mats.line, 0, .7, 0)); stick.add(shadowed(knob)); stick.position.set(-2.45, .95, .4);
  sc.position.set(2.2, 3, -.9); sc.add(bat, foe, bl, grp(Array.from({ length: 9 }, (_, i) => pane(.04, .2, ink.line, 0, -1.4 + i * .35, .01)))); m.position.set(-3.7, .06, 0); const lead = cord(s, .035), sig = signal(s, [[-3.6, 3.2, 0], [-2.4, 4.3, 0], [-1, 4.4, -.4], [-.4, 3.4, -.8]]); s.add(m, sc, stick, floor(0, 12), box(.5, .84, .5, mats.mid, -2.45, .42, .4), tube([[-3, 4.6, .1], [-3, 3.6, .1], [-3.05, 2.75, .1], [-3.2, 2.52, .05]], .035, mats.steel, .6));
  const beat = 1.25, hit = i => 1.15 * Math.sin(i * 2.4 + .6), end = plug(); end.scale.setScalar(.3); s.add(end); see(end, false);
  s.dur = 10; s.pose = t => { const k = t / beat, i = Math.floor(k), q = k - i, l = i % 2 === 0, x = lerp(l ? -1 : 1, l ? 1 : -1, q) * (W / 2 - .33); bl.position.set(x, lerp(hit(i), hit(i + 1), q), .03); const y = l ? lerp(hit(i), hit(i + 2), ease(q)) : hit(i + 1), y2 = l ? hit(i + 1) : lerp(hit(i), hit(i + 2), ease(q)); bat.position.y = y; foe.position.y = y2;
    const off = t > 4, d = inn(span(t, 4, 4.7)); knob.rotation.x = off ? 0 : -y * .35; m.userData.arm.rotation.z = off ? -.55 * ease(span(t, 4.7, 5.6)) : y * .06; lead([-2.2, .95, .4], [lerp(-.2, -1.6, d), lerp(1.6, .12, d), lerp(-.8, .7, d)]); sig(t, span(t, 4.6, 5.2)); };
  s.cam = t => keys(t, [0, -.2, 2.9, 7, 11.4], [3.4, -.2, 2.9, 7, 11.4], [4.2, -2, 1.9, 4.6, 6], [5, -2, 1.9, 4.6, 6], [6.2, -.2, 2.9, 7, 11.4]); s.rest = 7; return s;
}

// ---------------------------------------------------------------- 5 and 9: the four worries about the device, and their answers
const WORRY = [['coil', 'overheating'], ['battery', 'lithium battery'], ['pan', 'taking it out again'], ['foot', 'threads that wander']];
function worries(yes) {
  const s = stage(6, 6), c = coin(), th = threads({ n: 64, from: [0, -.05, 0], z: [-.35, .35], wide: .8, depth: .7, top: () => -.55 }), g = grp(c, th), k = 1.5; g.scale.setScalar(k); g.position.set(-1.7, 2.1, 0); s.add(g); const red = mats.case.clone(); red.color.set(0xff8a7a); red.emissive.set(0xe4002b); red.emissiveIntensity = .5;
  const rows = WORRY.map(([n, w], i) => { const a = yes ? tag(w, 0, 0, .42, RED) : sign(w, 0, 0, .42), b = tag(w, 0, 0, .42, GREY), W = b.geometry.parameters.width; [a, b].forEach(o => o.position.set(1.4 + W / 2, 5.2 - i * 1.05, .4)); const strike = box(W, .05, .02, mats.line, 1.4 + W / 2, 5.2 - i * 1.05, .45); s.add(a, b, strike); return { n, a, b, strike, W, wire: cord(s, .014), glow: c.userData.parts[n].children.map(o => [o, o.material]) }; });
  const stamp = yes ? tag('Approved', 2.6, .95, .95, AMBER, 1) : sign('Rejected', 2.9, .95, .85, 1); s.add(stamp);
  s.dur = yes ? 8 : 8.4; s.pose = t => { const q = yes ? 1 - ease(span(t, 4.8, 6.2)) : ease(span(t, .5, 2)); c.userData.open(q); g.rotation.set(.32, .3 + t * .12, 0);
    rows.forEach((r, i) => { const on = yes ? true : t > 2.2 + i * 1.05, done = yes && t > .9 + i * .95; see(r.a, on && !done); see(r.b, done); see(r.strike, done); const u = ease(span(t, .9 + i * .95, 1.4 + i * .95)); r.strike.scale.x = Math.max(.001, u); r.strike.position.x = 1.4 + r.W * u / 2; const hot = yes ? !done : t > 2.2 + i * 1.05 && t < 3.25 + i * 1.05 || (t > 6.4); r.glow.forEach(([o, m]) => { o.material = hot ? red : m; }); const py = 2.1 + k * c.userData.parts[r.n].position.y; r.wire([on && q > .5 ? -.2 : 9e3, py, .3], [on && q > .5 ? 1.25 : 9e3 + .01, 5.2 - i * 1.05, .4]); });
    th.userData.set(t, () => [1, 0, yes ? span(t, 6, 6.6) : .8], !yes && t > 5.35 && t < 6.4 ? .06 * Math.sin(t * 20) : 0); const z = yes ? 6.4 : 6.9; see(stamp, t > z); stamp.scale.setScalar(1 + .5 * (1 - out(span(t, z, z + .3)))); };
  s.cam = () => [.3, 3.3, 6.9, 9.4]; s.rest = yes ? 8 : 8.4; return s;
}

// ---------------------------------------------------------------- 6: eight lights go out
function eight() {
  const s = stage(6.6, 6.6), why = [['planned', 0], ['planned', 0], ['loose hardware', 1], ['surgical glue', 1], ['infection', 2], ['infection', 2], ['infection', 2], ['infection', 2]], xs = why.map((_, i) => (i - 3.5) * 1.32 + [-.25, 0, .25][why[i][1]]);
  const lamps = why.map((_, i) => { const glass = new T.MeshStandardMaterial({ color: 0xfff2d8, emissive: 0xffc878, emissiveIntensity: 1, roughness: .3 }), b = grp(ball(.34, glass, 0, 0, 0, 24), cyl(.15, .28, mats.steel, 0, -.42, 0), cyl(.05, 1.7, mats.dull, 0, -1.35, 0), cyl(.34, .08, mats.dark, 0, -2.2, 0)); b.position.set(xs[i], 2.3, 0); s.add(shadowed(b)); return glass; });
  const text = [['2 as planned', (xs[0] + xs[1]) / 2, 0], ['loose hardware', xs[2] - .06, 2], ['surgical glue', xs[3] + .12, 3], ['4 suspected infections', (xs[4] + xs[7]) / 2, 4]].map(([w, x, i]) => { const o = sign(w, x, i === 3 ? 3.6 : 3.1, .27); s.add(o); return [o, i]; }), cold = new T.Color(0x55565a), warm = new T.Color(0xfff2d8);
  const when = i => 1 + i * .8; s.dur = 8.6; s.pose = t => { lamps.forEach((m, i) => { const q = ease(span(t, when(i), when(i) + .7)); m.emissiveIntensity = 1 - q; m.color.lerpColors(warm, cold, q); }); text.forEach(([o, i]) => see(o, t > when(i))); };
  s.cam = () => [-.5, 2.9, 7, 13]; s.rest = 8.6; return s;
}

// ---------------------------------------------------------------- 7: a keyboard nobody touches
const KEYS = ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM'];
function keyboard(w, y0) { const k = w / 10.4, g = new T.Group(), spots = {}; KEYS.forEach((r, j) => [...r].forEach((c, i) => { const x = (i - (r.length - 1) / 2) * k, y = y0 - j * k; spots[c] = [x, y]; g.add(pane(k * .88, k * .88, ink.key, x, y, .012), at(words(c, { h: k * .5, color: '#f2f2f2', weight: 600 }), x, y, .02)); })); const on = pane(k * .88, k * .88, ink.hit, 0, 0, .016); g.add(on); g.userData = { spots, on }; return g; }
function typing() {
  const s = stage(6.4, 6.4), m = monkey(), sc = screen(6, 3.9, { stand: .8 }), kb = keyboard(5.7, .5), c = cursor(1.1), seq = 'BANANAS'; sc.position.set(1.9, 3.3, -.8); m.position.set(-4, .06, .2); m.userData.arm.rotation.z = -.55; let x = -1.2; const txt = typed([...seq].map(l => { const p = [l, x, 1.35]; x += .4; return p; }), .5); sc.add(kb, c, txt); const sig = signal(s, [[-3.9, 3.2, .2], [-3.1, 4.6, 0], [-1.8, 5, -.4], [-.9, 4.4, -.7]]);
  const six = tag('a person in six months', 1.9, 6.1, .4, AMBER, -.8); s.add(m, sc, six, floor(0, 12)); const step = .85;
  s.dur = 8.4; s.pose = t => { const k = Math.max(0, t - .6) / step, i = Math.min(seq.length - 1, Math.floor(k)), q = ease(clamp((k - i) * 1.3)), a = i ? kb.userData.spots[seq[i - 1]] : [0, 1.3], b = kb.userData.spots[seq[i]]; kb.userData.on.position.set(b[0], b[1], .016); c.position.set(lerp(a[0], b[0], q) + (a === b ? Math.sin(q * 3.1) * .2 : 0), lerp(a[1], b[1], q) - (a === b ? Math.sin(q * 3.1) * .2 : 0), .05); txt.userData.show(k >= seq.length ? 7 : i + (q > .95 ? 1 : 0)); sig(t); see(six, t > 6.9); };
  s.cam = t => keys(t, [0, -.6, 3, 7, 11.6], [1.2, 1.6, 3.4, 5.4, 7.4], [6, 1.6, 3.4, 5.4, 7.4], [7.2, 0, 3.4, 7.4, 11.6]); s.rest = 8.4; return s;
}

// ---------------------------------------------------------------- 8: sixty pigs, twenty-five with the wrong size
function wrongSize() {
  const s = stage(6.4, 6.4), g = new T.CylinderGeometry(.24, .24, .16, 24), white = new T.Color(0xf0f0f0), red = new T.Color(0xe4002b), o = new T.InstancedMesh(g, new T.MeshStandardMaterial({ roughness: .5 }), 96), M = new T.Matrix4(), C = new T.Color(), r = random(12), order = Array.from({ length: 60 }, (_, i) => i).sort(() => r() - .5), bad = new Set(order.slice(0, 25)), rank = new Map(order.map((n, i) => [n, i])); o.castShadow = o.receiveShadow = true; s.add(o); for (let i = 0; i < 96; i++) o.setColorAt(i, white);
  const a = sign('60 pigs', 0, 6, .46), b = sign('25 with a device of the wrong size', 0, 6, .46), c = sign('repeated with 36 sheep', 0, 6, .46), tilt = new T.Quaternion().setFromEuler(new T.Euler(Math.PI / 2, 0, 0)), P = new T.Vector3(), S = new T.Vector3(); s.add(a, b, c, shadowed(box(10.2, 5.1, .1, mats.rubber, 0, 3.05, -.25)));
  s.dur = 9; s.pose = t => { for (let i = 0; i < 60; i++) { const n = rank.get(i), q = bad.has(i) ? span(t, 1.8 + n * .07, 2 + n * .07) : 0, f = inn(span(t, 5 + (i % 12) * .04, 5.9 + (i % 12) * .04)); P.set((i % 12 - 5.5) * .8, 5.1 - (i / 12 | 0) * .95 - f * 6, 0); S.setScalar(f < 1 ? 1 + .35 * q : 0); o.setMatrixAt(i, M.compose(P, tilt, S)); o.setColorAt(i, C.lerpColors(white, red, q)); } for (let i = 0; i < 36; i++) { const q = out(span(t, 6.2 + i * .04, 6.6 + i * .04)); P.set((i % 9 - 4) * .8, 4.9 - (i / 9 | 0) * .95, 0); S.setScalar(q); o.setMatrixAt(60 + i, M.compose(P, tilt, S)); } o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; see(a, t < 1.8); see(b, t >= 1.8 && t < 5); see(c, t > 6.1); };
  s.cam = () => [0, 3.7, 8.2, 11]; s.rest = 4.6; return s;
}

// ---------------------------------------------------------------- 10, 2024: the first person
const bed = () => bake(grp(rbox(6.6, .34, 1.7, .12, mats.pale, .3, 1.62, 0), box(5, .3, .9, mats.mid, .6, 1.3, 0), cyl(.35, 1.2, mats.mid, .6, .6, 0), rbox(2.6, .16, 1.4, .06, mats.mid, .6, .08, 0)));
function screenHand(size = 1) { const sc = screen(3.6, 3.6), g = grid(3.3, 12); sc.add(g); sc.scale.setScalar(size); sc.userData.g = g; return sc; }
function firstHuman() {
  const s = stage(6.6, 6.6), [room, cut] = layers(s), r = robot('r1'), p = person({ lying: true }), sl = slice(), im = implant(), th = threads(), nd = needle(3), plugB = bake(grp(cyl(CUT.hole * .98, .2, mats.bone, 0, .1, 0, CUT.hole * .98, 48), cyl(CUT.hole * .98, CUT.bone - .4, mats.marrow, 0, CUT.bone / 2, 0, CUT.hole * .98, 48), cyl(CUT.hole * .98, .2, mats.bone, 0, CUT.bone - .1, 0, CUT.hole * .98, 48)));
  p.position.set(1.2, 1.75, 0); const b = shadowed(bed()); b.position.x = 1.2; r.position.set(-3.8, 0, -.7); room.add(r, p, b, floor(0, 12)); cut.add(sl, im, th, nd, plugB); nd.scale.setScalar(.7); const sc = screenHand(.78); sc.position.set(4.3, 5, -1.6); room.add(sc); const t0 = 4.6, t1 = 8.6;
  s.dur = 14; s.pose = t => {
    const inq = ease(span(t, 1.4, 2.8)), outq = ease(span(t, 11, 12.2)), q = t < 6 ? inq : 1 - outq; dive(q, room, cut, [-1.1, 2.3, .4], [0, 3.6, 0]); r.userData.move(2.7, lerp(3.2, 2.5, ease(span(t, .4, 1.4))) + 1.6 * outq, .7);
    const lift = ease(span(t, 3, 4)); plugB.position.set(lift * 1.4, CUT.skull + lift * 3.6, 0); see(plugB, lift < 1);
    const n = span(t, t0, t1) * 64; th.userData.set(t, i => [ease(clamp(n - i)), 0, i < n - 1 ? 1 : .5]); const i = Math.min(63, Math.floor(n)), e = th.userData.ends[i], u = n - i; see(nd, t > t0 - .5 && t < t1 + .4); nd.position.set(e.x, t < t0 ? lerp(5, wave(e.x), span(t, t0 - .5, t0)) : t > t1 ? lerp(wave(e.x), 6, span(t, t1, t1 + .4)) : wave(e.x) - e.d * Math.sin(u * Math.PI) + .1, e.z);
    sit(im, 3.4 * (1 - ease(span(t, 9, 10.2)))); see(im, t > 8.9); sl.userData.fire(t, span(t, 10, 10.6)); see(sc, t > 11.6); sc.userData.g.userData.run(Math.max(0, t - 12) * 1.4, .1, t); };
  s.thr = t => t > 4 && t < 11.2 ? thr(Math.round(span(t, t0, t1) * 64), 64, 'in place') : null;
  s.cam = t => keys(t, [0, .2, 3.2, 7.4, 12], [1.6, .2, 3.2, 7.4, 12], [2.8, 0, 3.4, 6.2, 7.6], [11, 0, 3.4, 6.2, 7.6], [12.4, .6, 3.4, 7.6, 12]); s.rest = 10.8; return s;
}

// ---------------------------------------------------------------- 11 and 12: the threads slide out, and software makes up for it
const stay = i => i % 7 === 3; // 9 of 64 stay
function slideOut() {
  const s = stage(6.6, 7.4), sl = slice(), im = implant(), th = threads(), sc = screenHand(.72), v = meter(.55); s.add(sl, im, th, sc, v); sit(im); sc.scale.setScalar(.64); sc.position.set(5.7, 2.1, .3); v.position.set(5.7, .6, .4);
  s.dur = 9; s.pose = t => { const sway = .34 * Math.sin((t - 1) * 3.2) * pulse(t, 1, 1.6, 4.2, 5) - .16 * ease(span(t, 1, 2)); sl.userData.inside.position.y = sway; th.userData.set(t, (i, e) => { if (stay(i)) return [1, 0, 1]; const q = ease(span(t, 1.8 + e.w * 3, 3 + e.w * 3)); return [1, q * .9, 1 - span(q, .3, .7)]; }, sway); sl.userData.fire(t); const k = t < 2 ? t * 1.7 : 3.4 + (t - 2) * lerp(1.6, .28, span(t, 2, 4)); sc.userData.g.userData.run(k, .5 * span(t, 2.4, 4.4), t); v.userData.say(t < 2.4 ? 'cursor' : 'cursor slows'); };
  s.thr = t => thr(64 - Array.from({ length: 64 }, (_, i) => i).filter(i => !stay(i) && t > 2.6 + th.userData.ends[i].w * 3).length, 64, 'estimate'); s.cam = t => keys(t, [0, 0, 3.3, 6, 7], [2, 0, 3.3, 6, 7], [5.4, 1.1, 3.3, 7, 11.4]); s.rest = 9; return s;
}
function software() {
  const s = stage(6.6, 6.6), sc = screen(3.3, 3.3, { stand: 1 }), g = grid(3.1, 12), sl = slice(), im = implant(), th = threads(), left = grp(sl, im, th), num = live(1.15, { wide: 3, color: AMBER }), unit = tag('bits per second', 3, 5.25, .28); s.add(left, sc, num, unit); left.scale.setScalar(.82); left.position.set(-2.6, 0, 0); sit(im); sc.position.set(3, 2.8, -.3); sc.add(g); num.position.set(3, 6, -.3);
  const rows = 9, sig = Array.from({ length: rows }, (_, i) => signal(s, [[-2.6, 4.6, .6], [-.8, 5.3 - i * .1, .5], [.6, 4.4 - i * .3, .3], [1.2, 3.9 - i * .28, 0]], 7));
  s.dur = 9; s.pose = t => { const q = ease(span(t, 2, 6.4)), v = t < .1 ? 4.6 : lerp(2.2, 8, q); num.userData.say(t < 1.4 ? '4.6' : t < 2 ? 'less' : v < 2.5 ? 'less' : v.toFixed(1)); th.userData.set(t * (1 + q), i => stay(i) ? [1, 0, 1] : [1, .9, 0]); sl.userData.fire(t); const k = t < 2 ? t * .35 : .7 + (t - 2) * .35 + (t > 2 ? 1.35 * (span(t, 2, 6.4) ** 2 * 2.2 + Math.max(0, t - 6.4)) : 0); g.userData.run(k, .5 * (1 - q), t); sig.forEach((f, i) => f(t + i * .13, span(t, 2 + i * .25, 2.6 + i * .25))); };
  s.thr = () => thr(9, 64, 'estimate'); s.cam = () => [.2, 3.8, 8.4, 12.4]; s.rest = 9; return s;
}

// ---------------------------------------------------------------- 13: the second person, with a smaller gap, and the part Alex drew
function alex() {
  const s = stage(6.8, 6.8), [cmp, make] = layers(s), two = [[-2.75, .42], [2.75, .06]].map(([x, gap]) => { const g = new T.Group(), sl = slice({ w: 2.9 }), im = implant(), top = u => wave(u), th = threads({ n: 48, top }); sl.userData.inside.position.y = -gap; sit(im); g.add(sl, im, th); g.scale.setScalar(.88); g.position.set(x, 0, 0); cmp.add(g); return { sl, th, gap }; });
  cmp.add(tag('first person', -2.75, 5, .36, GREY, .5), tag('second person', 2.75, 5, .36, AMBER, .5));
  const sc = screen(4.4, 3.2, { stand: 1.1 }), wire = new T.Group(), part = () => { const a = new T.Shape(); a.moveTo(-1, -.6); a.lineTo(1, -.6); a.lineTo(1, -.25); a.lineTo(.5, -.25); a.absarc(0, .15, .62, -.7, Math.PI + .7, false); a.lineTo(-.5, -.25); a.lineTo(-1, -.25); a.closePath(); const h = new T.Path(); h.absarc(0, .15, .4, 0, Math.PI * 2, true); a.holes.push(h); return new T.ExtrudeGeometry(a, { depth: .5, bevelEnabled: false, curveSegments: 24 }); }, geo = part(); wire.add(new T.LineSegments(new T.EdgesGeometry(geo, 20), new T.LineBasicMaterial({ color: SIGNAL }))); wire.position.z = .55; wire.scale.setScalar(1.05); sc.add(wire); sc.position.set(-2.8, 2.9, -.6); const c = cursor(1.2); sc.add(c);
  const cutter = new T.Plane(new T.Vector3(0, -1, 0), 0), solid = mesh(geo, new T.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .5, clippingPlanes: [cutter], side: T.DoubleSide })), noz = shadowed(bake(grp(box(.6, .4, .5, mats.dark, 0, .55, 0), cyl(.14, .36, mats.copper, 0, .18, 0, .2), cyl(.03, .1, mats.steel, 0, 0, 0, .1)))), rail = shadowed(box(4, .14, .14, mats.steel, 3, 0, -.1)); solid.castShadow = true; solid.position.set(3, .95, -.25); make.add(sc, solid, noz, rail, shadowed(bake(grp(box(4.4, .3, 2, mats.ink, 3, .15, 0), [-1.9, 1.9].map(x => box(.2, 4.4, .3, mats.ink, 3 + x, 2.4, -.1)), box(4, .2, .3, mats.ink, 3, 4.6, -.1)))), floor(0, 13)); solid.onBeforeRender = gl => { gl.localClippingEnabled = true; };
  s.dur = 11; s.pose = t => { see(cmp, t < 5); see(make, t >= 5); two.forEach(({ sl, th, gap }, k) => { const sway = -gap + (k ? .05 : .3) * Math.sin(t * 3) * pulse(t, .8, 1.4, 4.4, 5); sl.userData.inside.position.y = sway; sl.userData.fire(t); th.userData.set(t, (i, e) => k || i % 7 === 3 ? [1, 0, 1] : [1, .9 * ease(span(t, 1.4 + e.w * 2, 2.4 + e.w * 2)), 1 - span(t, 1.8 + e.w * 2, 2.2 + e.w * 2)], sway); });
    const u = t - 5; wire.rotation.y = .5 + .6 * Math.sin(u * .9); wire.rotation.x = .25; c.position.set(.9 * Math.cos(u * 1.6), .6 * Math.sin(u * 2.1), 1.3); const q = span(t, 6.2, 10.2), y = .35 + q * 1.4; s.root.updateWorldMatrix(true, false); cutter.constant = y + s.root.position.y; noz.position.set(3 + Math.sin(t * 6) * .8, y + .06, 0); rail.position.y = y + .7; };
  s.thr = t => t < 5 ? thr(48, 48, 'second person') : null; s.cam = t => t < 5 ? [0, 3.1, 6.6, 12.4] : [0, 3, 7, 12]; s.rest = 4.4; return s;
}

// ---------------------------------------------------------------- 14: Brad Smith, outdoors
function outdoors() {
  const s = stage(6.6, 6.6), p = person({ chair: true }), sc = screen(3.6, 2.5), glare = new T.MeshBasicMaterial({ color: 0xfff6da, transparent: true, opacity: 0, depthWrite: false }), c = cursor(1), W = wrap('typing outside in full sun', .42, 3, -1.55, .55), txt = typed(W, .42); p.position.set(-2.4, .06, 0); sc.position.set(1.6, 3, -.4); sc.add(pane(3.5, 2.4, glare, 0, 0, .06), txt, c);
  const sun = grp(ball(.95, new T.MeshBasicMaterial({ color: 0xffd36b }), 0, 0, 0, 32), Array.from({ length: 12 }, (_, i) => { const a = i / 12 * Math.PI * 2; return rod([Math.cos(a) * 1.2, Math.sin(a) * 1.2, 0], [Math.cos(a) * 1.55, Math.sin(a) * 1.55, 0], .05, mats.glow); })); sun.position.set(4.6, 6.6, -3); const tree = shadowed(bake(grp(cyl(.16, 1.8, mats.rust, 0, .9, 0), [[0, 2.5, 0, 1], [-.6, 2.1, .2, .7], [.6, 2.2, -.1, .75], [0, 3.2, 0, .7]].map(([x, y, z, r]) => ball(r, mats.cloth2, x, y, z))))); tree.position.set(5.3, 0, -.9); const eye = cord(s, .02), sig = signal(s, [[-2.4, 4, 0], [-1.6, 5, 0], [-.6, 4.9, -.2], [.2, 4.1, -.3]]), old = tag('eye tracker', 1.6, 4.75, .34, GREY, -.4), now = tag('implant', 1.6, 4.75, .34, AMBER, -.4); s.add(p, sc, sun, tree, floor(0, 12), rod([.2, .3, -.5], [1.6, 1.8, -.5], .06, mats.mid), old, now);
  s.dur = 9; s.pose = t => { const lost = t > 1.6 && t < 4.2, imp = t > 4.2; sun.position.y = key(t, [.4, 3], [1.8, 6.4]); sun.rotation.z = t * .2; glare.opacity = .75 * pulse(t, 1.2, 1.9, 4, 4.4); see(old, !imp); see(now, imp); const n = imp ? 1 + (t - 4.4) * 1.1 : Math.min(1, t * .8); txt.userData.show(Math.floor(n)); const x = lost ? 1.2 * Math.sin(t * 13) : .3 * Math.sin(t * 2), y = lost ? .8 * Math.cos(t * 17) : -.6 + .2 * Math.cos(t * 3); c.position.set(x, y, .08); eye(imp ? [0, -50, 0] : [-1.95, 3.4, .1], imp ? [0, -51, 0] : [1.6 + x, 3 + y, -.3]); sig(t, span(t, 4.2, 4.8)); };
  s.cam = t => keys(t, [0, .4, 3.4, 7.4, 11.4]); s.rest = 9; return s;
}

// ---------------------------------------------------------------- 15: 17 seconds a thread against 1.5
function race() {
  const s = stage(6.6, 6.6), side = [['r1', -5.1, 17, '17 seconds a thread'], ['next', .9, 1.5, '1.5 seconds a thread']].map(([v, x, each, w], k) => { const r = robot(v), clock = live(.5, { wide: 5, color: k ? AMBER : '#8a8a8a' }), pad = shadowed(rbox(2.5, .3, 1.7, .1, mats.pale, x + .9, 1.15, .35)), dots = Array.from({ length: 64 }, (_, i) => { const o = cyl(.05, .06, mats.dark, x + (i % 11) * .19 - .05, 1.33, -.1 + (i / 11 | 0) * .18, .05, 10); s.add(o); return o; }); r.position.set(x, 0, -.4); r.scale.setScalar(.98); clock.position.set(x + 1.3, 6.95, .4); s.add(r, pad, clock, box(.8, 1, .8, mats.mid, x + .9, .5, .35), tag(w, x + 1.3, 6.35, .38, k ? AMBER : GREY, .4)); return { r, x, each, clock, dots }; }); s.add(floor(0, 12.6));
  s.dur = 9; s.pose = t => { const real = 96 * span(t, 1, 8); side.forEach(({ r, each, clock, dots }) => { const n = Math.min(64, real / each), i = Math.min(63, Math.floor(n)); dots.forEach((o, j) => { o.material = j < Math.floor(n + .001) ? mats.signal : mats.dark; }); const u = n % 1; r.userData.move((i % 11) * .19 - .05, 1.36 + .55 * (n >= 64 ? 1 : Math.abs(Math.cos(u * Math.PI))), .3 + (i / 11 | 0) * .18); clock.userData.say(`${Math.floor(n + .001)} of 64`); }); };
  s.cam = () => [0, 4.2, 9.3, 12]; s.rest = 9; return s;
}

// ---------------------------------------------------------------- 16: a name, written after 20 years
const INK = [[-2.3, -.7], [-1.75, .85], [-1.2, -.7], null, [-2.05, -.12], [-1.4, -.12], null, [-.95, .25], [-.98, -.4], [-.7, -.68], [-.42, -.4], [-.38, .25], [-.38, -.4], [-.24, -.68], null, [.42, .1], [.15, .24], [-.04, -.18], [.1, -.62], [.4, -.45], null, [.44, .95], [.42, -.4], [.56, -.68], null, [.76, .25], [.78, -.68], [.78, -.1], [.95, .22], [1.12, .2], null, [1.22, -.2], [1.7, -.16], [1.6, .2], [1.35, .22], [1.2, -.2], [1.38, -.62], [1.75, -.5], null, [1.9, .25], [2.02, -.3], [2.2, -.5], null, [2.45, .25], [2.2, -.6], [1.95, -1.2], [1.75, -1.12]];
function writing() {
  const s = stage(6.4, 6.4), sc = screen(6, 3.4, { stand: 1 }), p = person({ chair: true, m: mats.cloth2 }), strokes = [[]]; INK.forEach(q => q ? strokes.at(-1).push(q) : strokes.push([])); const pts = strokes.flatMap((k, j) => { const c = new T.CatmullRomCurve3(k.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'catmullrom', j < 2 ? 0 : .5), n = Math.ceil(c.getLength() / .022); return Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n)); }), M = new T.Matrix4(), line = new T.InstancedMesh(new T.CircleGeometry(.05, 12), new T.MeshBasicMaterial({ color: 0xb58cff }), pts.length); pts.forEach((q, i) => line.setMatrixAt(i, M.makeTranslation(q.x, q.y + .1, .03))); line.frustumCulled = false; const c = cursor(1.2); sc.add(line, c); sc.position.set(1.8, 3.4, -.8); p.position.set(-4, .06, .2); const sig = signal(s, [[-4, 4, .2], [-3.2, 5.2, 0], [-2, 5.4, -.4], [-1.1, 4.7, -.7]]); s.add(p, sc, floor(0, 12));
  s.dur = 9; s.pose = t => { const n = Math.floor(pts.length * span(t, 1.4, 7.8)); line.count = Math.max(0, n); see(line, n); const q = pts[Math.min(pts.length - 1, n)]; c.position.set(q.x, q.y + .1, .05); sig(t, span(t, .6, 1.2)); };
  s.cam = t => keys(t, [0, -.4, 3.2, 7, 11.8], [1.4, 1.6, 3.5, 4.8, 7], [7.4, 1.6, 3.5, 4.8, 7], [8.6, -.4, 3.2, 7, 11.8]); s.rest = 9; return s;
}

// ---------------------------------------------------------------- 17: out of the United States
const place = (lat, lon, r) => { const a = lat * Math.PI / 180, b = lon * Math.PI / 180; return [r * Math.cos(a) * Math.sin(b), r * Math.sin(a), r * Math.cos(a) * Math.cos(b)]; };
function globe() {
  const s = stage(5.6, 5.6), R = 2.75, g = new T.Group(), bits = Uint8Array.from(atob(LAND), c => c.charCodeAt(0)), spots = []; for (let j = 0; j < 60; j++) for (let i = 0; i < 120; i++) if (bits[(j * 120 + i) >> 3] >> ((j * 120 + i) & 7) & 1) { const lat = 90 - (j + .5) * 3; if (Math.floor(i * Math.cos(lat * Math.PI / 180)) !== Math.floor((i - 1) * Math.cos(lat * Math.PI / 180))) spots.push([lat, -180 + (i + .5) * 3]); }
  const o = new T.InstancedMesh(new T.CircleGeometry(.055, 10), mats.pale, spots.length), M = new T.Object3D(); spots.forEach(([a, b], i) => { const p = place(a, b, R * 1.004); M.position.set(...p); M.lookAt(p[0] * 2, p[1] * 2, p[2] * 2); M.updateMatrix(); o.setMatrixAt(i, M.matrix); }); g.add(mesh(new T.SphereGeometry(R, 64, 48), mats.earth), o);
  const pins = [['Phoenix', 33.4, -112, .8, [-.9, .35]], ['Miami', 25.8, -80.2, 1.3, [.2, -.35]], ['Toronto', 43.7, -79.4, 3, [.1, .4]], ['London', 51.5, -.1, 5.2, [0, .4]]].map(([n, a, b, t0, [dx, dy]], i) => { const p = place(a, b, R), q = place(a, b, R * 1.16), k = grp(rod(p, q, .025, i > 1 ? mats.signal : mats.line), ball(.09, i > 1 ? mats.signal : mats.line, ...q)); g.add(k); const w = sign(n, 0, 0, i > 1 ? .36 : .26); s.add(w); return { k, w, q: new T.Vector3(...q), t0, dx, dy }; }); g.position.y = 3.5; s.add(shadowed(g)); s.add(shadowed(bake(grp(cyl(.9, .16, mats.mid, 0, .08, 0), cyl(.12, .7, mats.mid, 0, .4, 0)))));
  const E = new T.Euler(), V = new T.Vector3(); s.dur = 8; s.pose = t => { E.set(key(t, [3.4, .55], [5, .75]), key(t, [0, 1.75], [2.6, 1.45], [3.4, 1.4], [5, .35]), 0); g.rotation.copy(E); pins.forEach(({ k, w, q, t0, dx, dy }) => { const u = out(span(t, t0, t0 + .5)); see(k, u); V.copy(q).applyEuler(E); see(w, u > .5 && V.z > .2); w.position.set(V.x + dx, V.y + 3.5 + dy, V.z + .3); }); };
  s.cam = () => [0, 3.5, 7, 7.4]; s.rest = 8; return s;
}

// ---------------------------------------------------------------- 18: a robotic arm, moved by thought
function feeding() {
  const s = stage(6.4, 6.4), p = person({ chair: true }), a = arm7(), food = shadowed(grp(rbox(.24, .3, .24, .08, mats.banana))), desk = shadowed(bake(grp(rbox(4.4, .16, 2.2, .06, mats.pale, .5, 1.9, 0), [[-1.4, .8], [2.4, .8], [-1.4, -.8], [2.4, -.8]].map(([x, z]) => rod([x, 0, z], [x, 1.85, z], .07, mats.mid)), cyl(.45, .06, mats.white, -.95, 2.02, .1, .55)))); p.position.set(-3.4, .06, .1); a.position.set(.75, 1.98, 0); a.scale.set(.82, .82, .82); a.rotation.y = Math.PI; s.add(p, desk, a, food, floor(0, 12)); const sig = signal(s, [[-3.4, 4, .1], [-1.8, 5.9, 0], [-.4, 6, -.2], [.75, 3, 0]], 18), k = .82, bite = 7;
  s.dur = 10; s.pose = t => { const [x, y, turn, grip] = keys(t, [1, -.4, 4, -2.6, 1], [2.4, -.95, 2.75, -3.1, 1], [2.9, -.95, 2.32, -3.14, 1], [3.4, -.95, 2.32, -3.14, .15], [4.6, -1.3, 3.7, -2.3, .15], [6, -2.5, 3.42, -1.62, .15], [bite, -2.68, 3.42, -1.6, .15], [bite + .2, -2.68, 3.42, -1.6, .8], [9, -1.1, 4.2, -2.2, .8]); a.userData.reach((.75 - x) / k, (y - 1.98) / k, -turn, grip); const held = t > 3.2; see(food, t < bite + .25); food.position.set(held ? x : -.95, held ? y : 2.2, .1); if (held) food.position.y -= .02; p.userData.head.rotation.z = -.12 * pulse(t, 5.6, 6.2, 7.4, 8); sig(t, span(t, .4, 1)); };
  s.cam = t => keys(t, [0, -.6, 3.4, 7, 9.6], [4.6, -.6, 3.4, 7, 9.6], [6, -1.4, 3.4, 5.4, 7.6], [7.4, -1.4, 3.4, 5.4, 7.6], [9, -.6, 3.4, 7, 9.6]); s.rest = 6.6; return s;
}

// ---------------------------------------------------------------- 19: from the hand area to the speech area
function speech() {
  const s = stage(6.4, 6.4), g = new T.Group(), R = 2.35, b = brain(R), hand = area('hand', R), say = area('speech', R), im = coin(), v3 = n => new T.Vector3(...AREAS[n]).normalize(), up = new T.Vector3(0, 1, 0); im.scale.setScalar(.34); g.add(b, hand, say, im); g.position.set(-1.7, 3.5, 0); s.add(g); const Lh = tag('hand', -1.6, 6.5, .42), Ls = tag('speech', -4.9, 4.9, .42, AMBER, 1); s.add(Lh, Ls); const speaker = shadowed(bake(grp(rbox(1.3, 2.1, 1, .12, mats.rubber, 3.1, 1.1, 0), [[1.55, .42], [.7, .28]].map(([y, r]) => [rot(cyl(r, .05, mats.dark, 3.1, y, .5), Math.PI / 2), rot(mesh(new T.TorusGeometry(r, .04, 8, 32), mats.mid, 3.1, y, .53), 0)])))); s.add(speaker); const bars = Array.from({ length: 30 }, (_, i) => { const o = box(.07, 1, .07, mats.signal, 1 + i * .15, 4.6, 0); s.add(o); return o; }), ww = typed([['silent words', 2.1, 5.9], ['become sound', 2.1, 5.9]], .42, AMBER); s.add(ww); const sig = signal(s, [[-3, 4.6, 2.2], [-1, 5, 2], [.4, 4.7, 1], [1, 4.6, 0]]);
  s.dur = 9; s.pose = t => { const q = ease(span(t, 1.8, 3.6)), n = v3('hand').lerp(v3('speech'), q).normalize(), p = onBrain(n.x, n.y, n.z, R); p.addScaledVector(n, .02 + .5 * Math.sin(q * Math.PI)); im.position.copy(p); im.quaternion.setFromUnitVectors(up, n); hand.material.opacity = .75 * (1 - .8 * q); say.material.opacity = .85 * span(t, 2.6, 3.8); see(Ls, t > 3.2); g.rotation.y = key(t, [0, -.15], [3.8, .3]); sig(t, span(t, 4, 4.6)); bars.forEach((o, i) => { see(o, t > 4.6 + i * .03); o.scale.y = .04 + 1.1 * span(t, 4.6 + i * .03, 5 + i * .03) * Math.abs(Math.sin(i * .9 + t * 6) * Math.sin(i * .37 + t * 2.3)); }); ww.children.forEach((o, i) => see(o, i ? t > 5.6 : t > 4.4 && t <= 5.6)); };
  s.cam = t => keys(t, [0, -1.7, 3.8, 7.6, 7], [3.8, -1.7, 3.8, 7.6, 7], [5, -.2, 3.8, 7.8, 11.4]); s.rest = 9; return s;
}

// ---------------------------------------------------------------- 20: through the cover
function through() {
  const s = stage(6.6, 6.6), [was, now] = layers(s), A = slice({ dura: 'none' }), B = slice({ dura: 'whole' }), flap = [-1, 1].map(k => { const o = grp(box(CUT.hole * 1.0, .07, 1.5, mats.dura, -k * CUT.hole / 2, 0, -.72)); o.position.set(k * CUT.hole, CUT.skull - .09, 0); was.add(o); return o; }), blade = shadowed(bake(grp(rod([0, .5, 0], [.5, 2.6, 0], .07, mats.steel), rot(box(.05, .6, .16, mats.bright, 0, .28, 0), 0, 0, -.2)))), thA = threads(), thB = threads(), nd = needle(3.6), hB = tag('before: cut open', 0, 6.4, .42), hN = tag('now: straight through', 0, 6.4, .42, AMBER); nd.scale.setScalar(.75); was.add(A, blade, thA, hB); now.add(B, thB, nd, hN, box(CUT.hole * 2, .07, .8, mats.glass, 0, CUT.skull - .09, .42), mesh(new T.PlaneGeometry(CUT.hole * 2, .05), mats.dura, 0, CUT.skull - .09, .82));
  const t0 = 5.4, t1 = 9; s.dur = 10.4; s.pose = t => { see(was, t < 4.6); see(now, t >= 4.6); blade.position.set(0, 3 + (t < .8 ? 1.4 * (1 - span(t, .2, .8)) : 3 * span(t, 1.9, 2.4)), lerp(-1.3, .1, span(t, .8, 1.8))); see(blade, t < 2.4); flap.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * 1.9 * ease(span(t, 1.9, 2.9)); }); thA.userData.set(t, i => [ease(span(t, 3 + i * .012, 3.4 + i * .012)), 0, 1]); A.userData.fire(t, span(t, 3.4, 4)); const n = span(t, t0, t1) * 64, i = Math.min(63, Math.floor(n)), e = thB.userData.ends[i]; thB.userData.set(t, j => [ease(clamp(n - j)), 0, 1]); see(nd, t < t1 + .5); nd.position.set(e.x, t < t0 ? lerp(5.4, 3.2, span(t, 4.7, t0)) : t > t1 ? lerp(3, 7, span(t, t1, t1 + .5)) : wave(e.x) - e.d * Math.sin((n - i) * Math.PI) + .4, e.z); B.userData.fire(t, span(t, t1, t1 + .5)); };
  s.thr = t => t >= 4.6 ? thr(Math.round(span(t, t0, t1) * 64), 64, 'through the dura') : null; s.cam = t => keys(t, [0, 0, 3.5, 6.8, 7.8], [4.6, 0, 3.5, 6.8, 7.8], [5.6, 0, 3.3, 5.4, 5.6], [8.8, 0, 3.3, 5.4, 5.6], [9.8, 0, 3.5, 6.8, 7.8]); s.rest = 10.4; return s;
}

// ---------------------------------------------------------------- 21: 1,024 against 3,000
function denser() {
  const s = stage(7, 7), two = [[-3, 64, 16, '1,024 electrodes', GREY], [3, 128, 24, 'about 3,000', AMBER]].map(([x, n, per, w, c], k) => { const g = new T.Group(), sl = slice({ w: 3.1 }), im = implant({ more: !!k }), th = threads({ n, per }); g.add(sl, im, th); g.scale.setScalar(.88); g.position.x = x; s.add(g, tag(w, x, 6.35, .42, c, .5)); sit(im); return { im, sl, th, n }; });
  s.dur = 8; s.pose = t => two.forEach(({ im, sl, th, n }, k) => { const t0 = k ? 2.4 : .6; sit(im, 2.4 * (1 - ease(span(t, t0, t0 + 1)))); im.userData.open(k ? .32 * pulse(t, 3.6, 4.4, 5.6, 6.4) : 0); th.userData.set(t, i => [ease(span(t, t0 + .6 + i / n * 1.2, t0 + 1 + i / n * 1.2)), 0, 1]); sl.userData.fire(t, span(t, t0 + 1.6, t0 + 2)); });
  s.thr = t => t > 3 ? thr(128, 128, 'reported') : thr(64, 64, 'N1'); s.cam = () => [0, 3.8, 8.4, 13]; s.rest = 8; return s;
}

// ---------------------------------------------------------------- 22: against a hand on a mouse
function record() {
  const s = stage(6.6, 6.6), side = [[-3.1, 9, 'hand and mouse', '8 to 10', GREY, '#8a8a8a', 5], [3.1, 11.32, 'implant', '11.32', AMBER, AMBER, 8]].map(([x, v, w, n, c, col, seed], k) => { const sc = screen(4.4, 4.4, { stand: .5 }), g = grid(4.2, 14, seed, k ? SIGNAL : 0xb8b8b8), num = tag(n, x, 6.35, .72, col), hits = live(.4, { wide: 13, color: '#8a8a8a' }); sc.add(g); sc.position.set(x, 3.1, -.3); hits.position.set(x, 5.66, 0); s.add(sc, num, hits); return { g, v, w, hits }; }); s.add(floor(0, 12));
  s.dur = 9; s.pose = t => side.forEach(({ g, v, w, hits }) => { const k = Math.max(0, t - .5) * v / 7; g.userData.run(k); hits.userData.say(`${w}: ${Math.floor(k)} squares`); });
  s.cam = () => [0, 4, 9, 13]; s.rest = 9; return s;
}

// ---------------------------------------------------------------- 23: words at the pace of speech
function fluent() {
  const s = stage(6.6, 6.6), T1 = 'when the words come this fast you can take part in a talk again and nobody has to wait', two = [[-3.1, 8, 'typing with the eyes', '8 words a minute', GREY], [3.1, 75, 'speech implant', '75 words a minute', AMBER]].map(([x, wpm, a, b, c]) => { const sc = screen(5, 3.6, { stand: .9 }), W = wrap(T1, .42, 4.5, -2.25, 1.4), o = typed(W, .42); sc.add(o); sc.position.set(x, 3.05, -.3); s.add(sc, tag(b, x, 6.05, .42, c), tag(a, x, 5.45, .3)); return { o, wpm }; }); s.add(floor(0, 12.4));
  s.dur = 14; s.pose = t => two.forEach(({ o, wpm }) => o.userData.show(Math.floor(Math.max(0, t - .3) * wpm / 60))); s.cam = () => [0, 3.7, 8.3, 13]; s.rest = 14; return s;
}

// ---------------------------------------------------------------- 24: twenty places
function pivotal() {
  const s = stage(6.6, 6.6), ghost = person({}); ghost.traverse(o => { if (o.isMesh) { o.material = mats.ghost; o.castShadow = false; } }); ghost.userData.head.children.at(-1).visible = false; const seats = Array.from({ length: 20 }, (_, i) => { const o = ghost.clone(); o.scale.setScalar(.4); o.position.set(-5.6 + (i % 10) * .92, .06 + (i < 10 ? 1.9 : 0), i < 10 ? -.9 : .5); s.add(o); return o; }); s.add(floor(-1.4, 9.6), box(9.6, 1.85, 1, mats.pale, -1.4, .95, -.95));
  const gate = new T.Group(); for (let i = 0; i < 9; i++) gate.add(box(.12, .3, .12, mats.line, -1, .2 + i * .46, 0), box(.12, .3, .12, mats.line, 1, .2 + i * .46, 0)); for (let i = 0; i < 5; i++) gate.add(box(.28, .12, .12, mats.line, -.88 + i * .44, 4.3, 0)); gate.position.set(5, 0, 0); s.add(gate); const ap = tag('approval?', 5, 4.85, .44), n = live(.7, { wide: 7, color: AMBER }), sub = tag('3 months each', -1.4, 5, .34); n.position.set(-1.4, 5.7, 0); s.add(ap, n, sub);
  s.dur = 6.5; s.pose = t => { let k = 0; seats.forEach((o, i) => { const q = out(span(t, .5 + i * .16, .9 + i * .16)); o.scale.setScalar(Math.max(.001, .4 * q)); if (q > .5) k++; }); n.userData.say(`${k} ${k === 1 ? 'place' : 'places'}`); see(sub, t > 4); see(gate, t > 4.4); see(ap, t > 4.8); };
  s.cam = () => [0, 3.3, 7.4, 12.6]; s.rest = 6.5; return s;
}

// ---------------------------------------------------------------- 25, planned: Blindsight
function blindsight() {
  const s = stage(6.6, 6.6), R = 1.55, b = brain(R), a = area('sight', R, .5), im = coin(), n = new T.Vector3(...AREAS.sight).normalize(), g = grp(b, a, im); im.scale.setScalar(.26); im.position.copy(onBrain(n.x, n.y, n.z, R)); im.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), n); g.position.set(-.6, 3.4, 0); g.rotation.y = -.12; s.add(g);
  const view = shadowed(bake(grp(box(.12, 2.6, 1, mats.mid, -5.6, 1.6, -.3), cyl(.32, 1.05, mats.cloth, -4.6, 1.5, 0), ball(.28, mats.person, -4.6, 2.35, 0), [-.14, .14].map(x => rod([-4.6 + x, 1, 0], [-4.6 + x, .1, 0], .1, mats.ink)), [-1, 1].map(k => rod([-4.6 + k * .3, 1.9, 0], [-4.6 + k * .5, 1.2, 0], .08, mats.cloth))))), glasses = shadowed(bake(grp([-1, 1].map(k => mesh(new T.TorusGeometry(.32, .05, 8, 28), mats.rubber, k * .4, 0, 0)), rod([-.1, 0, 0], [.1, 0, 0], .04, mats.rubber), rbox(.2, .18, .2, .04, mats.lens, .78, .22, .05), [-1, 1].map(k => rod([k * .72, .05, 0], [k * .72, .05, -1.1], .04, mats.rubber))))); glasses.position.set(-2.9, 3.4, .3); glasses.rotation.y = -Math.PI / 2 + .5; s.add(view, glasses, floor(-4.6, 2.6));
  const sc = grp(pane(3.4, 3.6, ink.bg, 0, 0, -.02)), cols = 13, rows = 15, dots = new T.InstancedMesh(new T.CircleGeometry(.1, 14), new T.MeshBasicMaterial({ color: 0xffffff }), cols * rows), M = new T.Matrix4(), C = new T.Color(), body = (x, y) => Math.hypot(x, (y - 1) * 1.1) < .34 || Math.abs(x) < .42 - .1 * Math.abs(y) && y < .62 && y > -.5 || Math.abs(Math.abs(x) - .2) < .16 && y <= -.5 && y > -1.5, k = random(5), own = Array.from({ length: cols * rows }, k); dots.position.z = .02; dots.frustumCulled = false; sc.add(dots); sc.position.set(4, 3.5, 0); s.add(sc, tag('a few points of light', 4, 5.7, .32, AMBER)); const s1 = signal(s, [[-4.4, 3, .1], [-3.6, 3.5, .2], [-2.9, 3.6, .4]], 7), s2 = signal(s, [[-2.7, 3.8, .3], [-1.6, 5.6, .4], [.2, 5.4, .4], [1, 3.7, .5]], 12);
  s.dur = 9; s.pose = t => { s1(t, span(t, .4, 1)); s2(t, span(t, 1.8, 2.4)); a.material.opacity = .8 * span(t, 2.6, 3.4) * (.8 + .2 * Math.sin(t * 9)); const on = span(t, 3.4, 5); own.forEach((w, i) => { const x = (i % cols - 6) * .25, y = (7 - (i / cols | 0)) * .235, sx = x - .35 * Math.sin(t * .8), v = on * (body(sx, y) ? .55 + .45 * Math.sin(t * 8 + w * 30) ** 2 : w > .93 ? .3 : 0) * (w < .14 ? 0 : 1); const q = .3 + .8 * v; M.makeScale(q, q, 1).setPosition(x + (w - .5) * .1, y + ((w * 7) % 1 - .5) * .1, 0); dots.setMatrixAt(i, M); dots.setColorAt(i, C.setScalar(.04 + v * .96)); }); dots.instanceMatrix.needsUpdate = dots.instanceColor.needsUpdate = true; };
  s.cam = () => [0, 3.6, 7.6, 12.6]; s.rest = 9; return s;
}

// ---------------------------------------------------------------- 26, planned: more channels, more implants, deeper
function plans() {
  const s = stage(6.4, 6.4), R = 2.1, g = new T.Group(), b = brain(R), up = new T.Vector3(0, 1, 0), spots = [[-.05, .82, .56], [-.42, .22, .88], [.97, .1, .22], [-.55, .75, .3], [.45, .8, .4]].map(p => { const n = new T.Vector3(...p).normalize(), c = coin(), o = grp(c); c.scale.setScalar(.3); o.position.copy(onBrain(n.x, n.y, n.z, R)); o.quaternion.setFromUnitVectors(up, n); g.add(o); return { o, n }; }); g.add(b); g.position.set(-2.4, 3.3, 0); s.add(g);
  const steps = [['2026', '3,000', 3], ['2027', '10,000', 10], ['2028', '25,000', 25]], cols = steps.map(([y, w, v], i) => { const x = 1.6 + i * 1.75, o = box(.95, 1, .7, i ? mats.ghost : mats.signal, x, 0, 0), a = tag(w, x, 0, .36, i ? GREY : AMBER), c = tag(y, x, .3, .32, GREY, .7); s.add(o, a, c); return { o, a, h: v * .17 }; });
  s.dur = 8; s.pose = t => { spots.forEach(({ o }, i) => { const q = out(span(t, i ? 2.4 + i * .6 : .4, i ? 2.9 + i * .6 : 1)); o.scale.setScalar(Math.max(.001, q)); }); cols.forEach(({ o, a, h }, i) => { const q = ease(span(t, .5 + i * 2.1, 1.8 + i * 2.1)); o.scale.y = Math.max(.001, h * q); o.position.y = .6 + h * q / 2; a.position.y = 1 + h * q; see(a, q > .2); }); g.rotation.y = key(t, [2, -.2], [7, -.75]); };
  s.cam = () => [0, 3.4, 6.8, 11.4]; s.rest = 8; return s;
}

export const SCENES = {
  founded, 'launch-2019': sewing, gertrude, pager: pong, 'fda-no': () => worries(false), monkeys: eight, 'show-and-tell': typing, 'animal-inquiry': wrongSize, 'fda-yes': () => worries(true), 'first-person': firstHuman, 'threads-retract': slideOut, recovery: software, 'second-person': alex, 'first-als': outdoors, 'fast-robot': race, 'first-woman': writing, 'other-countries': globe, 'robotic-arm': feeding, 'speech-trial': speech, transdural: through, 'channels-3000': denser, record, 'speech-75': fluent, pivotal, blindsight, 'more-channels': plans,
};
