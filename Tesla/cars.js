// The cars, at one unit to the metre, nose towards +x, standing on y = 0. Real lengths, wheelbases and heights.
// A body is two smooth shells, the lower body and the cabin. Windows, doors, lamps and wheel arches are drawn on a picture
// that is projected onto the shells from the side, the top, the front and the back.
import * as T from 'three';
import { mats, mesh, box, cyl, ball, ring, lathe, rot, at, grp, rod, bake, clamp, lerp } from '../shared/kit.js';

export const std = (color, roughness, metalness = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...o });
export const cm = {
  rubber: std(0x17181a, .9), rim: std(0xb9bdc2, .3, .9), darkRim: std(0x3a3d42, .4, .8), disc: std(0xc9b98e, .35, .85), well: std(0x0b0c0d, 1), glass: std(0x0d1114, .08, .3), seat: std(0x26282b, .8), white: std(0xf1f1ef, .45), lamp: new T.MeshBasicMaterial({ color: 0xf6fbff }), tail: new T.MeshBasicMaterial({ color: 0xe4002b }),
  van: std(0xc4c9cd, .5, .1), pack: std(0x7d8389, .5, .5), motor: std(0xaeb3b8, .35, .85), orange: std(0xf08a24, .6), steel: std(0xbfc3c6, .36, .85, { flatShading: true }), see: new T.MeshStandardMaterial({ color: 0x9fb0bd, roughness: .2, transparent: true, opacity: .22, depthWrite: false }),
};

// a smooth curve through [x, y] points, x growing
export const curve = pts => x => {
  if (x <= pts[0][0]) return pts[0][1]; if (x >= pts.at(-1)[0]) return pts.at(-1)[1]; const i = pts.findIndex(p => x < p[0]), a = pts[i - 1], b = pts[i], h = b[0] - a[0], q = (x - a[0]) / h;
  const d = k => (pts[k + 1][1] - pts[k][1]) / (pts[k + 1][0] - pts[k][0]), sl = k => { if (k <= 0) return d(0); if (k >= pts.length - 1) return d(pts.length - 2); const m = d(k - 1), n = d(k); return m * n <= 0 ? 0 : 2 * m * n / (m + n); };
  const q2 = q * q, q3 = q2 * q; return (2 * q3 - 3 * q2 + 1) * a[1] + (q3 - 2 * q2 + q) * h * sl(i - 1) + (-2 * q3 + 3 * q2) * b[1] + (q3 - q2) * h * sl(i);
};

// ---- the shells
const SIDE = 0, TOP = 1, FRONT = 2, BACK = 3, CABIN = 4, ROOF = 5, SIZE = innerWidth < 700 ? 1024 : 1536;
function shell(nx, nv, at3, c, flat) {
  const pos = [], idx = []; for (let i = 0; i <= nx; i++) for (let j = -nv; j <= nv; j++) pos.push(...at3(i / nx, Math.abs(j) / nv, j < 0 ? -1 : 1));
  const w = 2 * nv + 1; for (let i = 0; i < nx; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + 1, d = a + w, e = d + 1; idx.push(a, b, d, b, e, d); }
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g = g.toNonIndexed();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2), k = c.k, m = c.k2;
  for (let i = 0; i < p.count; i += 3) {
    let x = 0, y = 0, z = 0; for (let j = 0; j < 3; j++) { x += n.getX(i + j); y += n.getY(i + j); z += Math.abs(n.getZ(i + j)); }
    // the cabin splits at the edge of the roof, the lower body by the way each piece faces
    const col = (i / 6 | 0) % (w - 1), view = flat ? (Math.abs(col + .5 - nv) / nv < flat ? ROOF : CABIN) : z > Math.abs(x) * 1.05 && z > y * .8 ? SIDE : Math.abs(x) > Math.max(.0, y) * 1.7 ? (x > 0 ? FRONT : BACK) : TOP;
    for (let j = 0; j < 3; j++) { const X = p.getX(i + j), Y = p.getY(i + j), Z = p.getZ(i + j); const [u, v] = c.uv(view, X, Y, view === TOP || view === ROOF ? Math.abs(Z) : Z); uv[(i + j) * 2] = u / SIZE; uv[(i + j) * 2 + 1] = 1 - v / SIZE; }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2)); return g;
}
// where each view sits on the picture. Both sides of the car share one half, so every view from above is only half as tall
function frame(c) {
  const x0 = c.back, k = .84 * (SIZE - 60) / (c.front - x0), gap = 8, half = c.wide / 2 * k + gap * 2, side = c.tall * k + gap * 2, cabin = (c.tall - .62) * k + gap * 2;
  const y = [0, side, side + half, side + half + cabin, side + half * 2 + cabin], end = SIZE - y[4], k2 = Math.min((end - gap * 2) / c.tall, (SIZE / 2 - 40) / c.wide), X = x => 30 + (x - x0) * k;
  const rect = { [SIDE]: [0, y[0], SIZE, side], [TOP]: [0, y[1], SIZE, half], [CABIN]: [0, y[2], SIZE, cabin], [ROOF]: [0, y[3], SIZE, half], [FRONT]: [0, y[4], SIZE / 2, end], [BACK]: [SIZE / 2, y[4], SIZE / 2, end] };
  return { k, k2, rect, uv: (v, x, y1, z) => v === SIDE ? [X(x), side - gap - y1 * k] : v === TOP ? [X(x), y[1] + gap + z * k] : v === CABIN ? [X(x), y[3] - gap - (y1 - .62) * k] : v === ROOF ? [X(x), y[3] + gap + z * k] : [(v === FRONT ? SIZE * .25 : SIZE * .75) + z * k2, y[4] + gap + (c.tall - y1) * k2] };
}

