// Every version of the robot, and the people around it. One unit is about 39 cm, so a robot is 4.5 tall.
// A figure stands on y = 0 and looks along its own +z. Its left side is +x. pose() says where the hands and feet are, and the elbows and knees follow.
import * as T from 'three';
import { mats, toon, mesh, box, cyl, ball, lathe, rot, at, grp, rod, tube, bake, clamp, ease, lerp, RED } from '../shared/kit.js';

const std = (color, roughness, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness });
export const skin = {
  white: std(0xe4e6e9, .36), black: std(0x0c0d10, .1, .2), joint: std(0x2b2d31, .5, .5), grey: std(0x8f959c, .42, .7), gold: std(0xc8963a, .32, .85), cloth: std(0xeeeeee, .95), night: std(0x17181b, .85),
  ghost: new T.MeshToonMaterial({ color: 0x9a9a9a, transparent: true, opacity: .34, depthWrite: false }), red: toon(RED), shirt: toon(0x46515e), trousers: toon(0x272b31), face: toon(0xd9b79c), hair: toon(0x3a2f2a), blue: toon(0x2f6fb5), green: toon(0x3f9a5a), wood: toon(0xb08a5e),
};
export const HIP = 2.3, [THIGH, SHIN, ANKLE] = [1.1, 1.05, .2], [UPPER, FORE] = [.8, .72];

// ---------------------------------------------------------------- shapes for the shells
const pod = (pts, m, sx = 1, sz = 1) => { const o = lathe(pts, m, 0, Math.PI * 2, 20); o.scale.set(sx, 1, sz); return o; };
// a rounded plate, seen from the front. pts go down the right edge, and the left edge mirrors them
const slab = (pts, d, b, m, z = 0) => { const g = new T.ExtrudeGeometry(new T.Shape([...pts, ...pts.slice().reverse().map(([x, y]) => [-x, y])].map(p => new T.Vector2(...p))), { depth: Math.max(.01, d - 2 * b), bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 4, bevelOffset: -b }); g.translate(0, 0, -(d - 2 * b) / 2); return mesh(g, m, 0, 0, z); };
const face = (r, m, w = 2.3, from = .5, tall = 1.75) => mesh(new T.SphereGeometry(r, 24, 18, Math.PI / 2 - w / 2, w, from, tall), m);
const knob = (r, m, x, y, z, w = .2) => rot(cyl(r, w, m, x, y, z, r, 18), 0, 0, Math.PI / 2);
const digits = (n, L, r, m, gap = .056) => Array.from({ length: n }, (_, i) => at(mesh(new T.CapsuleGeometry(r, L - r, 3, 8), m), (i - (n - 1) / 2) * gap, -L / 2, 0));

