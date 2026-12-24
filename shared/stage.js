// What every scene starts from: a stage with timed effects, a way to place vehicles, and cables.
import * as T from 'three';
import { cyl, mats } from './kit.js';

// puts a vehicle at x, y (its base when upright), turned about its middle. `roll` spins it on its own axis.
export function put(o, x, y, a = 0, roll = -.6) { const h = (o.userData.H || 3) / 2; o.position.set(x + Math.sin(a) * h, y + h - Math.cos(a) * h, o.position.z); o.rotation.set(0, roll, a, 'ZYX'); }
export function stage(l, r) { const root = new T.Group(), fx = []; return { l, r, root, fx, add: (...o) => { root.add(...o); return o[0]; }, at(t0, o) { root.add(o); fx.push([t0, o]); return o; }, ages(t) { fx.forEach(([t0, o]) => o.userData.age(t - t0)); }, rest: 0 }; }
export const cord = (s, r = .014) => { const o = s.add(cyl(1, 1, mats.line, 0, 0, 0, 1, 5)), a = new T.Vector3(), b = new T.Vector3(), up = new T.Vector3(0, 1, 0); return (p, q) => { a.set(...p); b.set(...q); o.scale.set(r, a.distanceTo(b), r); o.position.copy(a).add(b).multiplyScalar(.5); o.quaternion.setFromUnitVectors(up, b.sub(a).normalize()); }; };
