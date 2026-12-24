// Falcon 9 next to the rocket that is meant to replace it, at the same scale. Starship is see-through, like everything that is only planned.
import * as T from 'three';
import { grp, at, words } from '../shared/kit.js';
import { stage } from '../shared/stage.js';
import { ship, booster as big } from '../Starship/vehicles.js';
import { booster, upper, lz } from './vehicles.js';

export function handover() {
  const s = stage(7, 7), b = booster('5', { soot: .8 }), u = upper('5', 'fairing'), k = 1.56, m = new T.MeshToonMaterial({ color: 0x9a9a9a, transparent: true, opacity: .34, depthWrite: false }), g = grp(big(3), at(ship(3), 0, 4.6)); g.traverse(o => { if (o.isMesh) { o.material = m; o.castShadow = o.receiveShadow = false; } if (o.name === 'flame') o.visible = false; });
  g.scale.setScalar(k); g.position.set(2.4, .1, 0); b.position.set(-2.2, .28, 0); b.rotation.y = -.6; u.position.set(-2.2, .28 + b.userData.H, 0); u.rotation.y = -.6; b.userData.legs(1); s.add(g, b, u, at(lz(1.5), -2.2, 0), at(words('Falcon 9', { h: .5, color: '#8a8a8a' }), -2.2, 8.2), at(words('Starship', { h: .5 }), 2.4, 13.6)); s.dur = 0; s.pose = () => {}; s.cam = () => [0, 7, 16, 10]; return s;
}
