// The line, the stages on it, the camera, and the clock of the scene that is playing.
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mats, shade, words, clamp, ease, span, lerp, RED } from './kit.js';
import { SCENES } from './scenes.js';

const C = v => new T.Color(v), LIGHT = { bg: C(0xffffff), space: C(0x15171b), year: C(0xe6e6e6) }, DARK = { bg: C(0x333333), space: C(0x07080a), year: C(0x4d4d4d) };
const VIEW = { z: 1, yaw: 0, pitch: 0, x: 0, y: 0 }, FOV = 30, TAN = Math.tan(FOV * Math.PI / 360), THICK = .34, DEEP = 3.4;

// Successes lift the line, losses drop it. Stages are as wide as their scene needs.
export function layout(list, sizes) {
  let level = 4, x = 0, prev = null; const stops = list.map((m, i) => {
    if (m.kind === 'win' || m.kind === 'mixed' || m.kind === 'plan') level += m.lift; if (m.kind === 'engine' || m.kind === 'pad') level += .35;
    const y = m.kind === 'loss' ? Math.max(1.4, level - m.drop) : level, { l, r } = sizes(m.id);
    if (prev) x += prev.r + 6 + Math.abs(y - prev.y) * .8 + l; return prev = { m, i, x, y, l, r, level };
  });
  const yAt = u => { if (u <= stops[0].x + stops[0].r) return stops[0].y; for (let i = 1; i < stops.length; i++) { const a = stops[i - 1], b = stops[i]; if (u <= b.x + b.r) return lerp(a.y, b.y, ease(span(u, a.x + a.r, b.x - b.l))); } return stops.at(-1).y; };
  return { stops, yAt, width: stops.at(-1).x, top: Math.max(...stops.map(s => s.y)) };
}

