import * as T from 'three';
import { build, mats, rider, shade, RED } from './models.js';
import { MOTION, pose } from './motion.js';
import { Scene2008 } from './scene2008.js';
import { t as say } from './i18n.js';

// How fast the journey travels. Object movements and the 2008 scene keep their own timing.
const PACE = 1 / 3;
const LOW = 'brink-2008', redDay = new T.Color(RED), redNight = new T.Color(0x8f0020);
const col = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, new T.Color(v)]));
const LIGHT = col({ bg: 0xffffff, night: 0x1c1c1c, year: 0xe6e6e6, yearNight: 0x343434, pillar: 0xcfcfcf, arc: 0xb5b5b5, arcOn: 0x111111 }), DARK = col({ bg: 0x333333, night: 0x0a0a0a, year: 0x4d4d4d, yearNight: 0x1e1e1e, pillar: 0x6b6b6b, arc: 0x858585, arcOn: 0xf4f4f4 });

export const time = m => { const [y, mo = 7, d = 15] = m.date.split('-').map(Number); return y + (mo - 1) / 12 + d / 365; };
const SHELF = 2.7, TOP = 9;
const ease = t => t * t * (3 - 2 * t);

// Where every stop sits. Milestones lift the line by importance. Failures drop it: the defining ones almost to the floor.
export function layout(list) {
  let L = 3, x = 0, prev = null; const only = list.every(m => m.kind === 'failure'); if (only) L = TOP;
  const stops = list.map((m, i) => {
    if (m.kind === 'milestone') L += [0, .7, 1.2, 1.8][m.imp];
    const y = m.kind === 'failure' ? (m.imp === 3 ? .55 + (i % 3) * .25 : Math.max(1.2, L - (m.imp === 2 ? 5 : 2.6))) : L;
    if (prev) x += 6.6 + Math.min(4, (time(m) - time(prev.m)) * 1.3) + Math.abs(y - prev.y) * .16 + (m.kind === 'future' && prev.m.kind !== 'future' ? 4.5 : 0); // room for the Today sign
    return prev = { m, i, x, y, level: L };
  });
  const yAt = u => { if (u <= stops[0].x) return stops[0].y; for (let i = 1; i < stops.length; i++) { const a = stops[i - 1], b = stops[i]; if (u <= b.x) { const p = (u - a.x - SHELF) / (b.x - a.x - SHELF * 2); return a.y + (b.y - a.y) * ease(Math.max(0, Math.min(1, p))); } } return stops.at(-1).y; };
  // each run of failures leaves one red area: from where the line was to where it fell
  const falls = []; stops.forEach((s, i) => { if (s.m.kind !== 'failure' || stops[i - 1]?.m.kind === 'failure') return; let j = i; while (stops[j + 1]?.m.kind === 'failure') j++;
    const a = stops[i - 1] || { x: s.x - 8, y: s.level }, b = stops[j + 1] || { x: stops[j].x + 8, y: stops[j].level }; falls.push({ a, b, pts: Array.from({ length: 90 }, (_, k) => { const u = a.x + SHELF + (b.x - a.x - SHELF * 2) * k / 89; const v = u < stops[0].x - SHELF ? a.y + (stops[0].y - a.y) * ease((u - a.x - SHELF) / (stops[0].x - a.x - 2 * SHELF)) : u > stops.at(-1).x + SHELF ? stops.at(-1).y + (b.y - stops.at(-1).y) * ease((u - stops.at(-1).x - SHELF) / (b.x - stops.at(-1).x - 2 * SHELF)) : yAt(u); return [u, v]; }) }); });
  return { stops, yAt, falls, width: stops.at(-1)?.x || 1, top: Math.max(...stops.map(s => Math.max(s.y, s.level))) };
}

const text = (t, { color = '#ececec', px = 220, weight = 800, h = 5 }) => { const c = document.createElement('canvas'), g = c.getContext('2d'), f = `${weight} ${px}px Archivo, Arial, sans-serif`; g.font = f; c.width = Math.ceil(g.measureText(t).width) + 20; c.height = px * 1.1; g.font = f; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(t, 10, c.height / 2);
  const tx = new T.CanvasTexture(c); tx.anisotropy = 8; return new T.Mesh(new T.PlaneGeometry(h * c.width / c.height, h), new T.MeshBasicMaterial({ color, alphaMap: tx, transparent: true, fog: false, depthWrite: false })); };