const cache = new Map();
export function shape(name, lite) {
  const id = name + (lite ? '-' : ''); if (cache.has(id)) return cache.get(id); const c = CARS[name], top = curve(c.top), roof = curve(c.roof), low = curve(c.low), f = frame(c), hw = c.wide / 2, [ca, cb] = [c.roof[0][0], c.roof.at(-1)[0]];
  // seen from above: full width in the middle, rounded towards both ends
  const plan = x => { const e = x > 0 ? clamp((x - (c.front - c.nose)) / c.nose) : clamp(((c.back + c.rump) - x) / c.rump), n = x > 0 ? c.noseP || 2.3 : c.rumpP || 2.6, tip = x > 0 ? c.tip ?? .5 : c.tailTip ?? .7; return hw * (tip + (1 - tip) * (1 - e ** n) ** (1 / n)); };
  const lower = (u, v, s) => {
    // stations bunch up at both ends, where the body turns
    const e = .5 - .5 * Math.cos(Math.PI * u), x = lerp(c.back, c.front, lerp(u, e, .75)), w = plan(x), t = top(x), b = low(x), mid = lerp(b, t, .55); let y, z;
    if (v < .55) { const a = v / .55 * Math.PI / 2, n = 2 / (c.square || 4.4); z = w * Math.sin(a) ** n; y = mid + (t - mid) * Math.cos(a) ** n; } else { const q = (v - .55) / .45; z = w * (1 - .075 * q ** 2.2 + (c.waist || .02) * Math.sin(q * Math.PI) * -1); y = lerp(mid, b, q); }
    if (v < .55) for (const [wx, k] of [[c.axle[0], c.haunch ?? .04], [c.axle[1], c.fender ?? .04]]) y += k * Math.exp(-(((x - wx) / .42) ** 2)) * Math.exp(-((((z / w) - .8) / .2) ** 2));
    // both ends close with a soft cap
    const k = u > .96 ? (u - .96) / .04 : u < .04 ? 1 - u / .04 : 0, r = Math.sqrt(Math.max(0, 1 - k * k)); return [x + (k ? Math.sign(x) * .05 * (1 - r) * (1 - k) : 0), lerp(lerp(b, t, .5), y, r), z * s * r];
  };
  const cabin = (u, v, s) => {
    const x = lerp(ca, cb, u), base = top(x) - .07, r = Math.max(base, roof(x)), h = r - base, full = c.roofHigh - .9, wb = plan(x) * (c.shoulder || .9), wr = lerp(wb, hw * (c.roofW || .64), clamp(h / full)); let y, z;
    if (v < .45) { const a = v / .45 * Math.PI / 2 * .8, n = 2 / 3.4; z = wr * (Math.sin(a) / Math.sin(Math.PI * .4)) ** .75; y = r - h * .13 * (1 - Math.cos(a) ** n) / (1 - Math.cos(Math.PI * .4) ** n); } else { const q = (v - .45) / .55, y0 = r - h * .13; y = lerp(y0, base, q); z = lerp(wr, wb, q ** .85); }
    return [x, y, z * s];
  };
  const r = { c, f, plan, top, roof, low, lower: lite ? shell(44, 9, lower, f) : shell(120, 26, lower, f), cabin: lite ? shell(30, 9, cabin, f, .45) : shell(90, 22, cabin, f, .45) }; cache.set(id, r); return r;
}

// ---- the picture on the shells
const PAINT = new Map();
function paint(name, color) {
  const id = name + color; if (PAINT.has(id)) return PAINT.get(id); const c = CARS[name], { f } = shape(name, true), cv = document.createElement('canvas'); cv.width = cv.height = SIZE; const g = cv.getContext('2d'); g.fillStyle = color; g.fillRect(0, 0, SIZE, SIZE); g.lineJoin = g.lineCap = 'round';
  const line = (view, pts, { fill, stroke, w = .008, close = true, smooth } = {}) => {
    const q = pts.map(p => view === SIDE || view === CABIN ? f.uv(view, p[0], p[1], 0) : view === TOP || view === ROOF ? f.uv(view, p[0], 0, p[1]) : f.uv(view, 0, p[1], p[0])); g.save(); g.beginPath(); g.rect(...f.rect[view]); g.clip(); g.beginPath();
    if (smooth) { const n = q.length, md = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.moveTo(...md(q[n - 1], q[0])); q.forEach((p, i) => g.quadraticCurveTo(...p, ...md(p, q[(i + 1) % n]))); } else q.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p));
    if (close) g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = w * (view === FRONT || view === BACK ? f.k2 : f.k); g.stroke(); } g.restore();
  };
  // windows belong to the cabin only, everything else to both shells
  const GLASS = '#0b0e11', SEAM = 'rgba(0,0,0,.62)', roofOnly = [GLASS, '#101316', '#15171a', '#141518'], over = (low, high) => (p, o) => { if (!roofOnly.includes(o.fill)) line(low, p, o); line(high, p, o); }, both = view => (p, o) => { line(view, p, o); line(view, p.map(([z, y]) => [-z, y]), o); }, top = over(TOP, ROOF);
  c.draw({ side: over(SIDE, CABIN), top, top2: top, front: (p, o) => line(FRONT, p, o), front2: both(FRONT), back: (p, o) => line(BACK, p, o), back2: both(BACK), GLASS, SEAM, color });
  // the sill, then the wheel arches as holes
  const arch = c.wheel / 2 + (c.arch ?? .045); c.axle.forEach(x => { const [X, Y] = f.uv(SIDE, x, c.wheel / 2, 0); g.save(); g.beginPath(); g.rect(...f.rect[SIDE]); g.clip(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(X, Y, arch * f.k, 0, Math.PI * 2); g.rect(X - arch * f.k, Y, arch * 2 * f.k, f.k); g.fill(); g.restore(); });
  const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; const m = new T.MeshPhysicalMaterial({ map: tx, roughness: .32, metalness: .15, clearcoat: .8, clearcoatRoughness: .08, alphaTest: .5, side: T.DoubleSide }); PAINT.set(id, m); return m;
}

// ---- wheels
const WHEEL = {
  five: r => Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2; return at(rot(box(r * .16, r * .8, .03, cm.rim), 0, 0, a), -Math.sin(a) * r * .4, Math.cos(a) * r * .4, .085); }),
  ten: r => Array.from({ length: 10 }, (_, i) => { const a = i / 10 * Math.PI * 2; return at(rot(box(r * .09, r * .82, .03, cm.rim), 0, 0, a), -Math.sin(a) * r * .4, Math.cos(a) * r * .4, .085); }),
  turbine: r => Array.from({ length: 9 }, (_, i) => { const a = i / 9 * Math.PI * 2; return at(rot(box(r * .2, r * .84, .02, cm.darkRim), 0, .5, a), -Math.sin(a) * r * .4, Math.cos(a) * r * .4, .08); }),
  aero: r => [rot(cyl(r * .8, .03, cm.darkRim, 0, 0, .075), Math.PI / 2), ...Array.from({ length: 5 }, (_, i) => { const a = i / 5 * Math.PI * 2; return at(rot(box(r * .3, r * .5, .02, cm.rim), 0, 0, a + .25), -Math.sin(a) * r * .48, Math.cos(a) * r * .48, .09); })],
  disc: r => [rot(cyl(r * .9, .03, cm.disc, 0, 0, .09), Math.PI / 2), rot(ring(r * .55, .008, cm.darkRim, 0), 0, 0, 0)].map((o, i) => (i && o.position.set(0, 0, .108), o)),
  truck: r => [rot(cyl(r * .72, .03, cm.darkRim, 0, 0, .1), Math.PI / 2), ...Array.from({ length: 6 }, (_, i) => { const a = i / 6 * Math.PI * 2; return at(rot(box(r * .34, r * .3, .03, cm.rubber), 0, 0, a), -Math.sin(a) * r * .5, Math.cos(a) * r * .5, .11); })],
  semi: r => [rot(cyl(r * .62, .03, cm.rim, 0, 0, .1), Math.PI / 2), rot(cyl(r * .2, .08, cm.darkRim, 0, 0, .12), Math.PI / 2)],
};
const wheels = new Map();
export function wheel(d, kind = 'ten', w = .235) {
  const id = [d, kind, w].join(); if (wheels.has(id)) return wheels.get(id).clone();
  const r = d / 2, g = grp(rot(lathe([[r * .72, -w / 2], [r * .93, -w / 2], [r, -w * .34], [r, w * .34], [r * .93, w / 2], [r * .72, w / 2]], cm.rubber, 0, Math.PI * 2, 44), Math.PI / 2), rot(lathe([[r * .74, -w / 2 + .01], [r * .66, 0], [r * .74, w / 2 - .01]], cm.rim, 0, Math.PI * 2, 44), Math.PI / 2), rot(cyl(r * .52, .03, cm.darkRim, 0, 0, .02), Math.PI / 2), WHEEL[kind](r), rot(cyl(r * .13, .05, cm.rim, 0, 0, .09), Math.PI / 2));
  const o = bake(g); wheels.set(id, o); return o.clone();
}
// four wheels that turn as the car moves: roll(distance)
function axles(c, g) {
  const list = []; c.axle.forEach(x => [1, -1].forEach(s => { const o = grp(wheel(c.wheel, c.rim, c.tyre)), h = grp(o); h.position.set(x, c.wheel / 2, s * (c.wide / 2 - (c.tyre || .235) / 2 - .02)); if (s < 0) h.rotation.y = Math.PI; g.add(h); list.push([o, s, h]); }));
  g.userData.roll = d => list.forEach(([o, s]) => { o.rotation.z = -d / (c.wheel / 2) * s; }); g.userData.wheels = list.map(l => l[2]); g.userData.steer = a => list.slice(2).forEach(([, s, h]) => { h.rotation.y = (s < 0 ? Math.PI : 0) + a; });
}

