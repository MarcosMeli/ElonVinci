// The workshop: a table, six sheets, what stands on them, and a flying machine under the ceiling.
import * as T from 'three';
import { build, mats, shade } from '../src/models.js';
import { MOTION, pose } from '../src/motion.js';
import { LineWorld, TAN } from '../shared/world.js';
import { drawing } from './drawings.js';
import ENTRIES from '../src/milestones.json';

const ease = q => (q = Math.max(0, Math.min(1, q)), q * q * (3 - 2 * q)), V = (x, y, z) => new T.Vector3(x, y, z);
const mesh = (g, m, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; return o; };
const box = (w, h, d, m, ...p) => mesh(new T.BoxGeometry(w, h, d), m, ...p), cyl = (r, h, m, x, y, z, top = r) => mesh(new T.CylinderGeometry(top, r, h, 28), m, x, y, z);
const tube = (pts, r, m) => mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => V(...p))), 40, r, 8), m);
const flat = (...a) => a.flat(9);
const grp = (...a) => { const g = new T.Group(); a.flat(9).forEach(o => o && g.add(o)); return g; };
const SCALE = { tesla: 1.02, neuralink: .98, optimus: 1.2, falcon: 1.42, starship: 1.52 }, TALL = { line: 3, tesla: 2.2, neuralink: 4.3, optimus: 5, falcon: 6.3, starship: 7.8 };
// where the sheets lie: [x, z, turn]. The wide table rises to the right, the way the line on the timeline does.
const WIDE = { w: 28, d: 16.6, size: [4.8, 7.2], at: { tesla: [-10.7, -2.6, .07], neuralink: [-5.3, -3, -.04], optimus: [0, -2.6, .03], falcon: [5.3, -3.1, -.05], starship: [10.7, -2.7, .05], line: [0, 5.75, 0] }, roll: 23 };
const TALLT = { w: 12, d: 28, size: [4.8, 6.6], at: { falcon: [-2.9, -10.4, .05], starship: [2.9, -10.6, -.04], neuralink: [-2.9, -2, -.05], optimus: [2.9, -2.2, .04], tesla: [0, 5.2, .03], line: [0, 11, 0] }, roll: 10.4 };

// the real shape of the live timeline, scaled down to lie on the table
function ribbon(width) {
  const time = d => { const [y, m = 7, q = 15] = d.split('-').map(Number); return y + (m - 1) / 12 + q / 365; }, list = ENTRIES.filter(m => m.imp > 1 && m.kind !== 'idea').sort((a, b) => time(a.date) - time(b.date)).map(m => [m.date, m.kind, m.imp]); let L = 3, x = 0; const s = list.map(([d, k, imp], i) => { if (k === 'milestone') L += [0, .7, 1.2, 1.8][imp]; if (i) x += 5 + Math.min(6, (time(d) - time(list[i - 1][0])) * 2); return { x, y: k === 'failure' ? (imp === 3 ? .5 : Math.max(1.2, L - 5)) : L, k, year: d.slice(0, 4) }; });
  const kx = width / x, ky = 1.75 / L, g = new T.Group(), D = .95, parts = { ink: [], red: [], plan: [] };
  const strip = (pts, m) => { const up = pts.map(p => new T.Vector2(...p)), dn = pts.map(([a, b]) => new T.Vector2(a, b - .13)).reverse(), o = mesh(new T.ExtrudeGeometry(new T.Shape([...up, ...dn]), { depth: D, bevelEnabled: false }), m); o.position.z = -D / 2; g.add(o); };
  s.forEach((a, i) => { const b = s[i + 1]; if (!b) return; const pts = Array.from({ length: 15 }, (_, k) => { const q = k / 14; return [(a.x + (b.x - a.x) * q) * kx - width / 2, (a.y + (b.y - a.y) * ease(q * 1.5 - .25)) * ky + .16]; }), plan = b.k === 'future'; if (plan) { for (let k = 0; k < 14; k += 4) strip(pts.slice(k, k + 3), mats.mid); } else strip(pts, a.k === 'failure' || b.k === 'failure' ? mats.red : mats.line); });
  const years = [], seen = new Set(); s.forEach(p => { if (['2002', '2008', '2015', '2020', '2026'].includes(p.year) && !seen.has(p.year)) { seen.add(p.year); years.push([p.year, p.x * kx - width / 2]); } }); return { g, years };
}