// ---------------------------------------------------------------- what each version is made of. s is 1 for the left side, -1 for the right
const HAND = (m, tip = m) => ({
  palm: () => [slab([[.1, 0], [.125, -.2], [.1, -.24]], .1, .03, m), cyl(.055, .08, skin.joint, 0, .02)], fingers: () => digits(4, .15, .024, m), tips: () => digits(4, .13, .021, tip), thumb: () => digits(1, .16, .027, m),
});
// smooth shells, no loose cables: Gen 2, and the gold V2.5
const shells = m => ({
  pelvis: () => [slab([[.24, .16], [.3, .02], [.13, -.2]], .36, .08, m), [-1, 1].map(s => ball(.17, skin.joint, s * .24, -.02, 0))],
  torso: () => [slab([[.26, .5], [.23, .25], [.25, .02]], .34, .08, skin.joint), slab([[.36, 1.42], [.5, 1.3], [.47, 1], [.32, .58], [.26, .5]], .48, .13, m), slab([[.17, 1.42], [.03, 1.22], [.015, 1.18]], .1, .01, skin.black, .205), box(.014, .66, .02, skin.joint, 0, .9, .236), [-1, 1].map(s => rot(box(.2, .014, .02, skin.joint, s * .22, .86, .234), 0, 0, s * .22)), slab([[.19, .42], [.17, .16]], .1, .03, m, .16), cyl(.11, .2, skin.joint, 0, 1.47), box(.34, .5, .1, skin.joint, 0, 1.02, -.24), [-1, 1].map(s => ball(.19, skin.joint, s * .52, 1.28, 0))],
  head: () => [scaled(ball(.275, m, 0, 0, 0, 28), .86, 1.15, 1, 0, .3, -.02), scaled(face(.29, skin.black), .85, 1.13, 1.02, 0, .3, -.015), cyl(.1, .16, skin.joint, 0, .03)],
  upper: s => [pod([[.02, .13], [.13, .1], [.18, 0], [.165, -.2], [.12, -.52], [.1, -.58]], m), pod([[.09, -.5], [.09, -.76]], skin.joint), knob(.105, skin.joint, 0, -UPPER, 0, .22), knob(.07, m, s * .02, -UPPER, 0, .25)],
  fore: () => [pod([[.09, -.02], [.125, -.14], [.12, -.34], [.085, -.62], [.07, -.66]], m, 1, 1.08), pod([[.06, -.6], [.055, -.72]], skin.joint)],
  ...HAND(skin.joint, skin.black),
  thigh: s => [pod([[.1, .02], [.2, -.06], [.225, -.24], [.19, -.62], [.15, -.86], [.12, -.9]], m, .92, 1.08), pod([[.11, -.8], [.1, -1.05]], skin.joint), knob(.13, skin.joint, 0, -THIGH, 0, .26), knob(.09, m, 0, -THIGH, 0, .3), slab([[.02, -.12], [.05, -.3], [.02, -.75]], .03, .01, skin.joint, .235)],
  shin: () => [pod([[.1, -.04], [.14, -.12], [.165, -.3], [.14, -.58], [.095, -.86], [.085, -.9]], m, .92, 1.1), pod([[.075, -.85], [.07, -1.02]], skin.joint), knob(.085, skin.joint, 0, -SHIN, 0, .2)],
  foot: () => [side([[-.2, -.18], [-.22, -.06], [-.1, .06], [.08, .05], [.3, -.09], [.34, -.18]], .24, m), box(.23, .05, .56, skin.black, 0, -.18, .06)],
  toe: () => [side([[0, -.03], [0, .06], [.14, 0], [.15, -.03]], .22, skin.joint)],
});
const scaled = (o, x, y, z, ...p) => { o.scale.set(x, y, z); o.position.set(...p); return o; };
// a plate seen from the side: points are [forward, up], w is how wide it is
const side = (pts, w, m) => { const g = new T.ExtrudeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p))), { depth: w - .04, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 2, bevelOffset: -.02 }); g.translate(0, 0, -(w - .04) / 2); g.rotateY(-Math.PI / 2); return mesh(g, m); };
const drive = (r, y0, y1, m, x = 0, z = 0) => [cyl(r, y0 - y1, m, x, (y0 + y1) / 2, z), cyl(r * .45, (y0 - y1) + .22, mats.bright, x, (y0 + y1) / 2, z, r * .45, 10)];