// see: draw the body as clear glass. open: no roof. bare: no wheels
// lite: fewer triangles, for cars seen from far away
export function car(name, { color, see, open, bare, lite } = {}) {
  if (name === 'cybertruck') return truck({ see }); const c = CARS[name], s = shape(name, lite), g = new T.Group(), skin = new T.Group(), m = see ? cm.see : paint(name, color || c.color), hw = c.wide / 2;
  const lo = mesh(s.lower, m), hi = mesh(s.cabin, m); lo.castShadow = hi.castShadow = lo.receiveShadow = hi.receiveShadow = !see; skin.add(lo); if (!open) skin.add(hi);
  if (!see) {
    const wells = c.axle.map(x => rot(cyl(c.wheel / 2 + (c.arch ? c.arch + .015 : .06), c.wide * (c.wellW || .88), cm.well, x, c.wheel / 2, 0), Math.PI / 2)), len = c.front - c.back;
    skin.add(bake(grp(wells, box(c.axle[1] - c.axle[0], .28, c.wide * .86, cm.well, 0, c.low[1][1] + .16, 0), box(len * .86, .05, c.wide * .8, cm.well, (c.front + c.back) / 2, c.low[1][1] + .05, 0),
      c.mirror && !open ? [1, -1].map(k => { const o = ball(1, cm.glass, c.mirror[0], c.mirror[1], k * (hw * .93 + .08), 14); o.scale.set(.07, .055, .1); return o; }) : null)));
  }
  if (open) skin.add(cockpit(c, s));
  g.add(skin); g.userData.skin = skin; if (!bare) axles(c, g); g.userData.c = c; return g;
}
function cockpit(c, s) {
  const [x0, x1] = c.cockpit, y = s.top((x0 + x1) / 2), hw = c.wide / 2; const screen = mesh(new T.CylinderGeometry(hw * .74, hw * .86, .34, 24, 1, true, -.95 + Math.PI / 2, 1.9), new T.MeshStandardMaterial({ color: 0x9fb4c0, roughness: .05, transparent: true, opacity: .35, side: T.DoubleSide })); screen.position.set(x1 - .62, y + .13, 0); screen.rotation.z = .35;
  const hole = box(x1 - x0, .06, hw * 1.3, cm.well, (x0 + x1) / 2, y + .0, 0);
  return grp(hole, screen, bake(grp([1, -1].map(k => grp(rot(box(.12, .5, .42, cm.seat, x0 + .2, y - .16, k * .36), 0, 0, .25), box(.12, .16, .24, cm.seat, x0 + .1, y + .17, k * .36))))));
}

