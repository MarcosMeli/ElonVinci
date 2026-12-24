// The 3D view of a page where every entry is an animated scene (Starship is one): a stage on the line for each entry,
// a camera that follows the scene, and the clock of the scene that is playing.
import * as T from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { LineWorld, VIEW, TAN, colors } from './world.js';
import { mats, shade, words, clamp, ease, span, lerp, RED } from './kit.js';

const INTRO = 80; // how far before the first entry the scene of the first screen stands
const LIGHT = colors({ bg: 0xffffff, space: 0x15171b, year: 0xe6e6e6 }), DARK = colors({ bg: 0x333333, space: 0x07080a, year: 0x4d4d4d });

// Successes lift the line, losses drop it, and the quiet kinds (engines and pads, on the Starship page) hardly move it. Stages are as wide as their scene needs.
export function layout(list, sizes, quiet = []) {
  let level = 4, x = 0, prev = null; const stops = list.map((m, i) => {
    if (m.kind === 'win' || m.kind === 'mixed' || m.kind === 'plan') level += m.lift; if (quiet.includes(m.kind)) level += .35;
    const y = m.kind === 'loss' ? Math.max(1.4, level - m.drop) : level, { l, r } = sizes(m.id);
    if (prev) x += prev.r + 6 + Math.abs(y - prev.y) * .8 + l; return prev = { m, i, x, y, l, r, level };
  });
  const yAt = u => { if (u <= stops[0].x + stops[0].r) return stops[0].y; for (let i = 1; i < stops.length; i++) { const a = stops[i - 1], b = stops[i]; if (u <= b.x + b.r) return lerp(a.y, b.y, ease(span(u, a.x + a.r, b.x - b.l))); } return stops.at(-1).y; };
  return { stops, yAt, width: stops.at(-1).x, top: Math.max(...stops.map(s => s.y)) };
}