const BUILD = {
  gen2: shells(skin.white), gold: shells(skin.gold), grey: shells(skin.grey),
  // the first Optimus of 2022: slim, joints and motors in plain sight, the battery in the chest
  first: { ...shells(skin.grey),
    torso: () => [slab([[.2, .5], [.18, .25], [.22, .02]], .28, .06, skin.joint), slab([[.32, 1.4], [.46, 1.32], [.42, 1.02], [.28, .6]], .36, .08, skin.joint), slab([[.24, 1.24], [.24, .72]], .12, .02, skin.grey, .2), [-.12, 0, .12].map(x => box(.02, .44, .02, skin.black, x, .98, .268)), cyl(.08, .22, mats.dull, 0, 1.48), [-1, 1].map(s => [knob(.17, skin.grey, s * .5, 1.28, 0, .2), tube([[s * .3, 1.3, -.17], [s * .4, 1.02, -.26], [s * .2, .5, -.2], [s * .1, .05, -.16]], .022, mats.cable)])],
    head: () => [scaled(ball(.26, skin.joint, 0, 0, 0, 24), .84, 1.15, 1, 0, .3, -.02), scaled(face(.275, skin.black), .84, 1.15, 1, 0, .3, -.01), [-1, 1].map(s => knob(.1, skin.grey, s * .21, .3, -.04, .05)), cyl(.08, .16, mats.dull, 0, .03)],
    upper: () => [knob(.15, skin.joint, 0, 0, 0, .2), drive(.1, -.08, -.44, skin.grey), rod([.05, -.4, .02], [.04, -.8, 0], .035, skin.joint), rod([-.05, -.4, .02], [-.04, -.8, 0], .035, skin.joint), knob(.1, skin.grey, 0, -UPPER, 0, .2)],
    fore: () => [drive(.085, -.08, -.42, skin.joint), rod([.05, -.3, 0], [.03, -.7, 0], .03, skin.grey), rod([-.05, -.3, 0], [-.03, -.7, 0], .03, skin.grey), tube([[.02, .06, .1], [.03, -.3, .13], [0, -.66, .06]], .016, mats.cable)],
    ...HAND(skin.joint, mats.dull),
    thigh: () => [knob(.17, skin.joint, 0, 0, 0, .28), drive(.115, -.12, -.62, skin.grey, 0, .07), side([[-.09, -.05], [-.02, -.05], [0, -1.05], [-.09, -1.05]], .22, skin.joint), knob(.13, skin.grey, 0, -THIGH, 0, .28), tube([[.12, .05, -.05], [.15, -.4, -.13], [.12, -1, -.1]], .02, mats.cable)],
    shin: () => [drive(.09, -.12, -.52, skin.grey, 0, -.07), side([[0, -.05], [.09, -.05], [.06, -1], [-.03, -1]], .18, skin.joint), knob(.09, skin.grey, 0, -SHIN, 0, .22)] },
  // Bumble C: a bare frame, bought-in motors, cables everywhere
  bumble: {
    pelvis: () => [box(.62, .12, .26, mats.dull, 0, .05), box(.3, .22, .3, skin.joint, 0, -.02), [-1, 1].map(s => [knob(.15, mats.dark, s * .26, 0, 0, .16), tube([[s * .1, .1, -.16], [s * .3, -.02, -.24], [s * .3, -.24, -.12]], .02, mats.cable)])],
    torso: () => [[-1, 1].map(s => [rod([s * .16, .1, .1], [s * .4, 1.34, .14], .03, mats.dull), rod([s * .16, .1, -.12], [s * .4, 1.34, -.16], .03, mats.dull), rod([s * .4, 1.34, .14], [s * .4, 1.34, -.16], .03, mats.dull), knob(.16, mats.dark, s * .5, 1.28, 0, .18)]), [1.34, .95, .55].map((y, i) => [box(.84 - i * .2, .05, .05, mats.dull, 0, y, .14 - i * .015), box(.84 - i * .2, .05, .05, mats.dull, 0, y, -.16 + i * .015)]), box(.42, .36, .2, skin.night, 0, 1.08, -.02), box(.3, .24, .2, mats.dark, 0, .66, 0), box(.2, .06, .02, skin.red, 0, 1.16, .09), cyl(.05, .24, mats.dull, 0, 1.46),
      [[.22, .2], [-.2, .22], [.08, .24], [-.1, .19], [.3, -.2], [-.28, -.22]].map(([x, z], i) => tube([[x * 1.4, 1.3, z * .7], [x * 1.7, .98, z * 1.25], [x * .5, .7 - i * .03, z * 1.3], [x * .8, .1, z * .6]], .018, i % 3 ? mats.cable : skin.red, .4))],
    head: () => [box(.34, .3, .24, skin.night, 0, .28), box(.3, .2, .02, skin.black, 0, .28, .13), [-.09, .09].map(x => rot(cyl(.032, .03, mats.bright, x, .32, .145), Math.PI / 2)), rod([0, 0, 0], [0, .16, 0], .05, mats.dull), tube([[.12, .3, -.12], [.2, .12, -.2], [.12, -.12, -.16]], .018, mats.cable)],
    upper: () => [knob(.14, mats.dark, 0, 0, 0, .22), rod([.07, 0, 0], [.07, -.8, 0], .028, mats.dull), rod([-.07, 0, 0], [-.07, -.8, 0], .028, mats.dull), cyl(.08, .26, mats.copper, 0, -.36), knob(.11, mats.dark, 0, -.8, 0, .22), tube([[.1, .06, .08], [.16, -.36, .13], [.1, -.8, .06]], .018, mats.cable)],
    fore: () => [rod([.055, 0, 0], [.045, -.72, 0], .025, mats.dull), rod([-.055, 0, 0], [-.045, -.72, 0], .025, mats.dull), box(.1, .22, .12, mats.dark, 0, -.3), tube([[.08, 0, .06], [.12, -.3, .1], [.03, -.7, .05]], .015, mats.cable)],
    ...HAND(mats.dull, mats.dark),
    thigh: () => [knob(.17, mats.dark, 0, 0, 0, .3), [[.1, .06], [-.1, .06], [.1, -.06], [-.1, -.06]].map(([x, z]) => rod([x, 0, z], [x * .9, -1.1, z], .026, mats.dull)), cyl(.095, .36, mats.copper, 0, -.42), knob(.13, mats.dark, 0, -1.1, 0, .28), tube([[.14, 0, -.1], [.2, -.5, -.16], [.13, -1.1, -.08]], .022, mats.cable), tube([[-.12, 0, .1], [-.17, -.5, .15], [-.12, -1.05, .1]], .016, skin.red)],
    shin: () => [[[.08, .05], [-.08, .05], [0, -.07]].map(([x, z]) => rod([x, 0, z], [x * .8, -1.05, z * .8], .026, mats.dull)), cyl(.07, .3, mats.copper, 0, -.4), knob(.1, mats.dark, 0, -1.05, 0, .22), tube([[.12, 0, -.06], [.16, -.5, -.12], [.08, -1, -.05]], .018, mats.cable)],
    foot: () => [box(.24, .05, .62, mats.dull, 0, -.175, .07), box(.12, .16, .2, mats.dark, 0, -.08, 0)], toe: () => [box(.24, .05, .1, skin.night, 0, 0, .05)] },
  // the dancer in the costume of 2021: a human body, soft cloth, a glossy hood
  suit: {
    pelvis: () => [slab([[.26, .2], [.33, 0], [.2, -.24]], .42, .16, skin.cloth), [-1, 1].map(s => ball(.2, skin.cloth, s * .19, -.06, 0))],
    torso: () => [slab([[.3, 1.42], [.5, 1.3], [.45, .95], [.31, .45], [.31, 0]], .44, .18, skin.cloth), slab([[.13, 1.42], [.17, 1.2], [.1, .5], [.12, .02]], .1, .03, skin.night, .19), [-1, 1].map(s => ball(.17, skin.cloth, s * .5, 1.28, 0)), cyl(.12, .2, skin.night, 0, 1.45)],
    head: () => [scaled(ball(.28, skin.cloth, 0, 0, 0, 28), .86, 1.14, 1, 0, .3, 0), scaled(face(.292, skin.black, 2.5, .35, 2.1), .86, 1.13, 1, 0, .3, .01), cyl(.11, .16, skin.night, 0, .03)],
    upper: () => [pod([[.02, .16], [.16, .06], [.155, -.2], [.12, -.6], [.115, -.8], [.02, -.9]], skin.cloth)], fore: () => [pod([[.02, .1], [.115, 0], [.125, -.18], [.085, -.6], [.075, -.72]], skin.cloth)], ...HAND(skin.night),
    thigh: () => [pod([[.02, .16], [.19, .02], [.215, -.2], [.17, -.7], [.145, -1.1], [.02, -1.22]], skin.cloth)], shin: () => [pod([[.02, .12], [.145, 0], [.165, -.26], [.12, -.7], [.09, -1.05]], skin.cloth)],
    foot: () => [side([[-.18, -.2], [-.18, 0], [-.05, .1], [.1, .06], [.34, -.08], [.36, -.2]], .22, skin.night)], toe: () => [side([[0, -.03], [0, .05], [.1, 0], [.1, -.03]], .2, skin.night)] },
};
const person = (top, legs = skin.trousers, hair = skin.hair) => ({ ...BUILD.suit,
  pelvis: () => [slab([[.26, .2], [.33, 0], [.2, -.24]], .42, .16, legs), [-1, 1].map(s => ball(.2, legs, s * .19, -.06, 0))],
  torso: () => [slab([[.28, 1.42], [.5, 1.3], [.45, .95], [.34, .45], [.35, -.06]], .46, .18, top), [-1, 1].map(s => ball(.17, top, s * .5, 1.28, 0)), cyl(.1, .22, skin.face, 0, 1.48)],
  head: () => [scaled(ball(.26, skin.face, 0, 0, 0, 24), .85, 1.12, .95, 0, .3, .01), scaled(mesh(new T.SphereGeometry(.285, 24, 12, 0, Math.PI * 2, 0, 1.45), hair), .86, 1.08, 1, 0, .32, -.03), scaled(face(.28, hair, 2.8, 1.3, .9), -.86, 1, -.98, 0, .32, -.02), ball(.04, skin.face, 0, .27, .25)],
  upper: () => [pod([[.02, .16], [.155, .06], [.15, -.2], [.12, -.6], [.115, -.8], [.02, -.9]], top)], fore: () => [pod([[.02, .1], [.115, 0], [.12, -.18], [.095, -.5]], top), pod([[.07, -.45], [.06, -.72]], skin.face)], ...HAND(skin.face),
  thigh: () => [pod([[.02, .16], [.19, .02], [.2, -.2], [.16, -.7], [.14, -1.1], [.02, -1.22]], legs)], shin: () => [pod([[.02, .12], [.14, 0], [.15, -.26], [.12, -.7], [.11, -1.02]], legs)] });