// ---- the Cybertruck: flat steel panels, so it is built face by face
function truck({ see } = {}) {
  const c = CARS.cybertruck, g = new T.Group(), hw = c.wide / 2, tri = [], glass = [], poly = (to, ...p) => { for (let i = 1; i < p.length - 1; i++) to.push(...p[0], ...p[i], ...p[i + 1]); };
  const F = 2.72, B = -2.96, peak = [.32, 1.79], cowl = [1.62, 1.27], nose = [F, .98], bed = [B, 1.36], wt = .62, belt = x => lerp(1.29, 1.13, clamp((x - B) / (F - B))), ws = x => x > 1.9 ? lerp(hw, .86, (x - 1.9) / (F - 1.9)) : hw;
  for (const s of [1, -1]) {
    const flip = (to, ...p) => s > 0 ? poly(to, ...p) : poly(to, ...p.slice().reverse()), P = (x, y, z) => [x, y, z * s];
    const a = c.wheel / 2 + .1, arch = x => [[x + a * 1.12, .42], [x + a * .74, .92], [x - a * .74, .92], [x - a * 1.12, .42]];
    // lower side, cut round the wheels: from the back to the front
    const [R, W] = [arch(c.axle[0]), arch(c.axle[1])], q = (x, y) => P(x, y, y < 1 ? ws(x) * .985 : ws(x));
    flip(tri, q(B, .62), q(R[3][0], .42), q(R[2][0], .92), q(R[2][0], belt(R[2][0])), q(B, belt(B))); flip(tri, q(R[2][0], .92), q(R[1][0], .92), q(R[1][0], belt(R[1][0])), q(R[2][0], belt(R[2][0]))); flip(tri, q(R[0][0], .42), q(W[3][0], .42), q(W[2][0], .92), q(W[2][0], belt(W[2][0])), q(R[1][0], belt(R[1][0])), q(R[1][0], .92));
    flip(tri, q(W[2][0], .92), q(W[1][0], .92), q(W[1][0], belt(W[1][0])), q(W[2][0], belt(W[2][0]))); flip(tri, q(W[0][0], .42), q(F, .55), q(F, belt(F) - .15), q(W[1][0], belt(W[1][0])), q(W[1][0], .92));
    // upper side: glass in front, the sail beside the bed behind
    const T1 = P(peak[0], peak[1], wt), low = x => P(x, belt(x), ws(x)), back = P(B, 1.4, .84), mix = (p, q2, k) => p.map((v, i) => lerp(v, q2[i], k));
    const g0 = -1.05, up = mix(T1, back, (peak[0] - g0) / (peak[0] - B)); flip(glass, low(g0), low(cowl[0] - .12), P(cowl[0] - .1, cowl[1] + .03, .84), T1, up); flip(tri, low(B), low(g0), up, back); flip(tri, low(cowl[0] - .12), low(F), P(F, nose[1], .8), P(cowl[0] - .1, cowl[1] + .03, .84));
  }
  const both = (to, p) => poly(to, ...p); // x, y, half width
  const quad = (to, [x0, y0, z0], [x1, y1, z1]) => both(to, [[x0, y0, z0], [x1, y1, z1], [x1, y1, -z1], [x0, y0, -z0]]);
  quad(tri, [cowl[0] + .02, cowl[1] - .01, .84], [F, nose[1], .8]); quad(glass, [peak[0], peak[1], wt], [cowl[0] + .02, cowl[1] - .01, .84]); quad(glass, [-1.05, lerp(peak[1], 1.4, (peak[0] + 1.05) / (peak[0] - B)), lerp(wt, .84, (peak[0] + 1.05) / (peak[0] - B))], [peak[0], peak[1], wt]); quad(tri, [B, 1.4, .84], [-1.05, lerp(peak[1], 1.4, (peak[0] + 1.05) / (peak[0] - B)), lerp(wt, .84, (peak[0] + 1.05) / (peak[0] - B))]);
  quad(tri, [F, nose[1], .86], [F, .5, .86]); quad(tri, [B + .02, .6, .98], [B, 1.4, .84]);
  const geo = p => { const o = new T.BufferGeometry(); o.setAttribute('position', new T.Float32BufferAttribute(p.flat(), 3)); o.computeVertexNormals(); return o; }, st = see ? cm.see : cm.steel.clone(); st.side = T.DoubleSide; const gl = see ? cm.see : cm.glass.clone(); gl.side = T.DoubleSide; const A = mesh(geo(tri), st), G = mesh(geo(glass), gl); A.castShadow = G.castShadow = !see; const skin = grp(A, G);
  if (!see) { const seam = (p, q, r = .007) => rod(p, q, r, cm.well, 5); skin.add(bake(grp([1, -1].flatMap(s => [[-1.05, .42], [.28, .42], [1.42, .55]].map(([x, y]) => seam([x, y, s * (hw + .002)], [x, belt(x), s * (hw + .002)]))), [1, -1].map(s => c.axle.map(x => [[1.12, .42, .74, .92], [.74, .92, -.74, .92], [-.74, .92, -1.12, .42]].map(([a, y, b, y2]) => { const k = c.wheel / 2 + .1; return rod([x + a * k, y, s * (hw - .02)], [x + b * k, y2, s * (hw - .02)], .035, cm.rubber, 6); }))), box(4.9, .3, 1.7, cm.well, -.1, .5, 0), c.axle.map(x => box(1.05, .5, 1.8, cm.well, x, .62, 0)), [1, -1].map(s => box(1.9, .1, .1, cm.rubber, .0, .42, s * (hw - .06)))))), skin.add(box(.03, .035, 1.62, cm.lamp, F + .03, .965, 0), box(.03, .03, 1.7, cm.tail, B - .01, 1.33, 0)); }
  g.add(skin); g.userData.skin = skin; g.userData.c = c; axles(c, g); return g;
}

