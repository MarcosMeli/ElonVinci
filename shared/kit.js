// Materials for the scenes, and every shape helper with them, so a scene needs only this file.
import * as T from 'three';
import { toon, RED } from './shapes.js';
export * from './shapes.js';

const metal = (color, roughness, metalness = 1) => new T.MeshStandardMaterial({ color, roughness, metalness });
const flat = (color, o = {}) => new T.MeshBasicMaterial({ color, ...o });

export const mats = {
  // the line and the ground equipment, in the same flat style as the main page
  line: toon(0x191919), red: toon(RED), ink: toon(0x5c5c5c), mid: toon(0x8c8c8c), pale: toon(0xf2f2f2), sea: toon(0x6d7780),
  // the vehicles and engines, in real steel
  steel: metal(0xc9ccd0, .34), dull: metal(0x9a9da1, .5), dark: metal(0x4a4c50, .45), bright: metal(0xe6e8ea, .18), copper: metal(0xb5794f, .36), rust: metal(0xa5613a, .7, .6),
  tile: new T.MeshStandardMaterial({ color: 0x1b1c1f, roughness: .8 }), cable: new T.MeshStandardMaterial({ color: 0x151515, roughness: .65 }), hole: flat(0x050505),
  flame: flat(0xff3b1f, { transparent: true, opacity: .8, depthWrite: false }), core: flat(0xfff1dc, { transparent: true, opacity: .95, depthWrite: false }), green: flat(0x5be08a, { transparent: true, opacity: .85, depthWrite: false }),
  plasma: flat(0xff5a3c, { transparent: true, opacity: .34, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide }), glow: flat(0xffd9b0),
  soil: toon(0xb3aca1), slab: toon(0xd9d9d6), ghost: new T.MeshToonMaterial({ color: 0x9a9a9a, transparent: true, opacity: .4, depthWrite: false }),
  earth: toon(0x7d8790), land: toon(0xe9e9e9), banana: toon(0xf3cf2e), sat: metal(0xd9dcdf, .3), panel: metal(0x2c3440, .35, .6),
};
export function shade(light) {
  mats.line.color.set(light ? 0x191919 : 0xd6d6d6); mats.ink.color.set(light ? 0x5c5c5c : 0x8f8f8f); mats.mid.color.set(light ? 0x8c8c8c : 0xb4b4b4); mats.sea.color.set(light ? 0x8d99a3 : 0x5d6973);
}