Object.assign(BUILD, { person: person(skin.shirt), guest: person(skin.wood, skin.shirt), staff: person(skin.night, skin.night), trainer: person(skin.night, skin.night) });

// ---------------------------------------------------------------- the figure
const made = new Map(), part = (style, name, s) => { const k = style + name + s; if (!made.has(k)) made.set(k, bake(grp(BUILD[style][name](s)))); return made.get(k).clone(); };
const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), M = new T.Matrix4();
// turns a part so that it hangs from `a` towards `b`, with its front towards `front`
function aim(o, a, b, front) { Y.copy(a).sub(b).normalize(); Z.copy(front).addScaledVector(Y, -front.dot(Y)); if (Z.lengthSq() < 1e-6) Z.set(0, 0, 1); Z.normalize(); X.crossVectors(Y, Z); o.quaternion.setFromRotationMatrix(M.makeBasis(X, Y, Z)); }
// the elbow or knee between a and b, on the side of `pole`. b is pulled in when it is out of reach
function bend(a, b, l1, l2, pole, k) { C.copy(b).sub(a); let d = C.length(); const max = (l1 + l2) * .999; if (d > max) { b.copy(a).addScaledVector(C, max / d); d = max; } d = Math.max(d, Math.abs(l1 - l2) + .02); C.normalize(); const q = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - q * q)); X.copy(pole).addScaledVector(C, -pole.dot(C)).normalize(); return k.copy(a).addScaledVector(C, q).addScaledVector(X, h); }