// ---- the numbers and lines of each car
const seams = (d, xs, y0, y1) => xs.forEach(([a, b]) => d.side([[a, y1], [b ?? a, y0]], { stroke: d.SEAM, close: false }));
const lamp = '#eef5fa', red = '#d10c26';
export const CARS = {
  roadster: {
    arch: .035, wellW: .9,
    color: '#8f1226', front: 1.96, back: -1.99, wide: 1.73, tall: 1.16, axle: [-1.176, 1.176], wheel: .62, tyre: .22, rim: 'five', nose: 1.05, rump: .7, tip: .34, tailTip: .72, noseP: 2, square: 3, fender: .13, haunch: .07, shoulder: .84, roofW: .56, roofHigh: 1.127, cockpit: [-.62, .62],
    top: [[-1.99, .82], [-1.8, .9], [-1.2, .9], [-.5, .84], [.3, .8], [.85, .76], [1.4, .66], [1.8, .52], [1.96, .42]], low: [[-1.99, .38], [-1.6, .2], [1.5, .15], [1.96, .24]], roof: [[-1.45, .8], [-1.0, .93], [-.62, 1.06], [-.2, 1.127], [.12, 1.1], [.5, .95], [.92, .7]], mirror: [.55, .86],
    draw(d) {
      d.side([[-.5, .88], [-.38, 1.03], [-.05, 1.07], [.22, 1.02], [.62, .845], [.6, .83]], { fill: d.GLASS }); d.top([[.86, -.62], [.86, .62], [.2, .46], [.2, -.46]], { fill: d.GLASS }); d.top([[-.6, -.4], [-.6, .4], [-.98, .46], [-.98, -.46]], { fill: d.GLASS }); d.top([[.18, -.45], [.18, .45], [-.56, .41], [-.56, -.41]], { fill: '#141518' });
      seams(d, [[.62, .5], [-.52, -.46]], .2, .83); d.side([[.5, .2], [-.46, .2]], { stroke: d.SEAM, close: false });
      // the scoop behind the door, and the crease that leads to it
      d.side([[-.55, .66], [-.86, .7], [-.9, .42], [-.66, .36]], { fill: '#0a0b0c', smooth: true }); d.side([[.95, .5], [.3, .47], [-.5, .5]], { stroke: 'rgba(0,0,0,.28)', w: .012, close: false });
      d.top2([[1.72, .3], [1.32, .52], [1.18, .66], [1.45, .66], [1.68, .5]], { fill: '#15181b', smooth: true }); d.top2([[1.62, .38], [1.4, .52], [1.42, .58], [1.6, .47]], { fill: lamp, smooth: true }); d.side([[1.7, .55], [1.3, .67], [1.2, .68], [1.4, .58]], { fill: '#15181b', smooth: true });
      d.top2([[1.35, .1], [1.05, .14], [1.05, .3], [1.32, .24]], { fill: '#0a0b0c' }); d.front([[-.42, .3], [.42, .3], [.34, .42], [-.34, .42]], { fill: '#0a0b0c' }); d.back([[-.6, .45], [.6, .45], [.5, .3], [-.5, .3]], { fill: '#0a0b0c' });
      [.48, .63].forEach(z => d.back2(Array.from({ length: 14 }, (_, i) => [z + .058 * Math.cos(i / 14 * 6.283), .7 + .058 * Math.sin(i / 14 * 6.283)]), { fill: red, stroke: '#222', w: .01 }));
    },
  },
  s: {
    color: '#7d1020', front: 2.42, back: -2.55, wide: 1.964, tall: 1.48, axle: [-1.48, 1.48], wheel: .7, rim: 'ten', nose: .85, rump: .6, tip: .46, tailTip: .7, square: 3.8, shoulder: .9, roofW: .62, roofHigh: 1.445, mirror: [.88, 1.03],
    top: [[-2.55, .98], [-2.35, 1.09], [-1.7, 1.05], [-.5, .99], [.6, .96], [1.05, .95], [1.7, .85], [2.2, .7], [2.42, .55]], low: [[-2.55, .45], [-2.1, .22], [1.9, .17], [2.42, .26]], roof: [[-2.3, 1.0], [-1.9, 1.16], [-1.3, 1.31], [-.5, 1.43], [0, 1.445], [.45, 1.36], [.95, 1.1], [1.3, .85]],
    draw(d) {
      d.side([[-1.72, 1.1], [-1.35, 1.22], [-.7, 1.34], [-.05, 1.37], [.35, 1.31], [.9, 1.04], [.9, 1.0], [-1.5, 1.05]], { fill: d.GLASS }); d.side([[-1.72, 1.1], [-1.35, 1.22], [-.7, 1.34], [-.05, 1.37], [.35, 1.31], [.9, 1.04], [.9, 1.0], [-1.5, 1.05]], { stroke: '#cfd3d6', w: .014 });
      d.side([[-.36, 1.36], [-.28, 1.0]], { stroke: '#16181a', w: .05, close: false }); seams(d, [[.98, .86], [-.32, -.22], [-1.46, -1.02]], .3, 1.0); d.side([[.86, .3], [-1.0, .3]], { stroke: d.SEAM, close: false }); d.side([[1.7, .74], [.2, .84], [-1.8, .88]], { stroke: 'rgba(0,0,0,.2)', w: .012, close: false });
      [.0, -1.14].forEach(x => d.side([[x, .85], [x - .2, .855], [x - .2, .88], [x, .875]], { fill: '#d5d8da' }));
      d.top([[1.2, -.74], [1.28, 0], [1.2, .74], [.36, .58], [.36, -.58]], { fill: d.GLASS }); d.top([[-1.05, -.52], [-1.05, .52], [-2.12, .6], [-2.12, -.6]], { fill: d.GLASS }); d.top([[.3, -.55], [.3, .55], [-.62, .54], [-.62, -.54]], { fill: '#15171a' }); d.top2([[2.1, .6], [1.25, .84]], { stroke: d.SEAM, close: false });
      d.side([[2.3, .66], [1.86, .76], [1.76, .74], [2.1, .6]], { fill: '#14171a', smooth: true }); d.top2([[2.22, .5], [1.85, .84], [1.78, .95], [2.1, .8]], { fill: '#14171a', smooth: true }); d.front2([[.48, .64], [.9, .72], [.92, .62], [.56, .56]], { fill: '#14171a', smooth: true }); d.front2([[.55, .62], [.86, .68], [.86, .64], [.58, .585]], { fill: lamp }); d.side([[2.2, .66], [1.9, .735], [1.9, .71], [2.15, .635]], { fill: lamp });
      // the black nose of the first version
      if (!d.clean) d.front([[-.42, .64], [.42, .64], [.36, .46], [-.36, .46]], { fill: '#0c0e10', stroke: '#c4c8cb', w: .012, smooth: true }); d.front([[-.62, .34], [.62, .34], [.56, .27], [-.56, .27]], { fill: '#0c0e10' });
      d.back2([[.42, .92], [.92, .9], [.92, .8], [.42, .84]], { fill: red, smooth: true }); d.back([[-.52, .89], [.52, .89]], { stroke: '#d5d8da', w: .02, close: false }); d.side([[-2.5, .95], [-2.18, .98], [-2.2, .88], [-2.5, .85]], { fill: red, smooth: true }); d.back([[-.7, .5], [.7, .5], [.62, .34], [-.62, .34]], { fill: '#101214' });
    },
  },
  x: {
    color: '#e9eaea', front: 2.42, back: -2.6, wide: 1.999, tall: 1.72, axle: [-1.482, 1.482], wheel: .74, rim: 'five', nose: .85, rump: .55, tip: .46, tailTip: .76, square: 3.8, shoulder: .92, roofW: .66, roofHigh: 1.684, mirror: [.95, 1.16],
    top: [[-2.6, 1.05], [-2.4, 1.2], [-1.6, 1.13], [-.5, 1.1], [.6, 1.08], [1.15, 1.07], [1.75, .96], [2.2, .8], [2.42, .62]], low: [[-2.6, .52], [-2.1, .28], [1.9, .22], [2.42, .32]], roof: [[-2.45, 1.1], [-2.15, 1.32], [-1.5, 1.52], [-.7, 1.665], [-.1, 1.684], [.4, 1.58], [1.0, 1.26], [1.4, .95]],
    draw(d) {
      d.side([[-1.95, 1.25], [-1.5, 1.42], [-.8, 1.57], [-.1, 1.6], [.32, 1.52], [.98, 1.16], [.98, 1.13], [-1.7, 1.18]], { fill: d.GLASS }); [[-.3, 1.6, -.22, 1.12], [-1.45, 1.45, -1.36, 1.14]].forEach(([a, b, x, y]) => d.side([[a, b], [x, y]], { stroke: '#16181a', w: .06, close: false }));
      seams(d, [[1.04, .92], [-.26, -.18], [-1.4, -1.02]], .36, 1.12); d.side([[.92, .36], [-1.0, .36]], { stroke: d.SEAM, close: false }); [.0, -.42].forEach(x => d.side([[x, .97], [x - .2, .975], [x - .2, 1.0], [x, .995]], { fill: '#d5d8da' }));
      d.top([[1.32, -.76], [1.4, 0], [1.32, .76], [.1, .6], [.1, -.6]], { fill: d.GLASS }); d.top([[-1.65, -.58], [-1.65, .58], [-2.4, .66], [-2.4, -.66]], { fill: d.GLASS }); d.top2([[.0, .14], [.0, .58], [-1.3, .56], [-1.3, .14]], { fill: '#15171a' }); d.top2([[2.1, .6], [1.36, .86]], { stroke: d.SEAM, close: false });
      d.side([[2.3, .76], [1.86, .86], [1.76, .84], [2.1, .7]], { fill: '#14171a', smooth: true }); d.top2([[2.22, .5], [1.85, .84], [1.78, .95], [2.1, .8]], { fill: '#14171a', smooth: true }); d.front2([[.48, .74], [.92, .82], [.94, .72], [.56, .66]], { fill: '#14171a', smooth: true }); d.front2([[.55, .72], [.88, .78], [.88, .74], [.58, .685]], { fill: lamp }); d.side([[2.2, .76], [1.9, .835], [1.9, .81], [2.15, .735]], { fill: lamp }); d.front([[-.66, .44], [.66, .44], [.58, .35], [-.58, .35]], { fill: '#0c0e10' });
      d.back2([[.36, 1.04], [.95, 1.03], [.95, .92], [.4, .95]], { fill: red, smooth: true }); d.side([[-2.55, 1.08], [-2.2, 1.12], [-2.22, 1.0], [-2.55, .96]], { fill: red, smooth: true }); d.back([[-.75, .6], [.75, .6], [.66, .42], [-.66, .42]], { fill: '#101214' });
    },
  },
  three: {
    color: '#b9bec4', front: 2.28, back: -2.41, wide: 1.849, tall: 1.48, axle: [-1.4375, 1.4375], wheel: .668, rim: 'aero', nose: .75, rump: .55, tip: .5, tailTip: .72, square: 3.7, shoulder: .9, roofW: .63, roofHigh: 1.443, mirror: [.92, 1.02],
    top: [[-2.41, .98], [-2.22, 1.1], [-1.75, 1.08], [-.6, 1.0], [.6, .96], [1.15, .93], [1.65, .84], [2.05, .71], [2.28, .56]], low: [[-2.41, .45], [-2.0, .22], [1.8, .17], [2.28, .27]], roof: [[-2.05, 1.02], [-1.75, 1.15], [-1.2, 1.31], [-.5, 1.43], [-.1, 1.443], [.4, 1.35], [1.0, 1.07], [1.38, .82]],
    draw(d) {
      d.side([[-1.55, 1.12], [-1.15, 1.25], [-.6, 1.35], [-.1, 1.37], [.32, 1.3], [.94, 1.02], [.94, .985], [-1.3, 1.06]], { fill: d.GLASS }); d.side([[-.36, 1.36], [-.28, 1.0]], { stroke: '#16181a', w: .055, close: false });
      seams(d, [[1.0, .86], [-.32, -.22], [-1.36, -.98]], .3, .99); d.side([[.86, .3], [-.96, .3]], { stroke: d.SEAM, close: false }); d.side([[1.7, .72], [.2, .83], [-1.8, .9]], { stroke: 'rgba(0,0,0,.18)', w: .012, close: false }); [-.02, -1.06].forEach(x => d.side([[x, .85], [x - .2, .86], [x - .2, .878], [x, .87]], { fill: '#23262a' }));
      d.top([[1.28, -.7], [1.36, 0], [1.28, .7], [.36, .56], [.36, -.56]], { fill: d.GLASS }); d.top([[.28, -.54], [.28, .54], [-1.92, .58], [-1.92, -.58]], { fill: '#101316' }); d.top2([[1.95, .56], [1.32, .8]], { stroke: d.SEAM, close: false });
      d.side([[2.16, .68], [1.8, .79], [1.68, .76], [1.96, .62]], { fill: '#14171a', smooth: true }); d.top2([[2.08, .48], [1.74, .74], [1.64, .9], [1.98, .76]], { fill: '#14171a', smooth: true }); d.front2([[.46, .68], [.86, .76], [.87, .64], [.54, .58]], { fill: '#14171a', smooth: true }); d.front2([[.52, .65], [.82, .71], [.82, .67], [.56, .61]], { fill: lamp }); d.side([[2.08, .68], [1.8, .76], [1.8, .735], [2.03, .655]], { fill: lamp }); d.front([[-.6, .37], [.6, .37], [.54, .28], [-.54, .28]], { fill: '#0c0e10' });
      d.back2([[.4, .96], [.86, .95], [.87, .78], [.6, .82], [.56, .88]], { fill: red, smooth: true }); d.side([[-2.36, .98], [-2.08, 1.0], [-2.12, .86], [-2.36, .82]], { fill: red, smooth: true }); d.back([[-.72, .5], [.72, .5], [.64, .32], [-.64, .32]], { fill: '#101214' });
    },
  },
  y: {
    color: '#2b4a74', front: 2.3, back: -2.45, wide: 1.921, tall: 1.66, axle: [-1.445, 1.445], wheel: .71, rim: 'turbine', nose: .75, rump: .5, tip: .5, tailTip: .76, square: 3.7, shoulder: .92, roofW: .66, roofHigh: 1.624, mirror: [.95, 1.16],
    top: [[-2.45, 1.06], [-2.28, 1.22], [-1.7, 1.17], [-.6, 1.12], [.6, 1.08], [1.2, 1.05], [1.7, .95], [2.08, .81], [2.3, .64]], low: [[-2.45, .52], [-2.0, .27], [1.8, .22], [2.3, .33]], roof: [[-2.33, 1.12], [-2.05, 1.32], [-1.45, 1.5], [-.7, 1.612], [-.2, 1.624], [.36, 1.52], [1.02, 1.2], [1.42, .93]],
    draw(d) {
      d.side([[-1.82, 1.26], [-1.4, 1.41], [-.75, 1.52], [-.15, 1.54], [.3, 1.46], [.98, 1.14], [.98, 1.105], [-1.55, 1.18]], { fill: d.GLASS }); [[-.36, 1.53, -.28, 1.12], [-1.38, 1.42, -1.28, 1.15]].forEach(([a, b, x, y]) => d.side([[a, b], [x, y]], { stroke: '#16181a', w: .055, close: false }));
      seams(d, [[1.03, .88], [-.32, -.22], [-1.36, -.98]], .36, 1.12); d.side([[.88, .36], [-.96, .36]], { stroke: d.SEAM, close: false }); d.side([[1.7, .82], [.2, .93], [-1.8, 1.0]], { stroke: 'rgba(0,0,0,.18)', w: .012, close: false }); [-.02, -1.06].forEach(x => d.side([[x, .96], [x - .2, .97], [x - .2, .988], [x, .98]], { fill: '#23262a' }));
      d.top([[1.33, -.72], [1.4, 0], [1.33, .72], [.32, .58], [.32, -.58]], { fill: d.GLASS }); d.top([[.24, -.56], [.24, .56], [-1.42, .56], [-1.42, -.56]], { fill: '#101316' }); d.top([[-1.6, -.55], [-1.6, .55], [-2.26, .62], [-2.26, -.62]], { fill: d.GLASS }); d.top2([[1.95, .56], [1.36, .82]], { stroke: d.SEAM, close: false });
      d.side([[2.18, .78], [1.8, .89], [1.68, .86], [1.96, .72]], { fill: '#14171a', smooth: true }); d.top2([[2.1, .48], [1.74, .76], [1.64, .93], [1.98, .78]], { fill: '#14171a', smooth: true }); d.front2([[.46, .78], [.9, .86], [.91, .74], [.54, .68]], { fill: '#14171a', smooth: true }); d.front2([[.52, .75], [.86, .81], [.86, .77], [.56, .71]], { fill: lamp }); d.side([[2.1, .78], [1.8, .86], [1.8, .835], [2.05, .755]], { fill: lamp }); d.front([[-.64, .44], [.64, .44], [.56, .34], [-.56, .34]], { fill: '#0c0e10' });
      d.back2([[.4, 1.06], [.9, 1.05], [.91, .88], [.64, .92], [.58, .98]], { fill: red, smooth: true }); d.side([[-2.4, 1.08], [-2.12, 1.1], [-2.16, .96], [-2.4, .92]], { fill: red, smooth: true }); d.back([[-.76, .6], [.76, .6], [.68, .38], [-.68, .38]], { fill: '#101214' });
    },
  },
  cybercab: {
    color: '#c3b27f', front: 2.02, back: -2.2, wide: 1.86, tall: 1.38, axle: [-1.32, 1.3], wheel: .7, rim: 'disc', nose: .6, rump: .5, tip: .6, tailTip: .72, square: 5, shoulder: .92, roofW: .64, roofHigh: 1.34, mirror: null,
    top: [[-2.2, .9], [-2.05, .97], [-1.4, .97], [-.4, .95], [.6, .9], [1.15, .86], [1.6, .78], [1.9, .68], [2.02, .58]], low: [[-2.2, .42], [-1.85, .22], [1.6, .17], [2.02, .26]], roof: [[-2.1, .9], [-1.7, 1.02], [-1.1, 1.18], [-.4, 1.32], [.05, 1.34], [.55, 1.22], [1.1, .96], [1.45, .76]],
    draw(d) {
      d.side([[-1.0, 1.06], [-.55, 1.2], [-.1, 1.27], [.32, 1.23], [1.0, .95], [1.0, .92], [-.8, 1.0]], { fill: d.GLASS }); seams(d, [[1.06, .84], [-.78, -.6]], .3, .95); d.side([[.84, .3], [-.6, .3]], { stroke: d.SEAM, close: false }); d.side([[1.8, .62], [0, .66], [-2.0, .72]], { stroke: 'rgba(0,0,0,.25)', w: .012, close: false });
      d.top([[1.36, -.72], [1.42, 0], [1.36, .72], [.4, .58], [.4, -.58]], { fill: d.GLASS }); d.top([[.36, -.56], [.36, .56], [-.5, .56], [-.5, -.56]], { fill: '#101316' });
      d.front([[-.84, .67], [.84, .67], [.84, .635], [-.84, .635]], { fill: lamp }); d.top([[2.0, -.6], [2.0, .6], [1.93, .75], [1.93, -.75]], { fill: '#1a1d20' }); d.side([[2.0, .665], [1.68, .72], [1.68, .695], [2.0, .63]], { fill: lamp }); d.front([[-.8, .5], [.8, .5], [.7, .28], [-.7, .28]], { fill: '#16181a' }); d.back([[-.84, .86], [.84, .86], [.84, .83], [-.84, .83]], { fill: red }); d.back([[-.76, .56], [.76, .56], [.66, .32], [-.66, .32]], { fill: '#16181a' });
    },
  },
  roadster2: {
    arch: .03, wellW: .9,
    color: '#a3a7ab', front: 2.18, back: -2.2, wide: 1.98, tall: 1.2, axle: [-1.33, 1.35], wheel: .72, tyre: .28, rim: 'turbine', nose: .9, rump: .5, tip: .42, tailTip: .82, noseP: 2.1, square: 3.2, fender: .19, haunch: .1, shoulder: .78, roofW: .56, roofHigh: 1.16, mirror: null,
    top: [[-2.2, .88], [-2.05, .97], [-1.4, .93], [-.5, .84], [.3, .8], [1.0, .76], [1.6, .66], [2.0, .5], [2.18, .38]], low: [[-2.2, .42], [-1.8, .17], [1.7, .12], [2.18, .2]], roof: [[-1.95, .86], [-1.4, 1.0], [-.7, 1.12], [-.2, 1.16], [.2, 1.1], [.8, .87], [1.15, .68]],
    draw(d) {
      d.side([[-1.05, .96], [-.6, 1.05], [-.2, 1.09], [.15, 1.04], [.72, .84], [.7, .82], [-.8, .9]], { fill: d.GLASS }); seams(d, [[.78, .6], [-.62, -.5]], .2, .83); d.side([[.6, .2], [-.5, .2]], { stroke: d.SEAM, close: false }); d.side([[-.55, .62], [-1.0, .72], [-.9, .36], [-.62, .3]], { fill: '#0b0c0d' }); d.side([[1.0, .42], [.4, .36], [-.5, .36], [.4, .44]], { fill: '#0b0c0d' });
      d.top([[1.05, -.6], [1.12, 0], [1.05, .6], [.15, .48], [.15, -.48]], { fill: d.GLASS }); d.top([[.1, -.47], [.1, .47], [-1.2, .44], [-1.2, -.44]], { fill: '#101316' }); d.top2([[1.8, .12], [1.2, .2], [1.2, .5], [1.6, .5]], { fill: '#0b0c0d' }); d.top([[-1.35, -.4], [-1.35, .4], [-1.9, .5], [-1.9, -.5]], { fill: '#17191c' });
      d.top2([[1.98, .5], [1.5, .72], [1.45, .78], [1.9, .66]], { fill: lamp }); d.front2([[.4, .46], [.86, .56], [.86, .53], [.42, .43]], { fill: lamp }); d.side([[2.0, .5], [1.6, .64], [1.6, .615], [2.0, .47]], { fill: lamp }); d.front([[-.7, .34], [.7, .34], [.64, .2], [-.64, .2]], { fill: '#0b0c0d' }); d.back([[-.92, .84], [.92, .84], [.92, .8], [-.92, .8]], { fill: red }); d.back([[-.85, .62], [.85, .62], [.75, .26], [-.75, .26]], { fill: '#0f1113' });
    },
  },
  cybertruck: { front: 2.74, back: -2.96, wide: 2.032, tall: 1.8, axle: [-1.81, 1.825], wheel: .885, tyre: .29, rim: 'truck', low: [[0, .4], [0, .4]] },
};

