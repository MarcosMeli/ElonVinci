// Explosions, vapour, dust and splashes. Each one is a pure function of its age, so a scene can be replayed or dragged back and forth.
import * as T from 'three';
import { mats, random, clamp, span, out, mesh } from './kit.js';

const puff = new T.IcosahedronGeometry(1, 2), scrap = new T.BoxGeometry(1, .16, .7), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), E = new T.Euler(), C = new T.Color();
const FIRE = [[0, 0xffffff], [.1, 0xfff0c8], [.22, 0xff8a3c], [.42, 0xe4002b], [.68, 0x5a4a48], [1, 0x3a3a3a]].map(([a, c]) => [a, new T.Color(c)]);
const fire = q => { for (let i = 1; i < FIRE.length; i++) if (q < FIRE[i][0]) return C.lerpColors(FIRE[i - 1][1], FIRE[i][1], (q - FIRE[i - 1][0]) / (FIRE[i][0] - FIRE[i - 1][0])); return C.copy(FIRE.at(-1)[1]); };

const cloud = (n, mat) => { const o = new T.InstancedMesh(puff, mat, n); o.frustumCulled = false; o.visible = false; for (let i = 0; i < n; i++) o.setColorAt(i, C.set(0xffffff)); return o; };
const soft = new T.MeshToonMaterial({ color: 0xffffff });
const lit = new T.MeshBasicMaterial({ color: 0xffffff });

// kind: 'fire' ball, white 'vapour', 'dust' along the ground, 'splash'
export function burst(kind, { n = 60, size = 1, life = 2.4, seed = 1, x = 0, y = 0, z = 0, up = 1, drift = [0, 0] } = {}) {
  const r = random(seed), o = cloud(n, kind === 'fire' ? lit : soft), bits = Array.from({ length: n }, () => { const a = r() * Math.PI * 2, b = Math.acos(2 * r() - 1); return { d: [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)], v: .25 + r() * .75, s: .5 + r() * .7, l: .55 + r() * .45, w: r() }; });
  o.position.set(x, y, z);
  o.userData.age = t => {
    o.visible = t > 0 && t < life; if (!o.visible) return;
    bits.forEach((b, i) => {
      const q = clamp(t / (life * b.l)), e = 1 - Math.exp(-3.4 * t * (kind === 'fire' ? 1.5 : 1)); let [dx, dy, dz] = b.d, s;
      if (kind === 'fire') { P.set(dx * b.v * e, dy * b.v * e * .85 + t * t * .1 * up, dz * b.v * e * .8).multiplyScalar(size); s = size * .34 * b.s * out(span(t, 0, .22)) * (1 - q ** 3); o.setColorAt(i, fire(clamp(q * .9 + b.v * .16))); }
      else if (kind === 'vapour') { P.set(dx * b.v * e * 1.25, Math.abs(dy) * b.v * e * .8 + t * .12, dz * b.v * e * .8).multiplyScalar(size); s = size * .3 * b.s * out(span(t, 0, .4)) * (1 - q ** 2); }
      else if (kind === 'dust') { P.set(dx * (.35 + b.v) * e * 1.7, .12 + Math.abs(dy) * .28 * e * b.v + t * .05, dz * (.35 + b.v) * e * .8).multiplyScalar(size); s = size * .26 * b.s * out(span(t, 0, .3)) * (1 - q ** 2); o.setColorAt(i, C.setScalar(.62 + b.w * .3)); }
      else { const h = (1.6 + 2.6 * b.v) * t - 3.6 * t * t; P.set(dx * (.2 + b.v * .9) * t * 1.5, Math.max(-.5, h), dz * (.2 + b.v * .6) * t).multiplyScalar(size); s = h < -.1 ? 0 : size * .11 * b.s * (1 - q * .6); }
      P.x += drift[0] * t; P.y += drift[1] * t; M.compose(P, Q.identity(), S.setScalar(Math.max(1e-4, s))); o.setMatrixAt(i, M);
    });
    o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true;
  };
  o.userData.age(-1); return o;
}