export const REST = { x: 0, y: 0, z: 0, turn: 0, tip: 0, roll: 0, hip: [0, HIP, 0], lean: 0, side: 0, twist: 0, look: [0, 0, 0], L: [.7, 1.98, .12], R: [-.7, 1.98, .12], spin: null, down: null, elbows: [.5, -.6, -1], curl: [.35, .35], fl: [.22, 0, 0, 0, 0], fr: [-.22, 0, 0, 0, 0] };
// hands: false leaves out the forearms and hands. ghost: see-through. headset and gloves: for an operator
export function figure(style = 'gen2', { hands = true, ghost, headset, gloves } = {}) {
  const g = new T.Group(), body = new T.Group(), P = (n, s = 0) => part(style, n, s), seg = { pelvis: P('pelvis'), torso: P('torso'), head: P('head') }; g.add(body); body.add(seg.pelvis, seg.torso); seg.head.position.set(0, 1.5, .02); seg.torso.add(seg.head); seg.head.rotation.order = 'YXZ';
  if (headset) seg.head.add(bake(grp(box(.44, .2, .2, skin.night, 0, .33, .22), box(.36, .12, .02, skin.red, 0, .33, .325), rot(mesh(new T.TorusGeometry(.26, .025, 6, 24), skin.night, 0, .34, 0), Math.PI / 2))));
  const limbs = [1, -1].map(s => {
    const o = { s, thigh: P('thigh', s), shin: P('shin', s), foot: P('foot', s), toe: P('toe', s), upper: P('upper', s), fore: P('fore', s), palm: P('palm', s), fingers: P('fingers', s), tips: P('tips', s), thumb: P('thumb', s), grip: new T.Object3D() };
    o.toe.position.set(0, -.155, .34); o.foot.add(o.toe); o.fingers.position.set(0, -.23, 0); o.tips.position.set(0, -.15, 0); o.fingers.add(o.tips); o.thumb.position.set(-s * .1, -.07, -.02); o.grip.position.set(0, -.27, -.09); o.palm.add(o.fingers, o.thumb, o.grip);
    if (gloves) [o.palm, o.fingers, o.tips, o.thumb].forEach(p => p.children.forEach(m => { if (m.isMesh) m.material = skin.red; })); body.add(o.thigh, o.shin, o.foot, o.upper); if (hands) body.add(o.fore, o.palm); return o;
  });
  if (ghost) g.traverse(m => { if (m.isMesh) { m.material = ghost === true ? skin.ghost : ghost; m.castShadow = m.receiveShadow = false; } });
  const u = g.userData = { H: 4.5, seg, limbs, body, p: REST };
  u.pose = q => {
    const p = u.p = { ...REST, ...q }; g.position.set(p.x, p.y, p.z); g.rotation.set(0, p.turn, 0); body.rotation.set(p.tip, 0, p.roll);
    seg.pelvis.position.set(...p.hip); seg.pelvis.rotation.set(p.lean * .3, p.twist * .3, p.side * .4, 'YXZ'); seg.torso.position.set(p.hip[0], p.hip[1] + .08, p.hip[2]); seg.torso.rotation.set(p.lean, p.twist, p.side, 'YXZ'); seg.head.rotation.set(p.look[1], p.look[0], p.look[2] || 0); seg.pelvis.updateMatrix(); seg.torso.updateMatrix();
    limbs.forEach((o, i) => {
      const f = i ? p.fr : p.fl, h = i ? p.R : p.L; A.set(o.s * .22, -.02, 0).applyMatrix4(seg.pelvis.matrix); B.set(f[0], f[1] + ANKLE, f[2]); const yaw = f[4] || 0, front = new T.Vector3(Math.sin(yaw) + (p.open || 0) * o.s, .05, Math.cos(yaw)), k = bend(A, B, THIGH, SHIN, front, new T.Vector3());
      o.thigh.position.copy(A); aim(o.thigh, A, k, front); o.shin.position.copy(k); aim(o.shin, k, B, front); o.foot.position.copy(B); o.foot.rotation.set(f[3] || 0, yaw, 0, 'YXZ'); o.toe.rotation.x = -Math.max(0, f[3] || 0) * .8;
      A.set(o.s * .56, 1.26, 0).applyMatrix4(seg.torso.matrix); B.set(...h); const pole = new T.Vector3(o.s * p.elbows[0], p.elbows[1], p.elbows[2]).applyEuler(seg.torso.rotation), e = bend(A, B, UPPER, FORE, pole, new T.Vector3()); pole.negate();
      o.upper.position.copy(A); aim(o.upper, A, e, pole); o.fore.position.copy(e); aim(o.fore, e, B, pole); o.palm.position.copy(B);
      const d = p.down?.[i]; if (d) { X.set(...d); A.copy(B).add(X); aim(o.palm, B, A.clone(), pole); } else o.palm.quaternion.copy(o.fore.quaternion); const spin = p.spin ? p.spin[i] : (i ? q?.R : q?.L) ? 0 : 1.3; if (spin) o.palm.rotateY(o.s * spin);
      const c = p.curl[i]; o.fingers.rotation.x = c * 1.15; o.tips.rotation.x = c * 1.25; o.thumb.rotation.set(c * .7, 0, -o.s * (.85 - c * .5));
    }); return p;
  };
  // where the hand holds something, in the space of the scene
  u.grip = (i, root) => { root.updateWorldMatrix(true, false); g.updateWorldMatrix(true, true); return root.worldToLocal(limbs[i].grip.getWorldPosition(new T.Vector3())); };
  u.pose({}); return g;
}
// a figure that never moves, joined into a few meshes
export const statue = (style, p, o) => { const f = figure(style, o); f.userData.pose(p); return bake(grp(f)); };