export class Table extends LineWorld {
  constructor(canvas, pages, pick) {
    super(canvas, pick); this.pages = pages; this.pitchLimits = [-.3, .5];
    const s = this.scene; s.fog = null; const sun = this.sun; sun.intensity = 2.6; sun.position.set(-13, 25, 15); sun.shadow.normalBias = .05; sun.shadow.bias = -.0006; Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, far: 80 });
    const plain = () => new T.MeshBasicMaterial(); this.m = { top: new T.MeshToonMaterial({ gradientMap: mats.ink.gradientMap }), paper: new T.MeshToonMaterial({ gradientMap: mats.ink.gradientMap, color: 0xffffff }), flood: plain(), wall: plain(), shadow: new T.ShadowMaterial({ opacity: .16 }), floor: new T.ShadowMaterial({ opacity: .13 }), sail: new T.MeshToonMaterial({ gradientMap: mats.ink.gradientMap, color: 0xf2f2f2, side: T.DoubleSide }) };
    this.sel = null; this.inside = false; this.q = 0; this.seat = null; this.over = null; this.t = {}; this.tags = Object.fromEntries(pages.map(p => [p.id, document.getElementById('tag-' + p.id)]));
    canvas.addEventListener('pointermove', e => this.hover(e)); canvas.addEventListener('pointerleave', () => { this.over = null; });
    new ResizeObserver(() => this.size()).observe(canvas); this.start = performance.now(); this.setTheme(matchMedia('(prefers-color-scheme: light)').matches); this.size();
  }
  setTheme(light) {
    const dark = !light; this.dirty = true; shade(true); // objects always stand on pale paper
    this.room = new T.Color(dark ? 0x333333 : 0xffffff); this.arrive = new T.Color(dark ? 0x121212 : 0xffffff); this.m.top.color.set(dark ? 0x141414 : 0x191919); this.m.paper.color.set(dark ? 0xe2e2e2 : 0xffffff); this.m.flood.color.copy(this.arrive); this.m.wall.color.set(dark ? 0x454545 : 0xebebeb); this.m.floor.opacity = dark ? .4 : .13;
  }
  lay(tall) { // builds the table for a wide or a tall screen
    this.tall = tall; const L = this.L = tall ? TALLT : WIDE, m = this.m; if (this.group) { this.scene.remove(this.group); this.group.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); }); } const r = this.plan = this.group = new T.Group(); this.scene.add(r); this.items = {}; const rest = this.rest = new T.Group(); r.add(rest);
    rest.add(...flat(box(L.w, .7, L.d, m.top, 0, -.36, 0), [-1, 1].map(s => grp([-1, 1].map(z => { const o = box(.55, 8.6, .55, m.top, s * L.w * .4, -4.9, z * L.d * .34); o.rotation.x = z * -.14; return o; }), box(.4, .45, L.d * .8, m.top, s * L.w * .4, -6.4, 0)))));
    const floor = mesh(new T.PlaneGeometry(200, 200), m.floor, 0, -9.1, 0); floor.rotation.x = -Math.PI / 2; floor.castShadow = false; rest.add(floor);
    // three tall arched windows, only a pale shape on the wall
    const arch = new T.Shape(); arch.moveTo(-3.4, 0); arch.lineTo(-3.4, 11); arch.absarc(0, 11, 3.4, Math.PI, 0, true); arch.lineTo(3.4, 0); arch.closePath(); const bar = (a, b, w, h) => { const p = new T.Path(); p.moveTo(a - w, b - h); p.lineTo(a + w, b - h); p.lineTo(a + w, b + h); p.lineTo(a - w, b + h); p.closePath(); return p; };
    arch.holes = [bar(-1.65, 3, 1.35, 2.4), bar(1.65, 3, 1.35, 2.4), bar(-1.65, 8.4, 1.35, 2.4), bar(1.65, 8.4, 1.35, 2.4)]; const fan = s => { const p = new T.Path(); p.moveTo(s * .3, 11.3); p.lineTo(s * 3, 11.3); p.absarc(0, 11.3, 2.9, s > 0 ? 0 : Math.PI, Math.PI / 2 + -s * .1, s < 0); p.closePath(); return p; }; arch.holes.push(fan(1), fan(-1));
    (tall ? [-6, 6] : [3, 14, 25]).forEach(x => { const o = new T.Mesh(new T.ShapeGeometry(arch, 24), m.wall); o.position.set(x, tall ? -4 : -3.5, -L.d / 2 - 9); rest.add(o); });
    const inkOn = id => new T.MeshBasicMaterial({ map: Object.assign(new T.CanvasTexture(drawing(id)), { anisotropy: 8, colorSpace: T.SRGBColorSpace }), color: 0x151515, transparent: true, depthWrite: false });
    this.pages.forEach(p => { const [x, z, a] = L.at[p.id], g = new T.Group(); g.position.set(x, .01, z); g.rotation.y = a; r.add(g); const it = this.items[p.id] = { g, p, x, z, sheet: new T.Group(), ink: null, tall: TALL[p.id] * (p.id === 'line' && tall ? .8 : 1) }; g.add(it.sheet);
      if (p.id === 'line') { const W = L.roll; it.sheet.add(...flat(box(W, .04, 3.5, m.paper, 0, .02, 0), [-1, 1].map(s => { const o = cyl(.3, 3.7, m.paper, s * W / 2, .3, 0); o.rotation.x = Math.PI / 2; const k = cyl(.12, 4.5, mats.red, s * W / 2, .3, 0); k.rotation.x = Math.PI / 2; return [o, k]; })));
        const { g: line, years } = ribbon(W - 2.2); line.position.z = -.55; if (tall) line.scale.y = .8; g.add(line); const c = Object.assign(document.createElement('canvas'), { width: 2048, height: 128 }), q = c.getContext('2d'); q.fillStyle = '#fff'; q.font = `800 ${tall ? 100 : 64}px Archivo, sans-serif`; q.textAlign = 'center'; years.forEach(([y, u], i) => { if (!tall || i % 2 === 0) q.fillText(y, Math.max(tall ? 170 : 125, Math.min(1958, (u / W + .5) * 2048)), 96); });
        const o = new T.Mesh(new T.PlaneGeometry(W, W / 16), it.ink = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: 0x151515, transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.position.set(0, .1, 1.1); g.add(o); it.hit = box(W, 3, 3.6, m.floor, 0, 1.4, 0); }
      else { const [w, d] = L.size; it.sheet.add(box(w, .03, d, m.paper, 0, .02, 0)); const under = box(w * .96, .02, d * .97, m.paper, .16, .004, .14); under.rotation.y = -.045; it.sheet.add(under);
        const o = new T.Mesh(new T.PlaneGeometry(w * .9, w * .9 * .76), it.ink = inkOn(p.id)); o.rotation.x = -Math.PI / 2; o.position.set(0, .1, d / 2 - w * .9 * .38 - .2); g.add(o);
        const b = it.solid = build({ id: p.model, relatedTo: p.model, kind: p.href ? 'milestone' : 'future', imp: 3 }); b.position.set(0, .05, -d / 2 + 2); b.scale.setScalar(SCALE[p.id]); g.add(b); it.hit = box(w, TALL[p.id] * .9, d, m.floor, 0, TALL[p.id] * .45, 0); }
      it.hit.visible = false; it.hit.userData.i = p.id; g.add(it.hit); });
    const flood = this.flood = new T.Mesh(new T.CircleGeometry(1, 96), m.flood); flood.rotation.x = -Math.PI / 2; const sh = this.under = new T.Mesh(new T.CircleGeometry(1, 96), m.shadow); sh.rotation.x = -Math.PI / 2; sh.receiveShadow = true; m.flood.polygonOffset = true; m.flood.polygonOffsetFactor = 1; m.flood.polygonOffsetUnits = 4; r.add(flood, sh);
    rest.add(this.props(tall), this.bird = this.machine(tall)); this.seat = null;
  }
  props(tall) {
    const A = mats.ink, B = mats.pale, D = mats.mid, g = new T.Group();
    const quill = new T.Shape(); quill.moveTo(0, 0); quill.quadraticCurveTo(-.55, 1.6, -.1, 3.4); quill.quadraticCurveTo(.55, 2.2, .06, 0); const q = mesh(new T.ExtrudeGeometry(quill, { depth: .03, bevelEnabled: false }), mats.red, 0, .75, 0); q.rotation.set(-.12, -.2, -.42); const ink = grp(cyl(.62, .8, D, 0, .4, 0, .5), cyl(.3, .2, A, 0, .88), q);
    const candle = grp(cyl(.8, .12, D, 0, .06), cyl(.26, 1.5, B, 0, .85), cyl(.03, .2, mats.black, 0, 1.68)); const fl = mesh(new T.SphereGeometry(.14, 14, 10), mats.red, 0, 1.95); fl.scale.y = 2; candle.add(fl); fl.castShadow = false;
    const books = grp([[2.6, .5, 1.9, D, .1], [2.3, .42, 1.7, mats.red, -.12], [2.1, .46, 1.5, A, .2]].map(([w, h, d, m, a], i) => { const o = grp(box(w, h, d, m), box(w - .1, h * .68, d, B, .09, 0, .04)); o.position.y = .26 + i * .48; o.rotation.y = a; return o; }));
    const leg = s => { const o = mesh(new T.CylinderGeometry(.09, .015, 3, 10), D, s * .5, 0, 0); o.rotation.z = s * .34; return o; }, comp = grp(leg(-1), leg(1), mesh(new T.SphereGeometry(.17, 14, 10), mats.red, 0, 1.45, 0)); comp.rotation.set(-Math.PI / 2, 0, .8); comp.position.y = .12;
    const put = (o, x, z, s = 1) => { o.position.x = x; o.position.z = z; o.scale.setScalar(s); g.add(o); }; if (tall) { put(ink, -4.6, 5.8, .9); put(candle, 4.6, 5.2, .9); } else { put(ink, 13, 5.2); put(candle, -12.9, 6); put(books, -12.6, 3.1, .8); put(comp, 12.9, 7.2, .7); } return g;
  }
  machine(tall) { // Leonardo's flapping wings, hanging from two ropes
    const g = new T.Group(), M = mats.ink; this.wings = [-1, 1].map(s => { const w = new T.Group(), top = t => [s * (0.3 + 8.6 * t), 2.1 * Math.sin(t * 2.5), -.4 + t * .5], low = t => [s * (.3 + 8.9 * t), 2.1 * Math.sin(t * 2.5) - .5 * (1 - t), 4.2 - 3 * t * t], N = 9; w.add(tube(Array.from({ length: 12 }, (_, i) => top(i / 11)), .09, M)); const pos = [];
      for (let i = 0; i < N; i++) { const a = top(i / (N - 1)), b = low(i / (N - 1)); w.add(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + .35, (a[2] + b[2]) / 2], b], .04, M)); if (i < N - 1) { const c = top((i + 1) / (N - 1)), d = low((i + 1) / (N - 1)), n = [(b[0] + d[0]) / 2, (b[1] + d[1]) / 2 + .1, (b[2] + d[2]) / 2 - .5]; pos.push(...a, ...b, ...n, ...a, ...n, ...c, ...c, ...n, ...d); } }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); w.add(mesh(geo, this.m.sail)); w.userData.s = s; g.add(w); return w; });
    g.add(...flat(box(.7, .22, 5.4, M, 0, -.1, 1.6), box(1.6, .16, .3, mats.red, 0, .05, .4), tube([[0, 0, 4], [0, .3, 5.4], [0, .2, 6.4]], .06, M), [-.3, .3].map(x => tube([[x, 0, .3], [x, 9, .3], [x, 18, .3]], .03, M)))); g.traverse(o => { o.castShadow = false; }); if (tall) { g.position.set(0, 9, -16); g.scale.setScalar(.6); g.visible = false; } else { g.position.set(4.6, 9.6, -11); g.scale.setScalar(.92); g.rotation.set(.35, -.32, .07); } return g;
  }
  go(sel, inside) { if (sel !== this.sel || (inside && !this.inside)) if (sel) this.t[sel] = 0; if (sel) this.last2 = sel; this.sel = sel; this.inside = inside; this.resetView(); }
  size() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; const tall = innerWidth / innerHeight < .85; if (this.tall !== tall) this.lay(tall); super.size(); this.W = w; this.H = h; this.place(0); this.gl.render(this.scene, this.cam); }
  // an object moves when the pointer reaches it
  hover(e) { if (e.buttons || this.inside || !this.items) return; const b = this.canvas.getBoundingClientRect(), r = this.ray ||= new T.Raycaster(); r.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam); const id = r.intersectObjects(Object.values(this.items).map(i => i.hit))[0]?.object.userData.i || null; this.canvas.classList.toggle('hit', !!id); if (id !== this.over) { this.over = id; if (id && !(this.t[id] < 9)) this.t[id] = 0; } }
  zoomLimits() { return [.35, 1.6]; }
  panAxes() { return [[1, 0, 0], [0, 1, 0]]; }
  panLimits() { return [[-12, 12], [-6, 8], [0, 0]]; }
  aim() { // where the camera wants to be: [target x, y, z, distance, pitch]
    const a = this.W / this.H, k = 2 * TAN, i = this.items[this.sel], t = this.tall;
    if (!i) return t ? [0, 5.2, 0, Math.max(12.8 / (k * a) + 15, 44 / k * .84), .86] : [0, 3.5, 0, Math.max(28.5 / (k * a) + 5, 19.5 / k), .53];
    const long = i.p.id === 'line', w = long ? this.L.roll + 1 : 7, h = i.tall + (this.inside ? 1 : 2.6);
    if (this.inside) { const d = Math.max((h + 1.5) / k, (long ? w * 1.35 : t ? 7 : 13) / (k * a)) * 1.15 + 4, d2 = Math.max((h + 1.5) / k * 2, (long ? w * 1.1 : 6.2) / (k * a)) + 3; return t ? [i.x, i.tall / 2 + d2 * k * .2, i.z, d2, .3] : [i.x - (long ? d * k * a * .12 : d * k * a * .22), i.tall * .5 + (long ? d * k * .2 : 0), i.z - 1, d, .24]; }
    const d = Math.max((i.tall + (long ? 3 : 2.6)) / k, w * (long ? 1.05 : t ? 1.1 : 1.5) / (k * a)) + 3; return [i.x, i.tall * .42, i.z - .2, d, t ? .62 : .54];
  }
  update() { if (!this.calm.matches || this.q !== +this.inside) this.dirty = true; } // the wings never rest
  place(dt, now = performance.now()) {
    if (!this.W) return; const calm = this.calm.matches, G = this.aim(), f = calm || !this.seat ? 1 : 1 - Math.exp(-dt * 4.2), own = this.view; this.seat = this.seat ? this.seat.map((v, i) => v + (G[i] - v) * f) : G;
    this.q = calm ? +this.inside : Math.max(0, Math.min(1, this.q + (this.inside ? dt : -dt) / 1.1)); if (this.q === 1) this.onOpen?.(); const q = ease(this.q), [x0, y0, z, d0, p0] = this.seat, x = x0 + own.x, y = y0 + own.y, d = this.reach = d0 * own.z, p = Math.max(.08, Math.min(1.45, p0 + own.pitch)), yaw = own.yaw; this.cam.position.set(x + Math.sin(yaw) * Math.cos(p) * d, y + Math.sin(p) * d, z + Math.cos(yaw) * Math.cos(p) * d); this.cam.lookAt(x, y, z); this.cam.updateProjectionMatrix();
    // opening a page: the sheet spreads until it is the page, and everything it reaches sinks away
    const cur = this.items[this.sel || this.last2], R = q * q * 90; this.flood.visible = this.under.visible = q > 0; if (cur && q > 0) { this.flood.position.set(cur.x, .06, cur.z); this.under.position.set(cur.x, .085, cur.z); this.flood.scale.setScalar(R + .01); this.under.scale.setScalar(R + .01); }
    Object.values(this.items).forEach(i => { const gone = i !== cur && q > 0 ? 1 - ease((R - Math.hypot(i.x - cur.x, i.z - cur.z) + 5) / 5) : 1; i.g.visible = gone > .01; i.g.scale.setScalar(Math.max(.01, gone)); });
    this.scene.background.copy(this.room).lerp(this.arrive, q); this.rest.visible = q < .82; this.m.shadow.opacity = .2;
    const intro = calm ? 9 : (now - this.start) / 1000; let n = 0; for (const id in this.items) { const i = this.items[id], it = MOTION[i.p.model]; if (!it) continue; const rise = ease((intro - .1 - n++ * .13) / .8); if (this.t[id] != null && !calm) { this.t[id] += dt; pose(i.solid, i.p.model, Math.min(this.t[id], it[0])); if (this.t[id] > it[0]) this.t[id] = 99; } i.solid.scale.set(SCALE[id], SCALE[id] * Math.max(.01, rise), SCALE[id]); }
    if (!calm) this.wings.forEach(w => { w.rotation.z = w.userData.s * (.07 + .09 * Math.sin(now / 1100)); });
    const v = V(0, 0, 0), used = []; for (const id in this.items) { const i = this.items[id], e = this.tags[id]; v.set(0, .1, id === 'line' ? 1.9 : this.L.size[1] / 2 + .1).applyMatrix4(i.g.matrixWorld.compose(i.g.position, i.g.quaternion, i.g.scale)).project(this.cam); const X = (v.x + 1) / 2 * this.W, Y = (1 - v.y) / 2 * this.H, w = e.offsetWidth, ok = (!this.sel || !this.tall || id === this.sel) && X > 10 && X < this.W - 10 && Y > 0 && Y < this.H - 6; e.style.visibility = ok ? 'visible' : 'hidden'; e.style.transform = `translate(${Math.max(4, Math.min(this.W - w - 4, X - w / 2))}px,${Math.min(this.H - 38, Y - 14)}px)`; }
  }
}