// pieces of steel. `floor` is where they come to rest, null in space, and `sink` lets the sea take them
export function debris({ n = 26, size = 1, seed = 5, x = 0, y = 0, z = 0, floor = 0, sink, push = [0, 0], g = 4.5, scale = .2, tile = .35, mat = mats.steel } = {}) {
  const r = random(seed), a = new T.InstancedMesh(scrap, mat, n), b = new T.InstancedMesh(scrap, mats.tile, n), o = new T.Group(); o.add(a, b); [a, b].forEach(k => { k.frustumCulled = false; k.castShadow = true; });
  const bits = Array.from({ length: n }, () => ({ v: [(r() - .5) * 4.4, r() * 3.6 - .4, (r() - .5) * 2.2], s: .35 + r() * .9, w: [r() * 9, r() * 9, r() * 9], dark: r() < tile, at: [(r() - .5) * .4, (r() - .5) * 1.6, (r() - .5) * .3] }));
  o.position.set(x, y, z);
  o.userData.age = t => {
    o.visible = t > 0; if (!o.visible) return;
    bits.forEach((k, i) => {
      const f = floor == null ? -1e9 : floor - y + .04, vy = k.v[1] * size + push[1], y0 = k.at[1] * size, land = floor == null ? 1e9 : (vy + Math.sqrt(vy * vy + 2 * g * Math.max(0, y0 - f))) / g, u = Math.min(t, land), over = Math.max(0, t - land), drag = floor == null ? 1 : 1;
      P.set(k.at[0] + (k.v[0] * size + push[0]) * u * drag, y0 + vy * u - (floor == null ? 0 : g / 2 * u * u), k.at[2] + k.v[2] * size * u * .6); if (over) P.y = f - (sink ? over * .5 : 0);
      Q.setFromEuler(E.set(over ? 0 : k.w[0] + k.w[0] * u, k.w[1] + k.w[1] * u * .6, over ? 0 : k.w[2] * u * .7)); const s = scale * k.s * (sink && over > .5 ? Math.max(0, 1 - (over - .5)) : 1);
      M.compose(P, Q, S.set(s, s, s)); (k.dark ? b : a).setMatrixAt(i, M); M.makeScale(0, 0, 0); (k.dark ? a : b).setMatrixAt(i, M);
    });
    a.instanceMatrix.needsUpdate = b.instanceMatrix.needsUpdate = true;
  };
  o.userData.age(-1); return o;
}

// fireball, flash and scrap together
export function boom({ x = 0, y = 0, z = 0, size = 1, floor = 0, sink, push = [0, 0], n = 90, bits = 30, life = 2.8, seed = 2, scale, tile } = {}) {
  const f = burst('fire', { n, size: size * 1.5, life, seed, up: floor == null ? 0 : 1, drift: push.map(v => v * .35) }), d = debris({ n: bits, size, seed: seed + 9, floor: floor == null ? null : floor - y, sink, push, scale, tile }), w = mesh(puff, new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })), g = new T.Group();
  g.add(f, d, w); g.position.set(x, y, z);
  g.userData.age = t => { f.userData.age(t); d.userData.age(t); w.visible = t > 0 && t < .3; if (w.visible) { w.scale.setScalar(size * (.5 + t * 4.5)); w.material.opacity = .85 * (1 - t / .3) ** 2; } };
  g.userData.age(-1); return g;
}
export function splash({ x = 0, size = 1, seed = 3 } = {}) {
  const s = burst('splash', { n: 70, size, life: 1.5, seed }), v = burst('vapour', { n: 26, size: size * .8, life: 2, seed: seed + 1 }), rings = [0, 1].map(() => { const o = mesh(new T.RingGeometry(.9, 1, 48), new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false })); o.rotation.x = -Math.PI / 2; o.position.y = .1; return o; }), g = new T.Group();
  g.add(s, v, ...rings); g.position.x = x; g.userData.age = t => { s.userData.age(t); v.userData.age(t); rings.forEach((o, i) => { const q = (t - i * .3) / 1.8; o.visible = q > 0 && q < 1; o.scale.set(size * (.4 + q * 2), size * Math.min(1.5, .4 + q * 2), 1); o.material.opacity = 1 - q; }); };
  g.userData.age(-1); return g;
}

// A steady flow: water jets, exhaust, steam. path(u, r) gives the place of a drop at u of its life, r is its own random numbers.
const DROP = { water: () => C.set(0xdcebf4), steam: () => C.set(0xffffff), dust: (u, r) => C.setScalar(.6 + r[3] * .3), fire: (u, r) => fire(clamp(u * .5 + r[3] * .12)) };
export function stream(kind, { n = 120, life = 1, last = 2, size = .2, seed = 1, path }) {
  const r = random(seed), o = cloud(n, kind === 'fire' ? lit : soft), own = Array.from({ length: n }, () => [r(), r(), r(), r()]);
  o.userData.age = t => {
    o.visible = t > 0 && t < last + life; if (!o.visible) return;
    own.forEach((k, i) => {
      const lag = i / n * life, born = Math.min(Math.floor((t - lag) / life), Math.floor((last - lag) / life)) * life + lag, u = (t - born) / life; let s = 0;
      if (born >= 0 && u >= 0 && u < 1) { P.set(...path(u, k)); s = size * (.6 + k[3] * .7) * (kind === 'water' ? 1 : (.35 + 1.1 * u) * (1 - u ** 4)); o.setColorAt(i, DROP[kind](u, k)); }
      M.compose(P, Q.identity(), S.setScalar(Math.max(1e-4, s))); o.setMatrixAt(i, M);
    });
    o.instanceMatrix.needsUpdate = true; o.instanceColor.needsUpdate = true;
  };
  o.userData.age(-1); return o;
}