// a point of the scene, as the figure at p sees it
export const local = (p, [x, y, z]) => { const dx = x - (p.x || 0), dz = z - (p.z || 0), c = Math.cos(p.turn || 0), s = Math.sin(p.turn || 0); return [dx * c - dz * s, y - (p.y || 0), dx * s + dz * c]; };
// both poses mixed, for moving from one to the other
export function mix(a, b, q) { a = { ...REST, ...a }; b = { ...REST, ...b }; const o = {}; for (const k in { ...a, ...b }) { const m = a[k], n = b[k]; o[k] = typeof m === 'number' && typeof n === 'number' ? lerp(m, n, q) : k !== 'down' && k !== 'spin' && Array.isArray(m) && Array.isArray(n) ? n.map((v, i) => lerp(m[i] ?? 0, v, q)) : q < .5 ? m : n; } return o; }
export const poses = (t, ...list) => { if (t <= list[0][0]) return { ...list[0][1] }; for (let i = 1; i < list.length; i++) if (t < list[i][0]) return mix(list[i - 1][1], list[i][1], ease((t - list[i - 1][0]) / (list[i][0] - list[i - 1][0]))); return { ...list.at(-1)[1] }; };

// Walking. d is the distance walked, so the feet never slide. ground(d) is the height of the floor there, seen from the start
export function walk(d, { step = .8, lift = .16, hip = HIP - .1, swing = .5, wide = .2, flat, run = 0, lean = .04, ground, sway = .05 } = {}) {
  const c = d / (2 * step), stance = lerp(.56, .34, run), foot = (off, s) => {
    const n = c + off, k = Math.floor(n), f = n - k, len = 2 * step * stance; let z, y = 0, a = 0;
    if (f < stance) { const q = f / stance; z = len / 2 - q * len; if (!flat) a = q < .2 ? -(1 - q / .2) * .3 * (1 - run) : q > .7 ? (q - .7) / .3 * (.45 + run * .3) : 0; } else { const q = (f - stance) / (1 - stance), e = ease(q); z = -len / 2 + e * len; y = Math.sin(Math.PI * q) ** .8 * (lift + run * .5); if (!flat) a = q < .5 ? (.45 + run * .7) * (1 - q / .5) : -(q - .5) / .5 * .3 * (1 - run); }
    if (a > 0) y += Math.sin(a) * .3; if (ground) { const land = f < stance ? 0 : 1, here = d + z; y += land ? Math.max(ground(here), lerp(ground(d - len / 2), ground(d + len / 2), (f - stance) / (1 - stance))) : ground(here); } return [s * wide, y, z, a, 0]; };
  const w = c * Math.PI * 2, r = Math.sin(w + .9), bob = Math.abs(Math.sin(w + .6)), arm = s => run ? [s * .62, 2.62 - .1 * s * r + .1, .3 - s * r * swing * 1.1] : [s * (.68 - .04 * run), 2 + Math.abs(r) * .06, .14 - s * r * swing];
  return { hip: [Math.sin(w + .5) * sway, hip + bob * .05 + (ground ? ground(d) : 0) + run * bob * .1, 0], lean: lean + run * .16, twist: r * -.12, look: [0, run * -.1, 0], fl: foot(0, 1), fr: foot(.5, -1), L: arm(1), R: arm(-1), spin: [1.3, 1.3], curl: run ? [.8, .8] : [.4, .4] };
}