// ---- the Semi: the tractor, with the driver in the middle, and its trailer. Nose at x = 0
export function semi({ v = 1, trailer = true, color = 0xdfe2e4, diesel } = {}) {
  const g = new T.Group(), P = std(color, .35, .1), D = cm.well, w = 1.25, sect = (pts, m, hw, z0 = 0) => { const s = new T.Shape(pts.map(p => new T.Vector2(...p))), o = mesh(new T.ExtrudeGeometry(s, { depth: hw * 2 - .16, bevelEnabled: true, bevelSize: .08, bevelThickness: .08, bevelSegments: 3 }), m); o.position.z = -hw + .08 + z0; return o; }, body = [];
  if (diesel) body.push(sect([[-.1, .5], [-.1, 1.75], [-1.7, 1.95], [-1.75, .5]], P, .95), sect([[-1.75, .5], [-1.75, 1.95], [-2.15, 2.9], [-4.3, 3.1], [-4.3, .5]], P, w), sect([[-1.82, 2.05], [-2.12, 2.75], [-2.8, 2.75], [-2.8, 2.05]], cm.glass, w + .02), box(.1, 1.1, 1.3, cm.rim, -.04, 1.15, 0), [1, -1].map(s => cyl(.09, 3.2, cm.rim, -4.5, 2.3, s * 1.1)));
  else { const k = v === 2 ? .12 : 0; body.push(sect([[-.08, .5], [-.02, .95], [-.2, 1.35 - k], [-1.05, 2.0], [-2.2, 3.35], [-3.0, 3.75], [-4.6, 3.8], [-4.6, .5], [-1.8, .5], [-1.7, .95], [-1.45, 1.13], [-.85, 1.13], [-.6, .95], [-.5, .5]], P, w), sect([[-1.12, 2.02], [-2.16, 3.22], [-2.45, 3.3], [-2.45, 1.95], [-1.5, 1.85]], cm.glass, w + .015), sect([[-2.6, 2.0], [-2.6, 3.1], [-3.3, 3.2], [-3.3, 2.0]], cm.glass, w + .012), box(.05, .05, 2.1, cm.lamp, -.09, 1.12, 0), [1, -1].map(s => box(.5, .05, .04, cm.lamp, -.4, 1.3 - k, s * (w + .02)))); }
  if (!diesel) body.push(box(1.2, .9, 1.7, D, -1.15, .75, 0)); body.push(box(3.2, .3, 1.1, D, -5.4, .85, 0)); if (trailer) body.push(box(13.2, 2.75, 2.5, cm.van, -11.9, 2.55, 0), box(13.22, .16, 2.52, diesel ? cm.motor : mats.red, -11.9, 1.5, 0), box(13, .2, 1.2, D, -11.9, 1.05, 0), v && !diesel ? box(13.22, .5, 2.4, cm.van, -11.9, .85, 0) : box(1.6, .5, 1.6, D, -8.3, .8, 0));
  g.add(bake(grp(body))); const list = [], W = (x, dual) => [1, -1].forEach(s => { const o = wheel(1.02, 'semi', dual ? .5 : .3), h = grp(o); h.position.set(x, .51, s * (w - (dual ? .28 : .18))); if (s < 0) h.rotation.y = Math.PI; g.add(h); list.push([o, s]); }); W(-1.15); W(-5.0, 1); W(-6.25, 1); if (trailer) { W(-16.4, 1); W(-17.6, 1); } g.userData.roll = d => list.forEach(([o, s]) => { o.rotation.z = -d / .51 * s; }); return g;
}