const VIEW = { z: 1, yaw: 0, pitch: 0, x: 0, y: 0, d: 0 }; // zoom, turn, and how far the visitor moved the view

export class World {
  constructor(canvas, onPick) {
    const gl = this.gl = new T.WebGLRenderer({ canvas, antialias: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    this.canvas = canvas; this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    const s = this.scene = new T.Scene(); s.background = new T.Color(); this.theme = DARK; this.pillar = new T.MeshBasicMaterial(); s.fog = new T.Fog(0xffffff, 40, 150);
    this.cam = new T.PerspectiveCamera(30, 1, .5, 2000);
    this.sky = new T.HemisphereLight(0xffffff, 0xdddddd, .55); s.add(this.sky); this.moving = []; this.dark = 0; this.low = new Scene2008(s); this.low.onDone = () => { if (this.ride) this.ride.done2008 = true; }; const sun = this.sun = new T.DirectionalLight(0xffffff, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .04; s.add(sun, sun.target);
    const floor = new T.Mesh(new T.PlaneGeometry(900, 260), new T.ShadowMaterial({ color: 0x000000, opacity: .16 })); floor.rotation.x = -Math.PI / 2; floor.position.set(200, -.6, -60); floor.receiveShadow = true; this.floor = floor.material; s.add(floor);
    this.pos = 0; this.goal = 0; this.zoom = 1; this.zoomGoal = 1; this.dirty = true; this.view = { ...VIEW }; this.viewGoal = { ...this.view }; this.pair = null; this.mid = null; this.fit = 1; this.inset = [0, 0]; this.insetGoal = [0, 0]; this.last = 0;
    this.rider = rider(); this.rider.visible = false; s.add(this.rider); const puff = new T.SphereGeometry(1, 12, 8); this.puffs = Array.from({ length: 22 }, () => { const o = new T.Mesh(puff, new T.MeshBasicMaterial({ color: 0xcfcfcf, transparent: true })); o.visible = false; s.add(o); return { o, t: 9 }; });
    this.input(onPick); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  set(plan) {
    this.plan = plan; if (this.group) { this.scene.remove(this.group); this.group.traverse(o => { o.geometry?.dispose(); o.material?.alphaMap?.dispose(); }); }
    const g = this.group = new T.Group(), { stops, yAt, falls } = plan, TH = .34, DEEP = 3.4;
    // the line, cut into black and red pieces
    const strip = (x0, x1, f, mat) => { const n = Math.max(2, Math.ceil((x1 - x0) * 5)), up = [], dn = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = f(x), k = (f(Math.min(x + .02, x1)) - f(Math.max(x - .02, x0))) / Math.max(1e-6, Math.min(x + .02, x1) - Math.max(x - .02, x0)), l = Math.hypot(1, k); up.push(new T.Vector2(x, y)); dn.unshift(new T.Vector2(x + k / l * TH, y - TH / l)); }
      const o = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([...up, ...dn]), { depth: DEEP, bevelEnabled: false }), mat); o.position.z = -DEEP / 2; o.castShadow = o.receiveShadow = true; g.add(o); };
    const solid = (s, i, n, end = n ? SHELF : 14) => { const bad = s.m.kind === 'failure'; strip(s.x - (i ? SHELF : 14), s.x + end, () => s.y, bad ? mats.red : mats.line); if (n) strip(s.x + SHELF, n.x - SHELF, yAt, bad || n.m.kind === 'failure' ? mats.red : mats.line); };
    // past today the line is dashed, because none of it has happened
    const dashes = (x0, x1) => { for (let x = x0; x < x1; x += 1.5) strip(x, Math.min(x + .95, x1), yAt, mats.plan); };
    stops.forEach((s, i) => { const n = stops[i + 1]; if (s.m.kind === 'future') dashes(i ? s.x - SHELF : s.x - 14, n ? n.x - SHELF : s.x + 14); else if (n?.m.kind === 'future') { solid(s, i, null, SHELF); dashes(s.x + SHELF, n.x - SHELF); } else solid(s, i, n); });
    const redFlat = this.redFlat = new T.MeshBasicMaterial({ color: RED, side: T.DoubleSide }); this.years = []; this.moving = []; this.low.stop();
    falls.forEach(({ a, b, pts }) => { const s = new T.Shape([new T.Vector2(a.x + SHELF, a.y), new T.Vector2(b.x - SHELF, b.y), ...pts.slice().reverse().map(p => new T.Vector2(p[0], p[1] - .1))]); const o = new T.Mesh(new T.ShapeGeometry(s), redFlat); o.position.z = -1.72; g.add(o); });
    let yr = '', yx = -99; const pillar = this.pillar;
    stops.forEach((s, i) => { const o = build(s.m); o.position.set(s.x, s.y, 0); o.userData.i = i; g.add(o); s.obj = o;
      const h = s.y + .6 - TH; if (h > .3) { const p = new T.Mesh(new T.CylinderGeometry(.07, .07, h, 8), pillar); p.position.set(s.x, h / 2 - .6, -.2); g.add(p); }
      const y = s.m.date.slice(0, 4); if (y !== yr && s.x - yx > 15) { yr = y; yx = s.x; const t = text(y, { color: '#e6e6e6', h: 5.4 }); t.position.set(s.x + 2, s.level + 4.2, -9); g.add(t); this.years.push(t.material); }
      if (s.m.kind === 'failure' && s.m.imp === 3) { const t = text(say('signMoney'), { color: '#e4002b', h: 1.5 }); t.rotation.x = -Math.PI / 2; t.position.set(s.x + .6, -.55, 4.2); if (s.m.id !== 'falcon1-failures') g.add(t); } });
    const last = stops.findLast(s => s.m.kind !== 'future'); this.now = null; if (last && stops[last.i + 1]) { const x = last.x + SHELF + .4, t = text(say('signToday'), { h: 1.5 }), p = new T.Mesh(new T.BoxGeometry(.07, 3, .07), this.now = new T.MeshBasicMaterial()); t.material.color = this.now.color; t.position.set(x + .05 + t.geometry.parameters.width / 2, last.y + 3.1, -1.75); p.position.set(x - .2, last.y + 1.75, -1.75); p.scale.y = 1.2; g.add(t, p); }
    // an arc from each idea to the day it became real
    this.arcs = []; stops.forEach(s => { if (s.m.kind !== 'idea') return; const e = stops.find(o => o.m.id === s.m.relatedTo); if (!e) return; const w = e.x - s.x, c = new T.CubicBezierCurve3(new T.Vector3(s.x, s.y + 2.6, 0), new T.Vector3(s.x + w * .18, Math.max(s.y, e.y) + 4 + w * .1, -1), new T.Vector3(e.x - w * .18, Math.max(s.y, e.y) + 4 + w * .1, -1), new T.Vector3(e.x, e.y + 4.3, 0));
      const l = new T.Line(new T.BufferGeometry().setFromPoints(c.getPoints(160)), new T.LineDashedMaterial({ color: this.theme.arc, dashSize: .5, gapSize: .35 })); l.computeLineDistances(); g.add(l); this.arcs.push({ l, c, a: s, b: e, ids: [s.m.id, e.m.id] }); });
    this.now?.color.copy(this.theme.arcOn); this.pair = null; this.scene.add(g); this.shown = null; this.dirty = true;
  }
  // Play an object's movement, or hold it at the start until the camera gets there
  arrive(s, wait) { if (this.calm.matches || !MOTION[s.m.id]) return; let v = this.moving.find(q => q.s === s); if (!v) this.moving.push(v = { s }); v.t = 0; v.wait = wait; pose(s.obj, s.m.id, 0); }
  probe(id, t) { pose(this.plan.stops.find(s => s.m.id === id).obj, id, t); this.dirty = true; }
  settle() { this.moving.forEach(v => pose(v.s.obj, v.s.m.id, 1e3)); this.moving = []; }
  // the 2008 scene, only when nobody asked for less motion
  play2008() { const s = this.plan.stops.find(q => q.m.id === LOW); if (!s || this.calm.matches) return; this.low.stop(); this.low.start(s.x, s.y); this.arrive(s, false); this.dirty = true; }
  live(dt) {
    const r = this.ride, held = r?.paused || this.hold, k = r ? r.speed : 1;
    if (!held) this.moving = this.moving.filter(v => { const far = Math.abs(v.s.x - this.pos); if (v.wait) { if (r ? v.s.x - this.pos > 4.6 : far > 2.5 || this.zoom > .25) return true; v.wait = false; } v.t += dt * k; pose(v.s.obj, v.s.m.id, v.t); this.dirty = true; return v.t < MOTION[v.s.m.id][0]; });
    if (this.pending && !this.low.on && !r && Math.abs(this.goal - this.pos) < .4 && this.zoom < .1) { this.pending = false; this.play2008(); }
    if (this.low.on && !held) { this.low.tick(dt * k); this.dirty = true; }
    // on the ride, dusk begins with the first lost rockets
    const s = r && this.plan.stops.find(q => q.m.id === LOW), a = s && this.plan.stops[s.i - 1], dusk = s && !r.done2008 && a && this.pos > a.x - 3 && this.pos < s.x + 3 ? .45 : 0, goal = this.low.on ? this.low.dark : dusk;
    if (Math.abs(goal - this.dark) > .002) { this.dark += (goal - this.dark) * Math.min(1, dt * 4); this.dirty = true; } else if (this.dark !== goal) { this.dark = goal; this.dirty = true; }
    if (this.dark !== this.shown) { const d = this.shown = this.dark; this.scene.background.lerpColors(this.theme.bg, this.theme.night, d); this.scene.fog.color.copy(this.scene.background); this.redFlat.color.lerpColors(redDay, redNight, d); this.years.forEach(m => m.color.lerpColors(this.theme.year, this.theme.yearNight, d)); this.sky.intensity = .55 - .25 * d; this.sun.intensity = 2.6 - 1.7 * d; this.onDark?.(d > .4); }
  }
  setTheme(light) { const t = this.theme = light ? LIGHT : DARK; shade(light); this.pillar.color.copy(t.pillar); this.now?.color.copy(t.arcOn); this.floor.opacity = light ? .16 : .4; this.arcs?.forEach(a => a.l.material.color.copy(a.on ? t.arcOn : t.arc)); this.shown = null; this.dirty = true; }
  go(i, jump) { const s = this.plan.stops[i]; if (!s) return; const again = this.at === s && !jump; this.at = s; if (!again) { this.low.stop(); this.settle(); this.pending = s.m.id === LOW && !this.still; if (!this.still && !this.pending) this.arrive(s, true); Object.assign(this.viewGoal, { x: 0, y: 0, d: 0 }); this.moved(); } this.goal = s.x; this.zoomGoal = 0; if (jump || this.calm.matches) { this.pos = s.x; this.zoom = 0; this.y = null; } this.pair = this.arcs.find(a => a.ids.includes(s.m.id)) || null; this.arcs.forEach(a => { const on = a.ids.includes(s.m.id); a.on = on; a.l.material.color.copy(on ? this.theme.arcOn : this.theme.arc); a.l.material.dashSize = on ? .7 : .35; }); this.dirty = true; }
  overview(jump) { this.at = null; this.pending = false; this.low.stop(); this.settle(); this.zoomGoal = 1; this.goal = 0; this.pair = null; this.resetView(); this.setInset(0, 0); if (jump || this.calm.matches) { this.zoom = 1; this.pos = 0; } this.dirty = true; }
  // The ride: Musk travels the whole line without stopping, slower where there is something to read.
  startRide(i, onStop, onEnd) { this.at = null; this.pending = false; this.low.stop(); this.settle(); this.plan.stops.forEach((s, k) => k >= i && s.m.id !== LOW && this.arrive(s, true)); this.ride = { onStop, onEnd, at: -1, hold: 0, paused: false, speed: 1, puff: 0 }; this.pair = null; this.resetView(); this.pos = this.goal = i ? this.plan.stops[i].x : -7; this.zoomGoal = 0; this.y = null; this.rider.visible = true; this.dirty = true; }
  stopRide() { this.ride = null; this.low.stop(); this.settle(); this.rider.visible = false; this.puffs.forEach(p => { p.o.visible = false; p.t = 9; }); this.dirty = true; }
  skip(i) { const s = this.plan.stops[i]; if (!this.ride || !s) return; this.pos = this.goal = s.x; this.ride.at = i; this.ride.hold = 0; this.low.stop(); this.ride.done2008 = false; this.moving = this.moving.filter(v => v.s.x > s.x || (pose(v.s.obj, v.s.m.id, 1e3), false)); if (s.m.id !== LOW) this.arrive(s, false); this.ride.onStop(i); this.dirty = true; }
  flyRide(dt) {
    const r = this.ride, S = this.plan.stops, step = dt * r.speed;
    if (this.zoom > .02 && !this.calm.matches) return;
    if (this.calm.matches) { r.hold -= step; if (r.hold <= 0) { if (r.at >= S.length - 1) { r.paused = true; return r.onEnd(); } r.at++; this.pos = S[r.at].x; r.hold = 3.6 / PACE; r.onStop(r.at); } }
    else {
      const near = S.reduce((a, s) => Math.abs(s.x - this.pos) < Math.abs(a.x - this.pos) ? s : a), k = ease(Math.min(1, Math.abs(near.x - this.pos) / 3.4)), slow = near.m.kind === 'idea' ? 3.4 : near.m.imp === 3 ? 1.75 : 2.3;
      const low = S.find(s => s.m.id === LOW), heavy = low && !r.done2008 && this.pos > low.x - 9 && this.pos < low.x + 1.6;
      if (heavy && this.pos > low.x + 1.45) { if (!this.low.on) this.play2008(); return; } // hold here while 2008 plays out
      this.pos += (slow + (10 - slow) * k) * step * PACE; if (heavy) this.pos = Math.min(this.pos, low.x + 1.5);
      const i = S.findLastIndex(s => s.x - 3 <= this.pos); if (i > r.at) { r.at = i; r.onStop(i); }
      if (this.pos > S.at(-1).x + 3) { r.paused = true; r.onEnd(); }
    }
    this.goal = this.pos;
  }
  poseRide(now, dt) {
    const p = this.plan, r = this.ride, o = this.rider, u = o.userData, y = p.yAt(this.pos), k = (p.yAt(this.pos + 1) - p.yAt(this.pos - 1)) / 2, bob = this.calm.matches ? 0 : Math.sin(now / 420) * .1;
    o.position.set(this.pos, y + 1.35 + bob, 3.7); const tilt = Math.max(-1.05, Math.min(.85, Math.atan(k))), e = Math.min(1, dt * 7); o.rotation.z += (tilt - o.rotation.z) * e;
    const fall = k < -.15, up = fall ? 0 : k > .15 ? 1 : .35, f = (fall ? .001 : .75 + up * .55 + Math.sin(now / 45) * .12); u.flame.scale.set(f, Math.min(1, f), Math.min(1, f)); u.flame.visible = !fall;
    [u.L, u.R].forEach((a, i) => { a.rotation.z += ((fall ? 2.5 : k > .15 && i ? 1.5 : -.35) - a.rotation.z) * e; }); u.man.rotation.z += ((fall ? .3 : k > .15 ? -.12 : 0) - u.man.rotation.z) * e;
    if (!this.calm.matches && !r.paused && (r.puff -= dt) <= 0) { r.puff = fall ? .06 : .12; const q = this.puffs.reduce((a, b) => b.t > a.t ? b : a), c = Math.cos(o.rotation.z), s = Math.sin(o.rotation.z); q.t = 0; q.o.visible = true; q.big = fall ? .5 : .3; q.o.material.color.set(fall ? 0x4a4a4a : 0xcfcfcf); q.o.position.set(o.position.x - c * 2.4, o.position.y - s * 2.4, 3.6 + (Math.random() - .5) * .3); }
    this.puffs.forEach(q => { if (!q.o.visible || r.paused) return; q.t += dt; const a = q.t / 1.1; if (a > 1) { q.o.visible = false; return; } q.o.scale.setScalar(q.big * (.35 + a)); q.o.material.opacity = .85 * (1 - a); });
  }
  // The visitor's own zoom, turn and move, on top of wherever the camera is
  zoomBy(f) { const g = this.viewGoal; g.z = Math.max(.4, Math.min(this.zoomGoal ? 2.6 : 22, g.z * f)); this.moved(); }
  turnBy(yaw, pitch) { const g = this.viewGoal, v = this.view; g.yaw += yaw; g.pitch = Math.max(-.35, Math.min(1.25, g.pitch + pitch)); v.yaw = g.yaw; v.pitch = g.pitch; this.moved(); }
  // slide the world with the pointer, at the depth of what the camera looks at, and stop just past the ends of the line
  panBy(dx, dy) {
    const g = this.viewGoal, v = this.view, c = this.center, k = 2 * this.reach * Math.tan(this.cam.fov * Math.PI / 360) / this.canvas.clientHeight, e = this.cam.matrixWorld.elements, to = (n, i, lo, hi) => { v[n] = g[n] = Math.max(lo, Math.min(hi, c.getComponent(i) + g[n] - dx * k * e[i] + dy * k * e[4 + i])) - c.getComponent(i); };
    to('x', 0, -4, this.plan.width + 4); to('y', 1, 0, this.plan.top + 6); to('d', 2, -12, 12); this.moved();
  }
  resetView() { const v = this.view; v.yaw = Math.atan2(Math.sin(v.yaw), Math.cos(v.yaw)); this.viewGoal = { ...VIEW }; this.moved(); }
  // far enough back to hold the idea and the day it went live
  showPair() { if (!this.pair) return; this.fit = this.fitPair(); this.viewGoal = { ...VIEW, z: Math.max(1.4, this.fit * 1.02) }; this.moved(); }
  fitPair() { const { a, b } = this.pair, w = b.x - a.x, t = Math.tan(Math.PI / 12), free = 1 - Math.abs(this.insetGoal[0]) * 2 / Math.max(1, this.canvas.clientWidth); return Math.max((w * 1.22 + 9) / (2 * t * this.cam.aspect * Math.max(.4, free)), (this.peak() + 7) / (2 * t)) / 19.5; }
  peak() { const { a, b } = this.pair; return Math.max(a.y, b.y) + 4 + (b.x - a.x) * .075 - Math.min(a.y, b.y); }
  moved() { if (this.calm.matches) this.view = { ...this.viewGoal }; this.dirty = true; const g = this.viewGoal; this.onView?.(Math.abs(g.z - 1) > .02 || Math.abs(g.yaw) > .01 || Math.abs(g.pitch) > .01 || Math.hypot(g.x, g.y, g.d) > .05); }
  // where the arc from idea to launch falls on the screen, once there is room to see it
  arcOnScreen() { if (!this.pair || this.ride || this.zoom > .2 || this.view.z < Math.max(1.2, Math.min(1.5, this.fit * .6))) return null; const w = this.canvas.clientWidth, h = this.canvas.clientHeight, v = new T.Vector3(); return this.pair.c.getPoints(60).map(p => { v.copy(p).project(this.cam); return v.z > 1 ? null : [(v.x + 1) / 2 * w, (1 - v.y) / 2 * h]; }); }
  // room taken by the full story, so the object stays in the free part of the view
  setInset(x, y) { this.insetGoal = [x, y]; if (this.calm.matches) this.inset = [x, y]; this.dirty = true; }
  size() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.gl.setPixelRatio(Math.min(devicePixelRatio, 2)); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = true; }
  place() {
    const p = this.plan, a = this.cam.aspect, want = p.yAt(this.pos); this.y = this.y == null || this.calm.matches ? want : this.y + (want - this.y) * .16; if (Math.abs(want - this.y) > .01) this.dirty = true;
    const wide = Math.min(1, Math.max(0, (a - .8) / 1.2)), d = 24 - wide * 5, near = new T.Vector3(this.pos - 4.5 * wide - 1.5, this.y + 3.7, d), nearLook = new T.Vector3(this.pos - 1.6 * wide, this.y + 1.55 + (1 - wide) * 1.5, 0);
    // from far: stand at the beginning and look along the whole climb
    const t = p.top, tall = Math.min(1, Math.max(0, (.9 - a) / .3)), far = new T.Vector3(-17 - 8 * wide, t * .52 + 5, 30 + (1 - wide) * 26 + tall * 12), farLook = new T.Vector3(18 + 14 * wide - tall * 2, t * .36 + (1 - wide) * 4 - tall * 9, -8), z = ease(this.zoom);
    const look = nearLook.lerp(farLook, z), off = near.lerp(far, z).sub(look), v = this.view, len = off.length(), smooth01 = q => ease(Math.max(0, Math.min(1, q)));
    // zooming out drifts from the current stop to the middle of its idea and launch, then to the middle of the whole line
    const home = look.clone(); let fit = 5; if (this.pair) { fit = this.fitPair(); const { a: i, b: e } = this.pair; home.set((i.x + e.x) / 2, Math.min(i.y, e.y) + this.peak() / 2, 0); }
    this.fit = fit; if (!this.mid || this.calm.matches) this.mid = home.clone(); else { this.mid.lerp(home, .12); if (this.mid.distanceTo(home) > .05) this.dirty = true; }
    if (z < .5 && !this.ride) { look.lerp(this.mid, smooth01((v.z - 1) / Math.max(.3, fit - 1))); look.lerp(new T.Vector3(p.width / 2, p.top / 2, 0), smooth01((v.z - fit * 1.25) / 9)); }
    this.center = look.clone(); look.add(new T.Vector3(v.x, v.y, v.d)); const slid = Math.hypot(v.x, v.y, v.d) > .05;
    const r = this.reach = len * v.z, yaw = Math.atan2(off.x, off.z) + v.yaw, pitch = Math.max(-.02, Math.min(1.5, Math.asin(off.y / len) + v.pitch)), far1 = Math.max(1, v.z);
    this.cam.position.set(look.x + r * Math.cos(pitch) * Math.sin(yaw), Math.max(.2, look.y + r * Math.sin(pitch)), look.z + r * Math.cos(pitch) * Math.cos(yaw)); this.cam.near = Math.max(.3, r * .02); this.cam.updateProjectionMatrix();
    this.scene.fog.near = (40 + 40 * z) * far1; this.scene.fog.far = (150 + 130 * z) * far1; this.cam.lookAt(look);
    const wideSun = far1 > 1.6 || slid, c = z > .5 ? 40 : wideSun ? look.x : this.pos, cy = z > .5 ? 6 : wideSun ? look.y : this.y, sp = z > .5 ? 60 : wideSun ? Math.min(120, 15 * Math.ceil(far1)) : 15, m = Math.max(1, sp / 30), k = this.sun.shadow.camera; this.sun.position.set(c - 9 * m, cy + 22 * m, 16 * m); this.sun.target.position.set(c, cy, 0); if (k.right !== sp) { Object.assign(k, { left: -sp, right: sp, top: sp, bottom: -sp, near: 1, far: 80 * m }); k.updateProjectionMatrix(); }
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (this.inset[0] || this.inset[1]) this.cam.setViewOffset(w, h, this.inset[0], this.inset[1], w, h); else this.cam.clearViewOffset();
  }
  loop(now = 0) {
    requestAnimationFrame(this.loop); if (!this.plan) return; const dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    if (this.ride && !this.ride.paused) { this.flyRide(dt); this.dirty = true; }
    this.live(dt);
    this.inset.forEach((v, i) => { const g = this.insetGoal[i]; if (v !== g) { this.inset[i] = Math.abs(g - v) < .5 ? g : v + (g - v) * .16; this.dirty = true; } });
    { const d = this.goal - this.pos; if (Math.abs(d) > .004) { this.pos += Math.abs(d) < .01 ? d : d * (Math.abs(d) > 40 ? .12 : .075); this.dirty = true; } }
    const v = this.view, vg = this.viewGoal; for (const n in v) { const q = vg[n] - v[n]; if (q) { v[n] = Math.abs(q) < .0008 ? vg[n] : v[n] + q * .14; this.dirty = true; } }
    const e = this.zoomGoal - this.zoom; if (Math.abs(e) > .0005) { this.zoom += Math.sign(e) * Math.min(Math.abs(e), .018); this.dirty = true; }
    if (!this.dirty) return; this.dirty = false; if (this.ride) this.poseRide(now, dt); this.place(); this.gl.render(this.scene, this.cam); this.onFrame?.();
  }
  input(pick) {
    const c = this.canvas, down = new Map(); let moved = 0, gap = 0;
    const spread = () => { const [a, b] = [...down.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    c.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; if (!down.size) moved = 0; down.set(e.pointerId, { x: e.clientX, y: e.clientY }); c.setPointerCapture(e.pointerId); if (down.size === 2) { gap = spread(); moved = 99; } });
    c.addEventListener('pointermove', e => { c.style.cursor = e.shiftKey ? 'move' : ''; const p = down.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (down.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved <= 6) return; if (e.shiftKey) this.panBy(dx, dy); else this.turnBy(-dx * .006, dy * .005); } p.x = e.clientX; p.y = e.clientY; if (down.size === 2) { const n = spread(); if (n > 10) { this.zoomBy(gap / n); gap = n; } } });
    const end = e => { if (!down.delete(e.pointerId)) return; if (moved > 6 || e.type !== 'pointerup') return;
      const b = c.getBoundingClientRect(), r = new T.Raycaster(); r.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam); let o = r.intersectObject(this.group, true).find(h => h.object.isMesh)?.object; while (o && o.userData.i == null) o = o.parent; if (o) pick(o.userData.i); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(Math.exp(Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 30 : 1))) * (e.ctrlKey ? .01 : .0016))); }, { passive: false });
    c.addEventListener('contextmenu', e => { e.preventDefault(); this.resetView(); });
  }
}
