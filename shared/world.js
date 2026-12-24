// What the 3D view of every page has in common: the line, the light, and how a visitor zooms, turns and moves.
// A page's own world extends this and says where its camera stands (place) and what moves (update).
import * as T from 'three';
import { clamp } from './shapes.js';

export const FOV = 30, TAN = Math.tan(FOV * Math.PI / 360); // half the height seen from a distance of 1
export const VIEW = { z: 1, yaw: 0, pitch: 0, x: 0, y: 0, d: 0 }; // zoom, turn, and how far the visitor moved the view
export const colors = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, new T.Color(v)]));
const THICK = .34, DEEP = 3.4; // the line

export class LineWorld {
  constructor(canvas, onPick, theme) {
    const gl = this.gl = new T.WebGLRenderer({ canvas, antialias: true }); gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap;
    this.canvas = canvas; this.calm = matchMedia('(prefers-reduced-motion: reduce)'); this.theme = theme;
    const s = this.scene = new T.Scene(); s.background = new T.Color(); s.fog = new T.Fog(0xffffff); this.cam = new T.PerspectiveCamera(FOV, 1, .5, 2500);
    this.sky = new T.HemisphereLight(0xffffff, 0xdddddd, .55); s.add(this.sky); const sun = this.sun = new T.DirectionalLight(0xffffff, 2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; s.add(sun, sun.target);
    this.pos = this.goal = 0; this.view = { ...VIEW }; this.viewGoal = { ...VIEW }; this.reach = 1; this.dirty = true; this.last = 0;
    this.input(onPick); this.loop = this.loop.bind(this); requestAnimationFrame(this.loop);
  }
  size() { const w = this.canvas.clientWidth, h = this.canvas.clientHeight; if (!w || !h) return; this.gl.setPixelRatio(Math.min(devicePixelRatio, 2)); this.gl.setSize(w, h, false); this.cam.aspect = w / h; this.cam.updateProjectionMatrix(); this.dirty = true; }

  // ---- the line. A piece runs from x0 to x1, as high as f(x), `fine` steps to a unit
  strip(x0, x1, f, mat, fine = 3) {
    const n = Math.max(2, Math.ceil((x1 - x0) * fine)), up = [], dn = []; for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; up.push(new T.Vector2(x, f(x))); dn.unshift(new T.Vector2(...this.under(x, f, x0, x1, THICK))); }
    const o = new T.Mesh(new T.ExtrudeGeometry(new T.Shape([...up, ...dn]), { depth: DEEP, bevelEnabled: false }), mat); o.position.z = -DEEP / 2; o.castShadow = o.receiveShadow = true; this.group.add(o);
  }
  // the lower edge of the line
  under(x, f, x0, x1, thick) { return [x, f(x) - thick * (1 + Math.min(1.4, Math.abs(f(x + .05) - f(x - .05)) * 6))]; }
  // what is only planned is dashed
  dashes(x0, x1, f, mat, { every = 1.6, long = 1, fine } = {}) { for (let x = x0; x < x1; x += every) this.strip(x, Math.min(x + long, x1), f, mat, fine); }

  // ---- the visitor's own zoom, turn and move, on top of wherever the camera is
  zoomBy(f) { const [min, max] = this.zoomLimits(); this.viewGoal.z = clamp(this.viewGoal.z * f, min, max); this.moved(); }
  turnBy(yaw, pitch) { const g = this.viewGoal, v = this.view, [min, max] = this.pitchLimits; g.yaw += yaw; g.pitch = clamp(g.pitch + pitch, min, max); v.yaw = g.yaw; v.pitch = g.pitch; this.moved(); }
  // slide the world with the pointer, at the depth of what the camera looks at
  panBy(dx, dy) { const k = 2 * this.reach * TAN / this.canvas.clientHeight, g = this.viewGoal, [right, up] = this.panAxes(), limits = this.panLimits(); ['x', 'y', 'd'].forEach((n, i) => { this.view[n] = g[n] = clamp(g[n] - dx * k * right[i] + dy * k * up[i], ...limits[i]); }); this.moved(); }
  resetView() { const v = this.view; v.yaw = Math.atan2(Math.sin(v.yaw), Math.cos(v.yaw)); this.viewGoal = { ...VIEW }; this.moved(); }
  moved() { if (this.calm.matches) this.view = { ...this.viewGoal }; this.dirty = true; const g = this.viewGoal; this.onView?.(Math.abs(g.z - 1) > .02 || Math.abs(g.yaw) > .01 || Math.abs(g.pitch) > .01 || Math.hypot(g.x, g.y, g.d) > .05); }

  // ---- every frame, drawn only when something changed
  loop(now = 0) {
    requestAnimationFrame(this.loop); if (!this.plan || this.frozen) return; const dt = Math.min(.05, (now - this.last) / 1000); this.last = now;
    this.update(dt, now);
    const v = this.view, g = this.viewGoal; for (const n in v) { const q = g[n] - v[n]; if (q) { v[n] = Math.abs(q) < .0008 ? g[n] : v[n] + q * .14; this.dirty = true; } }
    if (!this.dirty) return; this.dirty = false; this.place(dt, now); this.gl.render(this.scene, this.cam); this.onFrame?.();
  }
  // drag to turn, Shift and drag to move, scroll or pinch to zoom, right click to reset, and a click picks an object
  input(pick) {
    const c = this.canvas, down = new Map(); let moved = 0, gap = 0; const spread = () => { const [a, b] = [...down.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
    c.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; if (!down.size) moved = 0; down.set(e.pointerId, { x: e.clientX, y: e.clientY }); c.setPointerCapture(e.pointerId); if (down.size === 2) { gap = spread(); moved = 99; } });
    c.addEventListener('pointermove', e => { c.style.cursor = e.shiftKey ? 'move' : ''; const p = down.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; if (down.size === 1) { moved += Math.abs(dx) + Math.abs(dy); if (moved <= 6) return; if (e.shiftKey) this.panBy(dx, dy); else this.turnBy(-dx * .006, dy * .005); } p.x = e.clientX; p.y = e.clientY; if (down.size === 2) { const n = spread(); if (n > 10) { this.zoomBy(gap / n); gap = n; } } });
    const end = e => { if (!down.delete(e.pointerId) || moved > 6 || e.type !== 'pointerup') return; const b = c.getBoundingClientRect(), r = new T.Raycaster(); r.setFromCamera(new T.Vector2((e.clientX - b.left) / b.width * 2 - 1, 1 - (e.clientY - b.top) / b.height * 2), this.cam); let o = r.intersectObject(this.group, true).find(h => h.object.isMesh)?.object; while (o && o.userData.i == null) o = o.parent; if (o) pick(o.userData.i); };
    c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoomBy(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -120, 120) * (e.ctrlKey ? .01 : .0016))); }, { passive: false });
    c.addEventListener('contextmenu', e => { e.preventDefault(); this.resetView(); });
  }
}