// ---- what is under the floor: battery slab, motors, axles. Motors at the back, the front or both
export function chassis(name, { motors = ['back'], pack = true } = {}) {
  const c = CARS[name], g = new T.Group(), [b, f] = c.axle, w = c.wide, y = .3, inner = f - b - c.wheel - .2, p = [];
  if (pack) p.push(box(inner, .12, w * .8, cm.pack, 0, y - .06, 0), Array.from({ length: 7 }, (_, i) => box(inner / 8 - .03, .03, w * .36, mats.dull, -inner / 2 + inner / 14 + i * inner / 7, y + .012, w * .19)), Array.from({ length: 7 }, (_, i) => box(inner / 8 - .03, .03, w * .36, mats.dull, -inner / 2 + inner / 14 + i * inner / 7, y + .012, -w * .19)));
  const rails = [1, -1].map(s => [rod([b - .5, .38, s * w * .3], [b + .4, .38, s * w * .36], .04, cm.motor), rod([f + .5, .38, s * w * .3], [f - .4, .38, s * w * .36], .04, cm.motor)]); p.push(rails, [b, f].map(x => rod([x, c.wheel / 2, -w * .42], [x, c.wheel / 2, w * .42], .025, cm.darkRim)));
  g.add(bake(grp(p))); g.userData.motor = {}; for (const m of motors) { const o = unit(m === 'front' ? .8 : 1); o.position.set(m === 'front' ? f : b, c.wheel / 2 + .02, 0); g.add(o); g.userData.motor[m] = o; } g.userData.pack = g.children[0]; axles(c, g); return g;
}
// a drive unit: motor on one side, inverter on the other, gears between
export function unit(k = 1) { return at(bake(grp(rot(cyl(.16, .34, cm.motor, 0, 0, .2), Math.PI / 2), rot(cyl(.15, .28, cm.motor, 0, .02, -.2), Math.PI / 2), rot(cyl(.2, .1, cm.pack, .05, 0, 0), Math.PI / 2), [.08, .16, .24, .32].map(z => rot(ring(.163, .008, cm.pack), 0, 0, 0)).map((o, i) => (o.rotation.x = 0, o.position.set(0, 0, .08 + i * .08), o)), rod([.0, .16, -.1], [.3, .1, -.1], .02, cm.orange))), 0, 0, 0, k); }

