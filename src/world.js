import * as T from 'three';
import { build, mats, RED } from './models.js';

export const time = m => { const [y, mo = 7, d = 15] = m.date.split('-').map(Number); return y + (mo - 1) / 12 + d / 365; };
const SHELF = 2.7, TOP = 9;
const ease = t => t * t * (3 - 2 * t);

// Where every stop sits. Milestones lift the line by importance. Failures drop it: the defining ones almost to the floor.
export function layout(list) {
  let L = 3, x = 0, prev = null; const only = list.every(m => m.kind === 'failure'); if (only) L = TOP;
  const stops = list.map((m, i) => {
    if (m.kind === 'milestone') L += [0, .7, 1.2, 1.8][m.imp];
    const y = m.kind === 'failure' ? (m.imp === 3 ? .55 + (i % 3) * .25 : Math.max(1.2, L - (m.imp === 2 ? 5 : 2.6))) : L;
    if (prev) x += 6.6 + Math.min(4, (time(m) - time(prev.m)) * 1.3) + Math.abs(y - prev.y) * .16;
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

export class World {
  constructor(canvas, onPick) {
    const gl = this.gl = new T.WebGLRenderer({ canvas, antialias: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    this.canvas = canvas; this.calm = matchMedia('(prefers-reduced-motion: reduce)');
    const s = this.scene = new T.Scene(); s.background = new T.Color(0xffffff); s.fog = new T.Fog(0xffffff, 40, 150);
    this.cam = new T.PerspectiveCamera(30, 1, .5, 400);
    s.add(new T.HemisphereLight(0xffffff, 0xdddddd, .55)); const sun = this.sun = new T.DirectionalLight(0xffffff, 2.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .04; s.add(sun, sun.target);
    const floor = new T.Mesh(new T.PlaneGeometry(900, 260), new T.ShadowMaterial({ color: 0x000000, opacity: .16 })); floor.rotation.x = -Math.PI / 2; floor.position.set(200, -.6, -60); floor.receiveShadow = true; s.add(floor);
    this.pos = 0; this.goal = 0; this.zoom = 1; this.zoomGoal = 1; this.dirty = true; this.side = 0;
    this.input(onPick); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  set(plan) {
    this.plan = plan; if (this.group) { this.scene.remove(this.group); this.group.traverse(o => { o.geometry?.dispose(); o.material?.alphaMap?.dispose(); }); }
    const g = this.group = new T.Group(), { stops, yAt, falls } = plan, TH = .34, DEEP = 3.4;
    // the line, cut into black and red pieces
    const strip = (x0, x1, f, mat) => { const n = Math.max(2, Math.ceil((x1 - x0) * 5)), up = [], dn = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = f(x), k = (f(Math.min(x + .02, x1)) - f(Math.max(x - .02, x0))) / Math.max(1e-6, Math.min(x + .02, x1) - Math.max(x - .02, x0)), l = Math.hypot(1, k); up.push(new T.Vector2(x, y)); dn.unshift(new T.Vector2(x + k / l * TH, y - TH / l)); }
      const o = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([...up, ...dn]), { depth: DEEP, bevelEnabled: false }), mat); o.position.z = -DEEP / 2; o.castShadow = o.receiveShadow = true; g.add(o); };
    stops.forEach((s, i) => { const bad = s.m.kind === 'failure', n = stops[i + 1]; strip(s.x - (i ? SHELF : 14), s.x + (n ? SHELF : 14), () => s.y, bad ? mats.red : mats.black); if (n) strip(s.x + SHELF, n.x - SHELF, yAt, bad || n.m.kind === 'failure' ? mats.red : mats.black); });
    const redFlat = new T.MeshBasicMaterial({ color: RED, side: T.DoubleSide });
    falls.forEach(({ a, b, pts }) => { const s = new T.Shape([new T.Vector2(a.x + SHELF, a.y), new T.Vector2(b.x - SHELF, b.y), ...pts.slice().reverse().map(p => new T.Vector2(p[0], p[1] - .1))]); const o = new T.Mesh(new T.ShapeGeometry(s), redFlat); o.position.z = -1.72; g.add(o); });
    let yr = '', yx = -99; const pillar = new T.MeshBasicMaterial({ color: 0xcfcfcf });
    stops.forEach((s, i) => { const o = build(s.m); o.position.set(s.x, s.y, 0); o.userData.i = i; g.add(o); s.obj = o;
      const h = s.y + .6 - TH; if (h > .3) { const p = new T.Mesh(new T.CylinderGeometry(.07, .07, h, 8), pillar); p.position.set(s.x, h / 2 - .6, -.2); g.add(p); }
      const y = s.m.date.slice(0, 4); if (y !== yr && s.x - yx > 15) { yr = y; yx = s.x; const t = text(y, { color: '#e6e6e6', h: 5.4 }); t.position.set(s.x + 2, s.level + 4.2, -9); g.add(t); }
      if (s.m.kind === 'failure' && s.m.imp === 3) { const t = text('Out of money', { color: '#e4002b', h: 1.5 }); t.rotation.x = -Math.PI / 2; t.position.set(s.x + .6, -.55, 4.2); if (s.m.id !== 'falcon1-failures') g.add(t); } });
    // an arc from each idea to the day it became real
    this.arcs = []; stops.forEach(s => { if (s.m.kind !== 'idea') return; const e = stops.find(o => o.m.id === s.m.relatedTo); if (!e) return; const w = e.x - s.x, c = new T.CubicBezierCurve3(new T.Vector3(s.x, s.y + 2.6, 0), new T.Vector3(s.x + w * .18, Math.max(s.y, e.y) + 4 + w * .1, -1), new T.Vector3(e.x - w * .18, Math.max(s.y, e.y) + 4 + w * .1, -1), new T.Vector3(e.x, e.y + 4.3, 0));
      const l = new T.Line(new T.BufferGeometry().setFromPoints(c.getPoints(160)), new T.LineDashedMaterial({ color: 0x9a9a9a, dashSize: .5, gapSize: .35 })); l.computeLineDistances(); g.add(l); this.arcs.push({ l, ids: [s.m.id, e.m.id] }); });
    this.scene.add(g); this.dirty = true;
  }
  go(i, jump) { const s = this.plan.stops[i]; if (!s) return; this.goal = s.x; this.zoomGoal = 0; if (jump || this.calm.matches) { this.pos = s.x; this.zoom = 0; this.y = null; } this.arcs.forEach(a => { const on = a.ids.includes(s.m.id); a.l.material.color.set(on ? 0x111111 : 0xb5b5b5); a.l.material.dashSize = on ? .7 : .35; }); this.dirty = true; }
  overview(jump) { this.zoomGoal = 1; this.goal = 0; if (jump || this.calm.matches) { this.zoom = 1; this.pos = 0; } this.dirty = true; }
  size() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.gl.setPixelRatio(Math.min(devicePixelRatio, 2)); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = true; }
  place() {
    const p = this.plan, a = this.cam.aspect, want = p.yAt(this.pos); this.y = this.y == null || this.calm.matches ? want : this.y + (want - this.y) * .16; if (Math.abs(want - this.y) > .01) this.dirty = true;
    const wide = Math.min(1, Math.max(0, (a - .8) / 1.2)), d = 24 - wide * 5, near = new T.Vector3(this.pos - 4.5 * wide - 1.5, this.y + 3.7, d), nearLook = new T.Vector3(this.pos - 1.6 * wide, this.y + 1.55 + (1 - wide) * 1.5, 0);
    // from far: stand at the beginning and look along the whole climb
    const t = p.top, far = new T.Vector3(-17 - 8 * wide, t * .52 + 5, 30 + (1 - wide) * 26), farLook = new T.Vector3(18 + 14 * wide, t * .36 + (1 - wide) * 4, -8), z = ease(this.zoom);
    this.scene.fog.near = 40 + 40 * z; this.scene.fog.far = 150 + 130 * z; this.cam.position.lerpVectors(near, far, z); const look = nearLook.lerp(farLook, z); this.cam.lookAt(look);
    const c = z > .5 ? 40 : this.pos, cy = z > .5 ? 6 : this.y, sp = z > .5 ? 60 : 15, k = this.sun.shadow.camera; this.sun.position.set(c - 9, cy + 22, 16); this.sun.target.position.set(c, cy, 0); if (k.right !== sp) { Object.assign(k, { left: -sp, right: sp, top: sp, bottom: -sp, near: 1, far: 80 }); k.updateProjectionMatrix(); }
  }
  loop() {
    requestAnimationFrame(this.loop); if (!this.plan) return;
    if (!this.drag) { const d = this.goal - this.pos; if (Math.abs(d) > .004) { this.pos += Math.abs(d) < .01 ? d : d * (Math.abs(d) > 40 ? .12 : .075); this.dirty = true; } }
    const e = this.zoomGoal - this.zoom; if (Math.abs(e) > .0005) { this.zoom += Math.sign(e) * Math.min(Math.abs(e), .018); this.dirty = true; }
    if (!this.dirty) return; this.dirty = false; this.place(); this.gl.render(this.scene, this.cam);
  }
  input(pick) {
    const c = this.canvas; let d = null;
    c.addEventListener('pointerdown', e => { d = { x: e.clientX, p: this.pos, m: 0 }; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (!d) return; const v = e.clientX - d.x; d.m = Math.max(d.m, Math.abs(v)); if (d.m > 6 && this.zoomGoal === 0) { this.drag = true; this.pos = Math.max(-2, Math.min(this.plan.width + 2, d.p - v * .028)); this.dirty = true; } });
    const end = e => { if (!d) return; const m = d.m; d = null; const was = this.drag; this.drag = false; const S = this.plan.stops;
      if (was) return pick(S.reduce((a, s) => Math.abs(s.x - this.pos) < Math.abs(a.x - this.pos) ? s : a).i);
      if (m <= 6 && e.type === 'pointerup') { const b = c.getBoundingClientRect(), r = new T.Raycaster(); r.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam); let o = r.intersectObject(this.group, true).find(h => h.object.isMesh)?.object; while (o && o.userData.i == null) o = o.parent; if (o) pick(o.userData.i); } };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
  }
}