export class World {
  constructor(canvas, onPick) {
    const gl = this.gl = new T.WebGLRenderer({ canvas, antialias: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    this.canvas = canvas; this.calm = matchMedia('(prefers-reduced-motion: reduce)'); this.scenes = new Map(); this.theme = DARK;
    const s = this.scene = new T.Scene(); s.background = new T.Color(); s.fog = new T.Fog(0xffffff, 60, 220); this.cam = new T.PerspectiveCamera(FOV, 1, .5, 2500);
    const env = new T.PMREMGenerator(gl); s.environment = env.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .6;
    this.sky = new T.HemisphereLight(0xffffff, 0xdddddd, .55); s.add(this.sky); const sun = this.sun = new T.DirectionalLight(0xffffff, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { near: 1, far: 90 }); s.add(sun, sun.target);
    const star = new Float32Array(900); for (let i = 0; i < 300; i++) { const a = i * 2.39996, r = 14 + (i * 37 % 100) * .62; star.set([Math.cos(a) * r * 1.5, Math.sin(a) * r, -60 - i % 7 * 6], i * 3); }
    this.stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(star, 3)), new T.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); this.stars.frustumCulled = false; s.add(this.stars);
    this.pos = this.goal = 0; this.far = this.farGoal = 1; this.view = { ...VIEW }; this.viewGoal = { ...VIEW }; this.t = 0; this.speed = 1; this.playing = false; this.dirty = true; this.last = 0; this.frame = null; this.dark = -1;
    this.input(onPick); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  stage(id) { if (!this.scenes.has(id)) { const s = SCENES[id](); s.pose(s.rest); this.scenes.set(id, s); } return this.scenes.get(id); }
  size4(id) { return this.stage(id); }
  set(plan) {
    this.plan = plan; if (this.group) { this.group.children.slice().forEach(o => this.group.remove(o)); this.scene.remove(this.group); }
    const g = this.group = new T.Group(), { stops, yAt } = plan; this.years = [];
    const strip = (x0, x1, f, mat) => { const n = Math.max(2, Math.ceil((x1 - x0) * 3)), up = [], dn = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n, y = f(x); up.push(new T.Vector2(x, y)); dn.unshift(new T.Vector2(x, y - THICK * (1 + Math.min(1.4, Math.abs(f(x + .05) - f(x - .05)) * 6)))); } const o = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([...up, ...dn]), { depth: DEEP, bevelEnabled: false }), mat); o.position.z = -DEEP / 2; o.castShadow = o.receiveShadow = true; g.add(o); };
    const dashes = (a, b) => { for (let x = a; x < b; x += 1.6) strip(x, Math.min(x + 1, b), yAt, mats.line); };
    this.redFlat ||= new T.MeshBasicMaterial({ color: RED, side: T.DoubleSide });
    stops.forEach((s, i) => { const n = stops[i + 1], bad = s.m.kind === 'loss', a = s.x - s.l - (i ? 0 : 12), b = s.x + s.r + (n ? 0 : 12); if (s.m.kind === 'plan') dashes(a, b); else strip(a, b, yAt, bad ? mats.red : mats.line); if (n) (n.m.kind === 'plan' ? dashes : strip)(s.x + s.r, n.x - n.l, yAt, bad || n.m.kind === 'loss' ? mats.red : mats.line);
      const o = this.stage(s.m.id).root; o.position.set(s.x, s.y, 0); o.userData.i = i; g.add(o); });
    // each run of losses leaves a red area between where the line was and where it fell
    stops.forEach((s, i) => { if (s.m.kind !== 'loss' || stops[i - 1]?.m.kind === 'loss') return; let j = i; while (stops[j + 1]?.m.kind === 'loss') j++; const a = stops[i - 1], b = stops[j + 1]; if (!a || !b) return; const x0 = a.x + a.r, x1 = b.x - b.l, pts = [[x0, a.y], [x1, b.y]]; for (let k = 160; k >= 0; k--) { const u = x0 + (x1 - x0) * k / 160; pts.push([u, yAt(u) - .1]); } const o = new T.Mesh(new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p)))), this.redFlat); o.position.z = -1.9; g.add(o); });
    let yr = ''; stops.forEach(s => { const y = s.m.date.slice(0, 4); if (y === yr || s.m.kind === 'plan') return; yr = y; const w = words(y, { h: 6.4 }); w.position.set(s.x + 1, s.level + 7.4, -13); g.add(w); this.years.push(w.material); });
    this.scene.add(g); this.dark = -1; this.dirty = true;
  }
  setTheme(light) { this.theme = light ? LIGHT : DARK; shade(light); this.dark = -1; this.dirty = true; }

  // ---- the clock
  get now() { return this.at && this.stage(this.at.m.id); }
  go(i, { jump, still } = {}) {
    const s = this.plan.stops[i]; if (!s) return; if (this.at && this.at !== s) { const old = this.now; old.pose(old.rest); }
    this.at = s; const a = this.now, calm = this.calm.matches; this.t = calm || still ? a.dur : 0; a.pose(this.t); this.playing = false; this.wait = !calm && !still && a.dur > 0;
    this.goal = s.x; this.farGoal = 0; this.viewGoal = { ...VIEW }; if (Math.abs(this.goal - this.pos) > 90) this.pos = this.goal - Math.sign(this.goal - this.pos) * 45; if (jump || calm) { this.pos = s.x; this.far = 0; this.frame = null; this.view = { ...VIEW }; } this.moved(); this.onClock?.();
  }
  overview(jump) { if (this.at) this.now.pose(this.now.rest); this.at = null; this.playing = this.wait = false; this.goal = 0; this.farGoal = 1; this.viewGoal = { ...VIEW }; if (this.pos > 120) this.pos = 120; if (jump || this.calm.matches) { this.pos = 0; this.far = 1; this.frame = null; } this.moved(); }
  seek(t, play) { const a = this.now; if (!a) return; this.t = clamp(t, 0, a.dur); this.wait = false; this.playing = !!play; a.pose(this.t); this.dirty = true; this.onClock?.(); }
  toggle() { const a = this.now; if (!a?.dur) return; if (this.t >= a.dur) return this.seek(0, true); this.wait = false; this.playing = !this.playing; this.onClock?.(); }

  // ---- the visitor's own zoom and turn, on top of the scene's camera
  zoomBy(f) { this.viewGoal.z = clamp(this.viewGoal.z * f, .25, this.farGoal ? 2.4 : 14); this.moved(); }
  turnBy(yaw, pitch) { const g = this.viewGoal; g.yaw += yaw; g.pitch = clamp(g.pitch + pitch, -.5, 1.2); this.view.yaw = g.yaw; this.view.pitch = g.pitch; this.moved(); }
  panBy(dx, dy) { const k = 2 * this.reach * TAN / this.canvas.clientHeight; for (const v of [this.view, this.viewGoal]) { v.x = clamp(v.x - dx * k, -60, 60); v.y = clamp(v.y + dy * k, -30, 40); } this.moved(); }
  resetView() { this.viewGoal = { ...VIEW }; this.moved(); }
  moved() { if (this.calm.matches) this.view = { ...this.viewGoal }; this.dirty = true; const g = this.viewGoal; this.onView?.(Math.abs(g.z - 1) > .02 || Math.abs(g.yaw) > .01 || Math.abs(g.pitch) > .01 || Math.hypot(g.x, g.y) > .05); }
  size() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.gl.setPixelRatio(Math.min(devicePixelRatio, 2)); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = true; }

  place(dt) {
    const p = this.plan, a = this.cam.aspect, y = p.yAt(this.pos), v = this.view, arrived = this.at ? 1 - span(Math.abs(this.goal - this.pos), 0, 16) : 0;
    // what the scene wants to show, blended with the view used while travelling. Side room is left for the text over the picture.
    const [cx, cy, ch, cw] = this.at ? this.now.cam(this.t) : [0, 3.4, 11, 10], q = ease(arrived), wide = clamp((a - 1) / .8), want = [this.pos + cx * q, y + lerp(3.4, cy, q), Math.max(lerp(11, ch, q) * (this.canvas.clientWidth < 621 ? 1.5 : 1.02), lerp(10, cw, q) * 1.06 / Math.max(.45, a - wide * .55))];
    if (!this.frame || this.calm.matches) this.frame = want; else { const k = 1 - Math.exp(-dt * 7); this.frame = this.frame.map((f, i) => { const d = want[i] - f; if (Math.abs(d) > .003) this.dirty = true; return f + d * k; }); }
    const [fx, fy, fh] = this.frame, z = ease(this.far), near = new T.Vector3(fx, fy, 0), t = p.top, look = near.lerp(new T.Vector3(34 + 14 * wide, t * .62 - 5 - (1 - wide) * 5, -6), z), r0 = lerp(fh / (2 * TAN), 58 + (1 - wide) * 44, z), all = z < .5 ? ease(span(v.z, 3, 13)) : 0;
    if (all) { look.lerp(new T.Vector3(p.width / 2, t / 2 + 6, 0), all); } look.x += v.x; look.y += v.y; const need = p.width / 2 / (TAN * a) * 1.06, r = this.reach = all ? lerp(r0 * v.z, need, all) : r0 * v.z;
    const yaw = lerp(-.24, -.72, z) * (1 - all) + v.yaw, pitch = clamp(lerp(.13, .14, z) + v.pitch, -.12, 1.5);
    this.cam.position.set(look.x + r * Math.cos(pitch) * Math.sin(yaw), Math.max(.3, look.y + r * Math.sin(pitch)), r * Math.cos(pitch) * Math.cos(yaw) + look.z); this.cam.near = Math.max(.3, r * .02); this.cam.updateProjectionMatrix(); this.cam.lookAt(look);
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, shift = wide * (1 - z) * (1 - all) * w * .07; const low = w < 621 ? (1 - z) * h * .08 : 0; if (shift > 1 || low) this.cam.setViewOffset(w, h, -shift, -low, w, h); else this.cam.clearViewOffset();
    // high up, the sky turns black
    const d = z > .3 || all ? 0 : ease(span(fy - y, 12.5, 21)) * q; if (d !== this.dark) { this.dark = d; const s = this.scene; s.background.lerpColors(this.theme.bg, this.theme.space, d); s.fog.color.copy(s.background); this.years.forEach(m => { m.color.copy(this.theme.year); m.transparent = true; m.opacity = 1 - d; }); this.sky.intensity = .55 - .25 * d; this.stars.material.opacity = d; this.stars.visible = d > .02; this.onDark?.(d > .5); }
    this.stars.position.set(look.x, look.y, 0); this.scene.fog.near = Math.max(60, r * 1.5) + all * 900; this.scene.fog.far = Math.max(220, r * 5) + all * 2500;
    const sp = z > .5 ? 60 : clamp(fh * .95 * Math.max(1, v.z), 6, 60), k = this.sun.shadow.camera, sx = z > .5 ? 40 : look.x, sy = look.y; if (Math.abs(k.right - sp) > sp * .12) { Object.assign(k, { left: -sp, right: sp, top: sp, bottom: -sp }); k.updateProjectionMatrix(); } this.sun.position.set(sx - 14, sy + 34, 25); this.sun.target.position.set(sx, sy, 0);
    // stages out of sight are not drawn
    p.stops.forEach(s => { const o = this.stage(s.m.id).root; o.visible = z > .3 || all > 0 || Math.abs(s.x - look.x) < 90 * Math.max(1, v.z); });
  }
  loop(now = 0) {
    requestAnimationFrame(this.loop); if (!this.plan || this.hold) return; const dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    const d = this.goal - this.pos; if (Math.abs(d) > .01) { this.pos += Math.sign(d) * Math.min(Math.abs(d), Math.max(.02, Math.abs(d) * (1 - Math.exp(-dt * 3.4)))); this.dirty = true; }
    const e = this.farGoal - this.far; if (e) { this.far = Math.abs(e) < .01 ? this.farGoal : this.far + Math.sign(e) * Math.min(Math.abs(e), dt * 1.1); this.dirty = true; }
    for (const n in this.view) { const g = this.viewGoal[n] - this.view[n]; if (g) { this.view[n] = Math.abs(g) < .0008 ? this.viewGoal[n] : this.view[n] + g * .14; this.dirty = true; } }
    if (this.wait && Math.abs(d) < 1 && this.far < .1) { this.wait = false; this.playing = true; this.onClock?.(); }
    if (this.playing) { const a = this.now; this.t = Math.min(a.dur, this.t + dt * this.speed); a.pose(this.t); this.dirty = true; if (this.t >= a.dur) this.playing = false; this.onClock?.(); if (!this.playing) this.onEnd?.(); }
    if (!this.dirty) return; this.dirty = false; this.place(dt); this.gl.render(this.scene, this.cam);
  }
  // for tests: one exact frame
  still(i, t) { this.hold = true; this.go(i, { jump: true, still: true }); this.t = Math.min(t, this.now.dur); this.now.pose(this.t); this.frame = null; this.onClock?.(); this.place(1); this.gl.render(this.scene, this.cam); }
  input(pick) {
    const c = this.canvas, down = new Map(); let moved = 0, gap = 0; const spread = () => { const [a, b] = [...down.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    c.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; if (!down.size) moved = 0; down.set(e.pointerId, { x: e.clientX, y: e.clientY }); c.setPointerCapture(e.pointerId); if (down.size === 2) { gap = spread(); moved = 99; } });
    c.addEventListener('pointermove', e => { const p = down.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (down.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved <= 6) return; if (e.shiftKey) this.panBy(dx, dy); else this.turnBy(-dx * .006, dy * .005); } p.x = e.clientX; p.y = e.clientY; if (down.size === 2) { const n = spread(); if (n > 10) { this.zoomBy(gap / n); gap = n; } } });
    const end = e => { if (!down.delete(e.pointerId) || moved > 6 || e.type !== 'pointerup') return; const b = c.getBoundingClientRect(), r = new T.Raycaster(); r.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam); let o = r.intersectObject(this.group, true).find(h => h.object.isMesh)?.object; while (o && o.userData.i == null) o = o.parent; if (o) pick(o.userData.i); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? .01 : .0016))); }, { passive: false });
    c.addEventListener('contextmenu', e => { e.preventDefault(); this.resetView(); });
  }
}