// turns one car into another: morph(0) is the first, morph(1) the second
export function between(a, b, color) {
  const g = car(b, { color }), A = shape(a), B = shape(b), [lo, hi] = g.userData.skin.children, sets = [[lo, A.lower, B.lower], [hi, A.cabin, B.cabin]].map(([o, p, q]) => { o.geometry = q.clone(); o.geometry.boundingSphere = null; o.frustumCulled = false; return [o.geometry, p, q]; }); let last;
  g.userData.morph = k => { if (k === last) return; last = k; sets.forEach(([o, p, q]) => ['position', 'normal'].forEach(n => { const x = o.attributes[n], u = p.attributes[n].array, v = q.attributes[n].array; for (let i = 0; i < u.length; i++) x.array[i] = u[i] + (v[i] - u[i]) * k; x.needsUpdate = true; })); }; return g;
}
// cuts a painted body along the line that `pick(x, y, z)` gives for the middle of each triangle, for doors that open
export function cut(o, pick) {
  const g = o.geometry, n = g.attributes.position.count, p = g.attributes.position, parts = [[], []]; for (let i = 0; i < n; i += 3) { const m = k => (p['get' + k](i) + p['get' + k](i + 1) + p['get' + k](i + 2)) / 3; parts[pick(m('X'), m('Y'), m('Z')) ? 1 : 0].push(i, i + 1, i + 2); }
  return parts.map(list => { const q = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) { const a = g.attributes[k], s = a.itemSize, v = new Float32Array(list.length * s); list.forEach((j, i) => { for (let c = 0; c < s; c++) v[i * s + c] = a.array[j * s + c]; }); q.setAttribute(k, new T.BufferAttribute(v, s)); } const m = mesh(q, o.material); m.castShadow = m.receiveShadow = true; return m; });
}
