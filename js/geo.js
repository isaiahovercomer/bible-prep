// 共用的幾何小工具與配色
import * as THREE from '../vendor/three.module.min.js';
// 四套配色：gold＝主體（球）與路徑、cream＝參照物、edge＝參照物的邊線；其餘是配角與舞台
export const PALETTES = {
  navy: { gold: 0xf5c451, goldDim: 0x8f7436, cream: 0xf6ecd0, edge: 0xf5c451, solidEdge: 0xffffff, blue: 0x62a8ff, green: 0x66d6a0, red: 0xff6a5c, silver: 0xcfd8ea, river: 0x3b8fe0, road: 0x3a4a78,
    ground: 0x13224a, grid: 0x2a3f7a, groundA: 0.72, gridA: 0.42, shadow: 0x000814, shadowA: 0.35, hemi: 0x1b2a55, fill: 0x9bbcff, eye: 0x24345f, glassK: 1, face: false },
  board: { gold: 0xf6d55c, goldDim: 0x8c7d3e, cream: 0xf3f0e4, edge: 0xf3f0e4, solidEdge: 0xffffff, blue: 0x8cc7ff, green: 0x8ee6b0, red: 0xff8a7a, silver: 0xd8dfd6, river: 0x4aa3c7, road: 0x2f5545,
    ground: 0x183628, grid: 0x4b7a64, groundA: 0.7, gridA: 0.5, shadow: 0x04100a, shadowA: 0.35, hemi: 0x1c3a2c, fill: 0xbfe8d0, eye: 0x183326, glassK: 0.9, face: false },
  paper: { gold: 0xd9482b, goldDim: 0xe9b7a6, cream: 0x2f5fa8, edge: 0x1d3f7a, solidEdge: 0x1d3f7a, blue: 0x3b7dd8, green: 0x2e9e6b, red: 0x8e24aa, silver: 0x7c8aa5, river: 0x8cc4f0, road: 0xcfc6ad,
    ground: 0xfdf9ec, grid: 0x9bb3d9, groundA: 0.6, gridA: 0.65, shadow: 0x3d3423, shadowA: 0.24, hemi: 0xd9cfb6, fill: 0xfff3d6, eye: 0x1d2b45, glassK: 1.25, face: false },
  pop: { gold: 0xffb703, goldDim: 0xf7dba6, cream: 0x54c4f0, edge: 0x1f9fd6, solidEdge: 0xffffff, blue: 0x5b8def, green: 0x3ccf91, red: 0xff4d6d, silver: 0x9aa8c7, river: 0x8fdcff, road: 0xe6d5f7,
    ground: 0xffffff, grid: 0xa9daf0, groundA: 0.75, gridA: 0.7, shadow: 0x3b5b7a, shadowA: 0.22, hemi: 0xcdeefb, fill: 0xffe3ef, eye: 0x33264a, glassK: 1.35, face: true },
};
export const COL = { ...PALETTES.navy };
export function setPalette(name) { Object.assign(COL, PALETTES[name] || PALETTES.navy); }
export const TAU = Math.PI * 2;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const toV = (p) => (p.isVector3 ? p : V(p[0], p[1], p[2]));
export const ez = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const seg = (p, a, b) => clamp((p - a) / (b - a));
export const lineP = (a, b) => (t) => a.clone().lerp(b, t);
export const arcP = (a, b, h) => (t) => { const v = a.clone().lerp(b, t); v.y += Math.sin(Math.PI * t) * h; return v; };