export class SceneWorld extends LineWorld {
  // scenes: a function for every entry id, which builds that entry's scene
  // intro: the id of a scene for the first screen, which then shows it instead of the whole line
  constructor(canvas, onPick, scenes, intro) {
    super(canvas, onPick, DARK); this.intro = intro && { m: { id: intro }, x: -INTRO }; const { gl, scene: s, sun } = this; this.make = scenes; this.scenes = new Map();
    const env = new T.PMREMGenerator(gl); s.environment = env.fromScene(new RoomEnvironment(), .04).texture; s.environmentIntensity = .6;
    sun.intensity = 1.9; sun.shadow.normalBias = .03; Object.assign(sun.shadow.camera, { near: 1, far: 90 });
    const star = new Float32Array(900); for (let i = 0; i < 300; i++) { const a = i * 2.39996, r = 14 + (i * 37 % 100) * .62; star.set([Math.cos(a) * r * 1.5, Math.sin(a) * r, -60 - i % 7 * 6], i * 3); }
    this.stars = new T.Points(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(star, 3)), new T.PointsMaterial({ color: 0xffffff, size: 2, sizeAttenuation: false, transparent: true, fog: false, depthWrite: false })); this.stars.frustumCulled = false; s.add(this.stars);
    this.far = this.farGoal = 1; this.t = 0; this.speed = 1; this.playing = false; this.frame = null; this.dark = -1; this.pitchLimits = [-.5, 1.2];
  }
  stage(id) { if (!this.scenes.has(id)) { const s = this.make[id](); s.pose(s.rest); this.scenes.set(id, s); } return this.scenes.get(id); }
  set(plan) {
    this.plan = plan; if (this.group) { this.group.children.slice().forEach(o => this.group.remove(o)); this.scene.remove(this.group); }
    const g = this.group = new T.Group(), { stops, yAt } = plan; this.years = [];
    const strip = (...a) => this.strip(...a), dashes = (a, b) => this.dashes(a, b, yAt, mats.line);
    this.redFlat ||= new T.MeshBasicMaterial({ color: RED, side: T.DoubleSide });
    stops.forEach((s, i) => { const n = stops[i + 1], bad = s.m.kind === 'loss', a = s.x - s.l - (i ? 0 : this.intro ? INTRO + 60 : 12), b = s.x + s.r + (n ? 0 : 12); if (s.m.kind === 'plan') dashes(a, b); else strip(a, b, yAt, bad ? mats.red : mats.line); if (n) (n.m.kind === 'plan' ? dashes : strip)(s.x + s.r, n.x - n.l, yAt, bad || n.m.kind === 'loss' ? mats.red : mats.line);
      const o = this.stage(s.m.id).root; o.position.set(s.x, s.y, 0); o.userData.i = i; g.add(o); });
    if (this.intro) { const o = this.stage(this.intro.m.id).root; this.intro.y = stops[0].y; o.position.set(this.intro.x, stops[0].y, 0); g.add(o); }
    // each run of losses leaves a red area between where the line was and where it fell
    stops.forEach((s, i) => { if (s.m.kind !== 'loss' || stops[i - 1]?.m.kind === 'loss') return; let j = i; while (stops[j + 1]?.m.kind === 'loss') j++; const a = stops[i - 1], b = stops[j + 1]; if (!a || !b) return; const x0 = a.x + a.r, x1 = b.x - b.l, top = u => lerp(a.y, b.y, (u - x0) / (x1 - x0));
      // a scene that reaches far back leaves a gap in it
      const cuts = [x0, ...stops.slice(i, j + 1).filter(k => this.stage(k.m.id).deep).flatMap(k => [k.x - k.l, k.x + k.r]), x1];
      for (let c = 0; c < cuts.length; c += 2) { const u0 = cuts[c], u1 = cuts[c + 1], pts = [[u0, top(u0)], [u1, top(u1)]]; for (let k = 160; k >= 0; k--) { const u = u0 + (u1 - u0) * k / 160; pts.push([u, yAt(u) - .1]); } const o = new T.Mesh(new T.ShapeGeometry(new T.Shape(pts.map(p => new T.Vector2(...p)))), this.redFlat); o.position.z = -1.9; g.add(o); } });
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
  overview(jump) { if (this.intro) return this.opening(jump); if (this.at) this.now.pose(this.now.rest); this.at = null; this.playing = this.wait = false; this.goal = 0; this.farGoal = 1; this.viewGoal = { ...VIEW }; if (this.pos > 120) this.pos = 120; if (jump || this.calm.matches) { this.pos = 0; this.far = 1; this.frame = null; } this.moved(); }
  opening(jump) { const s = this.intro, a = this.stage(s.m.id), calm = this.calm.matches; if (this.at && this.at !== s) this.now.pose(this.now.rest); this.at = s; this.t = a.rest; a.pose(this.t); this.wait = false; this.playing = !calm; this.goal = s.x; this.far = this.farGoal = 0; this.viewGoal = { ...VIEW }; if (this.pos > 90) this.pos = 20; if (jump || calm) { this.pos = s.x; this.frame = null; this.view = { ...VIEW }; } this.moved(); this.onClock?.(); }
  seek(t, play) { const a = this.now; if (!a) return; this.t = clamp(t, 0, a.dur); this.wait = false; this.playing = !!play; a.pose(this.t); this.dirty = true; this.onClock?.(); }
  toggle() { const a = this.now; if (!a?.dur) return; if (this.t >= a.dur) return this.seek(0, true); this.wait = false; this.playing = !this.playing; this.onClock?.(); }

  // ---- the visitor's own zoom and move
  zoomLimits() { return [.25, this.farGoal ? 2.4 : 14]; }
  panAxes() { return [[1, 0, 0], [0, 1, 0]]; }
  panLimits() { return [[-60, 60], [-30, 40], [0, 0]]; }

  place(dt) {
    const p = this.plan, a = this.cam.aspect, y = p.yAt(this.pos), v = this.view, arrived = this.at ? 1 - span(Math.abs(this.goal - this.pos), 0, 16) : 0;
    // what the scene wants to show, blended with the view used while travelling. Side room is left for the text over the picture.
    const [cx, cy, ch, cw] = this.at ? this.now.cam(this.t, a) : [0, 3.4, 11, 10], q = ease(arrived), wide = clamp((a - 1) / .8), want = [this.pos + cx * q, y + lerp(3.4, cy, q), Math.max(lerp(11, ch, q) * (this.canvas.clientWidth < 621 ? 1.5 : 1.02), lerp(10, cw, q) * 1.06 / Math.max(.45, a - wide * .55))];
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
    [...p.stops, ...this.intro ? [this.intro] : []].forEach(s => { const o = this.stage(s.m.id).root; o.visible = z > .3 || all > 0 || Math.abs(s.x - look.x) < 90 * Math.max(1, v.z); });
  }
  update(dt) {
    const d = this.goal - this.pos; if (Math.abs(d) > .01) { this.pos += Math.sign(d) * Math.min(Math.abs(d), Math.max(.02, Math.abs(d) * (1 - Math.exp(-dt * 3.4)))); this.dirty = true; }
    const e = this.farGoal - this.far; if (e) { this.far = Math.abs(e) < .01 ? this.farGoal : this.far + Math.sign(e) * Math.min(Math.abs(e), dt * 1.1); this.dirty = true; }
    if (this.wait && Math.abs(d) < 1 && this.far < .1) { this.wait = false; this.playing = true; this.onClock?.(); }
    if (this.playing) { const a = this.now; this.t = Math.min(a.dur, this.t + dt * this.speed); if (a.loop && this.t >= a.dur) this.t = 0; a.pose(this.t); this.dirty = true; if (this.t >= a.dur) this.playing = false; this.onClock?.(); if (!this.playing) this.onEnd?.(); }
  }
  // for tests: one exact frame
  still(i, t) { this.frozen = true; this.go(i, { jump: true, still: true }); this.t = Math.min(t, this.now.dur); this.now.pose(this.t); this.frame = null; this.onClock?.(); this.place(1); this.gl.render(this.scene, this.cam); }
}
