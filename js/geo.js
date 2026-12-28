// 共用的幾何小工具與配色
import * as THREE from '../vendor/three.custom.min.js';
export { PALETTES, COL, setPalette } from './palette.js';
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const toV = (p) => (p.isVector3 ? p : V(p[0], p[1], p[2]));
export const ez = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const lineP = (a, b) => (t) => a.clone().lerp(b, t);
export const arcP = (a, b, h) => (t) => { const v = a.clone().lerp(b, t); v.y += Math.sin(Math.PI * t) * h; return v; };