// the third generation, which nobody outside Tesla has seen: a walking sheet
export function covered(m = skin.cloth) {
  const n = 96, rows = [[0, 4.5], [.16, 4.47], [.27, 4.34], [.31, 4.1], [.3, 3.9], [.4, 3.74], [.62, 3.56], [.7, 3.2], [.72, 2.5], [.78, 1.7], [.86, .9], [.94, .3], [.97, .16]], pts = new Float32Array((n + 1) * rows.length * 3), g = new T.BufferGeometry(), idx = []; for (let j = 0; j < rows.length - 1; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const pos = new T.BufferAttribute(pts, 3); g.setAttribute('position', pos); g.setIndex(idx); const o = mesh(g, m), w = new T.Group(); m.side = T.DoubleSide; o.castShadow = true; o.frustumCulled = false; w.add(o);
  w.userData.pose = ({ x = 0, z = 0, turn = 0, d = 0 }) => { const r = Math.sin(d / 1.6 * Math.PI * 2); rows.forEach(([R, y], j) => { const low = clamp((3.4 - y) / 3.2); for (let i = 0; i <= n; i++) { const a = i / n * Math.PI * 2, fold = 1 + low * (.09 * Math.sin(a * 9 + y * .7) + .05 * Math.sin(a * 14 + 1 + r * .6)), knee = low * .24 * Math.max(0, Math.cos(a) * (.5 + .5 * Math.sign(Math.sin(a)) * r)); pos.setXYZ(j * (n + 1) + i, Math.sin(a) * R * fold * (y > 3.7 ? .9 : 1.05), y + Math.abs(r) * .04, Math.cos(a) * R * fold * (y > 3.7 ? 1 : .66) + knee); } }); pos.needsUpdate = true; g.computeVertexNormals(); w.position.set(x, 0, z); w.rotation.y = turn; };
  w.userData.pose({}); return w;
}

// ---------------------------------------------------------------- the hands, large, for the November 2024 entry
// joints: how many bend in each finger. New: tendons run down to motors in the forearm. Old: motors sit in the palm
export function bigHand(fresh) {
  const g = new T.Group(), m = fresh ? skin.white : skin.grey, fingers = [], bones = [.62, .42, .32];
  const still = [slab([[.52, 1.35], [.6, 1.1], [.5, .2], [.34, 0]], .3, .1, skin.joint), slab([[.46, 1.25], [.52, 1.05], [.42, .26], [.3, .1]], .08, .03, m, -.16), cyl(.24, .3, mats.dull, 0, -.08)];
  if (fresh) { still.push(pod([[.24, -.2], [.3, -.3], [.3, -.36]], skin.joint), pod([[.3, -2.2], [.3, -2.3], [.2, -2.4]], skin.joint), [-1, 1].map(s => rod([s * .28, -.3, -.12], [s * .28, -2.3, -.12], .035, mats.dull)), Array.from({ length: 10 }, (_, i) => { const x = (i % 5 - 2) * .115, y = i < 5 ? -1 : -1.75; return [cyl(.05, .55, mats.copper, x, y, .02), cyl(.054, .1, skin.joint, x, y + .28, .02)]; })); }
  else still.push(pod([[.24, -.2], [.27, -.3], [.24, -1.2], [.2, -2.4]], skin.grey), [-.3, -.1, .1, .3].map(x => cyl(.075, .42, mats.copper, x, .72, .17)), [0, 1].map(i => cyl(.075, .42, mats.copper, -.2 + i * .2, .3, .17)));
  g.add(bake(grp(still)));
  const finger = (x, y, k, thumb) => { let p = g, L = 0; const chain = bones.map((b, j) => { const o = new T.Group(); o.position.set(j ? 0 : x, j ? L : y, j ? 0 : .02); const len = b * k; o.add(bake(grp(mesh(new T.CapsuleGeometry(.082 - j * .009, len - .1, 4, 12), m, 0, len / 2, -.01), knob(.09 - j * .008, skin.joint, 0, 0, 0, .19), j === 2 || fresh ? scaled(ball(.07 - j * .006, skin.black, 0, 0, 0), .9, 2, .6, 0, len * .55, .06) : null))); p.add(o); p = o; L = len; return o; }); if (thumb) { chain[0].rotation.order = 'ZXY'; } fingers.push(chain); };
  [-.42, -.14, .14, .42].forEach((x, i) => finger(x, 1.34 - Math.abs(i - 1.4) * .05, [.9, 1.05, 1, .82][i])); finger(-.52, .5, .9, true);
  // the tendons, from each fingertip side to its own motor
  const cords = fresh ? [-.42, -.14, .14, .42].flatMap((x, i) => [-.04, .04].map((d, k) => tube([[x + d, 1.34, .15], [x * .7 + d, .7, .19], [x * .45 + d, 0, .14], [(i + k * .4 - 1.6) * .16, -.72, .04]], .014, mats.bright, .4))) : []; if (cords.length) g.add(bake(grp(cords)));
  // c: how far the hand is closed. each: extra bend of every finger
  g.userData.curl = (c, each = [0, 0, 0, 0, 0]) => fingers.forEach((f, i) => { const q = clamp(c + each[i]), t = i === 4; if (t) { f[0].rotation.set(.3 + q * .75, 0, 1 - q * .25); f[1].rotation.x = q * .5; f[2].rotation.x = q * .5; } else { f[0].rotation.set(q * 1.05, 0, (1.5 - i) * -.05 * (fresh ? 1 - q : .3) * -1); f[1].rotation.x = q * 1.2; f[2].rotation.x = q * .75; } });
  g.userData.curl(0); return g;
}
