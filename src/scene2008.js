// The lowest point of the line: three launches fail, the money runs out, and the fourth flight works.
import * as T from 'three';
import { falconOne, mats } from './models.js';

const cl = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a))), io = q => q * q * (3 - 2 * q);
export const LENGTH = 25;
// start, title, line. Everything said here is in the researched entries for 2006 and 2008.
const BEATS = [[0, 'First flight', 'A fuel leak and fire end it in under a minute.'], [4.6, 'Second flight', 'It shuts down early.'], [8.8, 'Third flight', 'The two stages collide.'], [13, 'Almost out of money', 'Tesla is losing heavily too. Musk says a fourth failure would have ended SpaceX.'], [17, '28 September 2008', 'The fourth flight reaches orbit.'], [21.4, '23 December 2008', 'NASA signs a cargo contract. Tesla gets new money a day later.']];
const FLIGHTS = [{ at: .7, up: 1.7, h: 3.6 }, { at: 5.1, up: 1.9, h: 5 }, { at: 9.3, up: 2, h: 6.2 }];

export class Scene2008 {
  constructor(parent) {
    this.root = new T.Group(); this.root.visible = false; parent.add(this.root); this.t = 0; this.on = false; this.beat = -1; this.dark = 0;
    this.rocket = falconOne(); this.rocket.scale.setScalar(.78); this.root.add(this.rocket); this.flame = this.rocket.getObjectByName('flame');
    const chip = new T.TetrahedronGeometry(.17), puff = new T.SphereGeometry(1, 12, 8), bits = (n, f) => Array.from({ length: n }, (_, i) => { const o = f(i); this.root.add(o); return o; });
    this.chips = bits(14, i => new T.Mesh(chip, i % 3 ? mats.pale : mats.mid)); this.puffs = bits(9, () => new T.Mesh(puff, new T.MeshBasicMaterial({ color: 0x8a8a8a, transparent: true }))); this.trail = bits(12, () => new T.Mesh(puff, new T.MeshBasicMaterial({ color: 0xd8d8d8, transparent: true })));
    this.flash = new T.PointLight(0xffffff, 0, 16, 1.6); this.root.add(this.flash);
  }
  start(x, y) { this.root.position.set(x - 3.7, y, .5); this.root.visible = true; this.on = true; this.t = 0; this.beat = -1; }
  stop() { if (!this.on) return; this.on = false; this.root.visible = false; this.flash.intensity = 0; this.dark = 0; this.beat = -1; this.onBeat?.(null); }
  tick(dt) {
    if (!this.on) return; const t = this.t += dt; if (t >= LENGTH) { this.stop(); return this.onDone?.(); }
    const b = BEATS.findLastIndex(q => t >= q[0]); if (b !== this.beat) { this.beat = b; this.onBeat?.(BEATS[b]); }
    // darkness closes in with every loss, beats like a heart at the bottom, and lifts with the fourth flight
    const beatAt = (t - 13) % 1.15, pulse = t > 13 && t < 17 ? Math.max(0, 1 - Math.abs(beatAt - .12) / .12) + .6 * Math.max(0, 1 - Math.abs(beatAt - .42) / .12) : 0;
    this.dark = t < 18 ? .45 + .55 * cl(t, 0, 13) - pulse * .14 : 1 - io(cl(t, 18, 21.4));
    this.chips.concat(this.puffs, this.trail).forEach(o => { o.visible = false; }); this.flash.intensity = 0; this.rocket.visible = false;
    const f = FLIGHTS.findLastIndex(q => t >= q.at - .7), r = this.rocket; r.position.set(0, 0, 0); r.rotation.set(0, 0, 0);
    if (t < 13) { const q = FLIGHTS[f], p = t - q.at; if (p < q.up) { r.visible = true; this.fly(cl(p, 0, q.up) ** 1.8 * q.h, p); if (f === 1) { r.rotation.z = -1.1 * cl(p, 1, 1.9); r.position.x = .9 * cl(p, 1, 1.9); this.flame.visible = p < 1.2; } } else this.burst(p - q.up, f === 1 ? .9 : 0, q.h + 1.4, f); }
    else if (t > 17) { const p = t - 17.5, up = cl(p, 0, 4) ** 2.2; r.visible = p < 4; this.fly(up * 24, p); if (p > 0) this.smoke(p, up * 24); }
  }
  fly(h, p) { this.rocket.position.y = h; this.flame.visible = p > -.3; this.flame.scale.set(1, .8 + .2 * Math.sin(p * 50), 1); this.rocket.position.x += p < .3 ? Math.sin(p * 70) * .025 : 0; this.flash.position.set(0, h, 1.5); this.flash.intensity = p > -.3 ? 12 : 0; if (p > 0 && p < 2) this.smoke(p, h); }
  smoke(p, h) { this.trail.forEach((o, i) => { const age = p - i * .16; if (age < 0) return; const y = Math.min(h, (i * .16) ** 1.8 * 1.1) - .2, a = cl(age, 0, 1.6); o.visible = a < 1; o.position.set(Math.sin(i * 2.4) * (.15 + a * .7), y, Math.cos(i * 1.7) * .3); o.scale.setScalar(.12 + a * .5); o.material.opacity = .7 * (1 - a); }); }
  burst(p, x, y, seed) {
    this.flash.position.set(x, y, 2); this.flash.intensity = 90 * Math.max(0, 1 - p / .4);
    this.chips.forEach((o, i) => { const a = i * 2.39 + seed, v = 1.6 + (i * 5 % 7) * .32, py = y + (Math.sin(a) * v + 1.2) * p - 2.6 * p * p; o.visible = p < 2.2; o.position.set(x + Math.cos(a) * v * p * .8, Math.max(.1, py), Math.sin(a * 1.7) * p * .7); o.rotation.set(p * 5 + i, p * 4, i); });
    this.puffs.forEach((o, i) => { const a = i * 2.1 + seed, q = cl(p, 0, 1.9); o.visible = q < 1; o.position.set(x + Math.cos(a) * (.25 + q * .9), y + Math.sin(a) * (.25 + q * .7) + q * .5, Math.sin(a * 3) * .4); o.scale.setScalar(.2 + .65 * (1 - (1 - q) ** 3)); o.material.opacity = .9 * (1 - q); });
  }
}
