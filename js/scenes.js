// 每個概念的 3D 場景。金球＝主體（要描述位置的東西），方塊等＝參照物。
// 場景函式只負責「擺零件」和註冊每一格的更新；循環的相位 p 介於 0～1。
import { COL, TAU, V, ez, seg, lineP, arcP } from './geo.js';

const S = 1.6, H = 0.8, R = 0.24;
const TL = [-H, S + 0.3, H]; // 參照物標籤的位置（方塊左前上角）
const idle = (k, b, amp = 0.06) => k.pulse(b, amp);

function deixis(k) {
  k.figure([-1.8, 0, 0.7], COL.blue); k.label('speaker', [-1.8, 1.5, 0.7]);
  k.figure([1.8, 0, 0.7], COL.green); k.label('listener', [1.8, 1.5, 0.7]);
  k.frame = { target: [0, 0.6, -0.7], dist: 11.6 };
}
const FAR = [0.4, 0, -3.3];
function timeBall(k, y) { const b = k.ball({ r: 0.2, shadow: false }); b.position.set(0, y, 0); k.tags(b, null); return b; }

export const SCENES = {
  // ───────── 靜態位置 ─────────
  in(k) { k.cube({ floor: false }); const b = k.ball(); k.tags(b, TL); k.on((p) => b.position.set(0, H + Math.sin(p * TAU) * 0.1, 0)); },
  on(k) {
    k.cube(); const b = k.ball(); k.ring([0, S + 0.012, 0], 0.34); k.tags(b, TL);
    k.on((p) => { const q = seg(p, 0, 0.2); const drop = (1 - q) * (1 - q) * 0.9; const bounce = p > 0.2 && p < 0.34 ? Math.sin(seg(p, 0.2, 0.34) * Math.PI) * 0.1 : 0; b.position.set(0, S + R + drop + bounce, 0); });
  },
  above(k) {
    k.cube(); const b = k.ball(); const d = k.dots([0, S, 0], [0, S + 0.7, 0], { n: 6 }); k.tags(b, TL); k.frame = { target: [0, 1.25, 0], dist: 9.8 };
    k.on((p) => { const y = S + 1.05 + Math.sin(p * TAU) * 0.08; b.position.set(0, y, 0); d.userData.set([0, S + 0.08, 0], [0, y - R - 0.08, 0]); });
  },
  under(k) {
    k.box(2, 0.16, 2, [0, 1.5, 0], { opacity: 0.42 });
    for (const x of [-0.9, 0.9]) for (const z of [-0.9, 0.9]) k.box(0.1, 1.42, 0.1, [x, 0.71, z], { opacity: 0.5, edges: false });
    const b = k.ball(); b.position.set(0, R, 0); idle(k, b); k.tags(b, [-1, 1.85, 1]);
  },
  beside(k) { k.cube(); const b = k.ball(); b.position.set(H + R + 0.04, R, 0); idle(k, b); k.tags(b, TL); },
  near(k) { k.cube(); const b = k.ball(); b.position.set(H + 1.15, R, 0); idle(k, b); k.dots([H + 0.08, 0.05, 0], [H + 1.15 - R - 0.08, 0.05, 0], { n: 5 }); k.tags(b, TL); k.frame = { target: [0.4, 0.8, 0], dist: 9.6 }; },
  far(k) {
    k.cube({ pos: [-2.4, H, 0] }); const b = k.ball(); b.position.set(3.4, R, 0); idle(k, b);
    k.dots([-2.4 + H + 0.12, 0.05, 0], [3.4 - R - 0.12, 0.05, 0], { n: 24 }); k.tags(b, [-2.4 - H, S + 0.3, H]); k.frame = { target: [0.5, 0.7, 0], dist: 12.8 };
  },
  front(k) { k.cube({ face: true }); k.arrow([-1.2, 0.04, 0.1], [-1.2, 0.04, 1.6]); k.label('facing', [-1.2, 0.3, 1.85]); const b = k.ball(); b.position.set(0, R, H + 0.95); idle(k, b); k.tags(b, TL); },
  behind(k) { k.cube({ face: true }); k.arrow([-1.2, 0.04, 0.1], [-1.2, 0.04, 1.6]); k.label('facing', [-1.2, 0.3, 1.85]); const b = k.ball(); b.position.set(0, R, -(H + 0.95)); idle(k, b); k.tags(b, TL); },
  between(k) {
    for (const x of [-1.85, 1.85]) { k.cube({ size: 1.2, pos: [x, 0.6, 0] }); k.label('lm', [x, 1.5, 0], 'tag lm'); }
    const b = k.ball(); b.position.set(0, R, 0); idle(k, b); k.dots([-1.2, 0.05, 0], [1.2, 0.05, 0], { n: 9 }); k.tags(b, null); k.frame = { target: [0, 0.7, 0], dist: 10.4 };
  },
  among(k) {
    for (const [x, z] of [[-1.5, 0.4], [1.45, 0.55], [-0.7, -1.6], [0.95, -1.35], [-1.0, 1.55], [1.1, 1.6], [2.4, -0.4], [-2.45, -0.6]]) k.cube({ size: 0.62, pos: [x, 0.31, z], floor: false });
    const b = k.ball(); b.position.set(0.05, R, 0.05); idle(k, b); k.tags(b, [-1.5, 0.95, 0.4]); k.frame = { target: [0, 0.5, 0], dist: 10.6 };
  },
  around(k) {
    k.cube(); k.ring([0, R, 0], 1.8, { color: COL.goldDim, opacity: 0.7 }); const b = k.ball(); k.tags(b, TL); k.frame = { target: [0, 0.8, 0], dist: 10.4 };
    k.on((p) => { const a = p * TAU; b.position.set(Math.cos(a) * 1.8, R, Math.sin(a) * 1.8); });
  },
  outside(k) {
    k.cube({ floor: false }); const g = k.ghost(); g.position.set(0, H, 0); const b = k.ball(); b.position.set(H + 0.6, R, 0.35); idle(k, b); k.tags(b, TL);
    k.on((p) => { g.material.opacity = 0.12 + 0.3 * Math.abs(Math.sin(p * TAU)); });
  },
  opposite(k) {
    k.strip({ len: 7.6, wid: 1.6, axis: 'x' }); k.cube({ size: 1.3, pos: [0, 0.65, -1.95], face: true });
    const b = k.ball(); b.position.set(0, R, 1.75); idle(k, b); k.dots([0, 0.3, -1.2], [0, 0.3, 1.42], { n: 10 }); k.tags(b, [-0.65, 1.6, -1.3]); k.frame = { target: [0, 0.7, 0], dist: 10.8 };
  },
  at(k) {
    k.ring([0, 0.02, 0], 0.42, { opacity: 0.9 }); k.ring([0, 0.02, 0], 0.82, { color: COL.goldDim, opacity: 0.8 });
    const ptr = k.pointer([0, 1.3, 0]); const b = k.ball(); b.position.set(0, R, 0); idle(k, b); k.tags(b, [0, 1.75, 0]); k.frame = { target: [0, 0.6, 0], dist: 8.6 };
    k.on((p) => { ptr.position.y = 1.3 + Math.sin(p * TAU * 2) * 0.07; });
  },
  beyond(k) {
    k.strip({ len: 8.2, wid: 1.8, axis: 'x', color: COL.river, opacity: 0.8 }); k.figure([0, 0, 2.8], COL.blue); k.label('observer', [0, 1.5, 2.8]);
    const b = k.ball(); b.position.set(0, R, -2.1); idle(k, b); k.dots([0, 0.95, 2.55], [0, 0.4, -1.85], { n: 16 }); k.tags(b, [-3, 0.35, 0]); k.frame = { target: [0, 0.6, 0.3], dist: 11.6 };
  },

  // ───────── 動態路徑 ─────────
  into(k) { k.cube({ floor: false }); const b = k.ball(); k.tags(b, TL); k.move(b, lineP(V(3.1, H, 0), V(0, H, 0)), { endArrow: false }); k.frame = { target: [0.7, 0.8, 0], dist: 10 }; },
  outof(k) { k.cube({ floor: false }); const b = k.ball(); k.tags(b, TL); k.move(b, lineP(V(0, H, 0), V(3.1, H, 0))); k.frame = { target: [0.7, 0.8, 0], dist: 10 }; },
  onto(k) { k.cube(); k.ring([0, S + 0.012, 0], 0.34, { color: COL.goldDim }); const b = k.ball(); k.tags(b, TL); k.move(b, arcP(V(2.7, R, 0), V(0, S + R, 0), 1.0), { endArrow: false }); k.frame = { target: [0.6, 1.0, 0], dist: 10 }; },
  off(k) { k.cube(); const b = k.ball(); k.tags(b, TL); k.move(b, arcP(V(0, S + R, 0), V(2.6, R, 0), 0.55)); k.frame = { target: [0.6, 1.0, 0], dist: 10 }; },
  to(k) { k.cube(); const b = k.ball(); k.tags(b, TL); k.move(b, lineP(V(3.9, R, 0), V(H + R + 0.03, R, 0)), { endArrow: false }); k.frame = { target: [1, 0.8, 0], dist: 10.4 }; },
  from(k) { k.cube(); const b = k.ball(); k.tags(b, TL); k.move(b, lineP(V(H + R + 0.03, R, 0), V(3.9, R, 0))); k.frame = { target: [1, 0.8, 0], dist: 10.4 }; },
  // 從…身旁而來（παρά＋所有格，「從…同」）：離開了，仍有一條線連著
  fromwith(k) {
    k.cube(); const b = k.ball(); k.tags(b, TL); const start = V(H + R + 0.04, R, 0);
    k.ring([start.x, 0.02, 0], 0.32, { color: COL.goldDim }); const tie = k.dots(start, start, { n: 16, color: COL.cream, r: 0.045 });
    k.move(b, lineP(start, V(3.9, R, 0))); k.frame = { target: [1, 0.8, 0], dist: 10.4 };
    k.on(() => tie.userData.set([H + 0.03, 0.95, 0], b.position.clone().add(V(-0.1, R + 0.06, 0))));
  },
  through(k) {
    k.cube({ floor: false }); k.ring([-H, H, 0], 0.4, { axis: 'x' }); k.ring([H, H, 0], 0.4, { axis: 'x' });
    const b = k.ball(); k.tags(b, TL); k.move(b, lineP(V(-3.2, H, 0), V(3.2, H, 0))); k.frame = { target: [0, 0.8, 0], dist: 10.8 };
  },
  across(k) { k.strip({ len: 7.6, wid: 2.2, axis: 'z', color: COL.river, opacity: 0.8 }); const b = k.ball(); k.tags(b, [1.1, 0.35, 3.2]); k.move(b, lineP(V(-2.9, R + 0.04, 0), V(2.9, R + 0.04, 0))); k.frame = { target: [0, 0.5, 0], dist: 10.6 }; },
  along(k) {
    k.strip({ len: 8.2, wid: 1.3, axis: 'x' }); k.dots([-3.9, 0.06, 0], [3.9, 0.06, 0], { n: 14, r: 0.03, opacity: 0.5 });
    const b = k.ball(); k.tags(b, [-3.6, 0.35, 0.9]); k.move(b, lineP(V(-3.4, R + 0.04, 0.32), V(3.4, R + 0.04, 0.32))); k.frame = { target: [0, 0.5, 0], dist: 11 };
  },
  over(k) { k.box(0.36, 1.5, 2.6, [0, 0.75, 0], { opacity: 0.4 }); const b = k.ball(); k.tags(b, [0, 1.8, 1.3]); k.move(b, arcP(V(-2.6, R, 0), V(2.6, R, 0), 2.6)); k.frame = { target: [0, 1.25, 0], dist: 10.8 }; },
  up(k) { ramp(k, 1); },
  down(k) { ramp(k, -1); },
  past(k) { k.cube(); const b = k.ball(); k.tags(b, TL); k.move(b, lineP(V(-3.6, R, 1.65), V(3.6, R, 1.65)), { ease: (t) => t, t0: 0.04, t1: 0.9 }); k.frame = { target: [0, 0.7, 0.4], dist: 11.2 }; },
  upto(k) {
    const w = k.box(0.28, 1.7, 2.4, [1.6, 0.85, 0], { opacity: 0.42 }); const b = k.ball(); k.tags(b, [1.6, 2.0, 1.2]);
    k.move(b, lineP(V(-3.3, R, 0), V(1.6 - 0.14 - R - 0.02, R, 0)), { endArrow: false }); k.frame = { target: [-0.5, 0.8, 0], dist: 10.6 };
    k.on((p) => { w.material.opacity = 0.42 + 0.4 * seg(p, 0.66, 0.74) * (0.6 + 0.4 * Math.sin(p * 60)); });
  },
  follow(k) {
    const c = k.cube({ size: 1.0, pos: [-1.2, 0.5, 0] }); const b = k.ball(); k.tags(b, null); k.label('lm', () => c.position.clone().add(V(0, 0.85, 0)), 'tag lm');
    k.dots([-3, 0.05, 0], [3.1, 0.05, 0], { n: 22, color: COL.goldDim }); const tip = k.cone(COL.goldDim, 0.12, 0.3); tip.rotation.z = -Math.PI / 2; tip.position.set(3.45, 0.05, 0);
    k.frame = { target: [0.2, 0.7, 0], dist: 10.8 };
    k.on((p) => { const e = ez(seg(p, 0.08, 0.78)); const cx = -1.2 + 3.6 * e; c.position.x = cx; b.position.set(cx - 1.55, R, 0); });
  },

  // ───────── 時間（時間軸由左到右） ─────────
  t_before(k) { const y = k.timeline(); k.flag(1.0, y); k.bar(y, COL.goldDim, 0.045).userData.set(-3.4, 1.0); const b = timeBall(k, y); b.position.x = -1.1; idle(k, b, 0.1); },
  t_after(k) { const y = k.timeline(); k.flag(-1.0, y); k.bar(y, COL.goldDim, 0.045).userData.set(-1.0, 3.4); const b = timeBall(k, y); b.position.x = 1.1; idle(k, b, 0.1); },
  t_during(k) {
    const y = k.timeline(); k.box(2.8, 0.5, 0.5, [0, y, 0], { opacity: 0.3 }); k.label('event', [0, y + 0.62, 0]);
    const b = timeBall(k, y); k.on((p) => { b.position.x = Math.sin(p * TAU) * 1.05; });
  },
  t_until(k) {
    const y = k.timeline(); k.flag(1.5, y); const bar = k.bar(y); const b = timeBall(k, y);
    k.on((p) => { const x = -3 + 4.5 * ez(seg(p, 0.08, 0.72)); b.position.x = x; bar.userData.set(-3, x); });
  },
  t_since(k) {
    const y = k.timeline(); k.flag(-1.8, y); const bar = k.bar(y); const b = timeBall(k, y); k.label('now', () => b.position.clone().add(V(0, -0.5, 0)));
    k.on((p) => { const x = -1.8 + 4.5 * ez(seg(p, 0.08, 0.72)); b.position.x = x; bar.userData.set(-1.8, x); });
  },
  t_within(k) {
    const y = k.timeline(); const w = k.box(3.4, 0.5, 0.5, [0, y, 0], { opacity: 0.28 }); k.label('limit', [1.7, y + 0.62, 0]); const bar = k.bar(y); const b = timeBall(k, y);
    k.on((p) => { const x = -1.7 + 2.3 * ez(seg(p, 0.08, 0.6)); b.position.x = x; bar.userData.set(-1.7, x); w.userData.edges.material.opacity = 0.9; });
  },

  // ───────── 關係 ─────────
  with(k) {
    const c = k.cube({ size: 0.8, pos: [-2.3, 0.4, -0.55], floor: false }); const b = k.ball(); const link = k.dots([0, 0, 0], [0, 0, 0], { n: 5, color: COL.gold });
    k.dots([-2.4, 0.05, 0], [2.6, 0.05, 0], { n: 20, color: COL.goldDim }); k.tags(b, null); k.label('lm', () => c.position.clone().add(V(0, 0.75, 0)), 'tag lm'); k.frame = { target: [0, 0.6, 0], dist: 10.2 };
    k.on((p) => { const x = -2.3 + 4.6 * ez(seg(p, 0.08, 0.76)); c.position.x = x; b.position.set(x, R, 0.55); link.userData.set([x, 0.3, -0.12], [x, 0.3, 0.3]); });
  },
  without(k) {
    const c = k.box(0.8, 0.8, 0.8, [-2.3, 0.4, -0.55], { opacity: 0.04 }); const b = k.ball(); k.dots([-2.4, 0.05, 0], [2.6, 0.05, 0], { n: 20, color: COL.goldDim });
    k.tags(b, null); k.label('lm', () => c.position.clone().add(V(0, 0.75, 0)), 'tag lm absent'); k.frame = { target: [0, 0.6, 0], dist: 10.2 }; c.userData.edges.material.color.set(COL.cream);
    k.on((p) => { const x = -2.3 + 4.6 * ez(seg(p, 0.08, 0.76)); c.position.x = x; b.position.set(x, R, 0.55); c.userData.edges.material.opacity = 0.15 + 0.35 * Math.abs(Math.sin(p * TAU * 2)); });
  },
  by(k) {
    const src = k.ball({ r: 0.2, color: COL.silver, emissive: 0.1 }); src.position.set(-3.3, H, 0);
    k.cube({ floor: false }); k.ring([-H, H, 0], 0.4, { axis: 'x' }); k.ring([H, H, 0], 0.4, { axis: 'x' }); k.label('means', [0, S + 0.32, 0], 'tag lm');
    const tgt = k.box(0.7, 0.7, 0.7, [3.4, 0.35, 0], { solid: true, color: COL.silver }); tgt.material.emissive.set(COL.gold); tgt.material.emissiveIntensity = 0;
    const b = k.ball({ r: 0.18 }); k.tags(b, null); k.move(b, lineP(V(-3.0, H, 0), V(3.0, H * 0.75, 0)), { t1: 0.64, endArrow: false }); k.frame = { target: [0, 0.8, 0], dist: 11.4 };
    k.on((p) => { const g = seg(p, 0.62, 0.72); tgt.material.emissiveIntensity = g * (0.75 + 0.2 * Math.sin(p * 50)); tgt.scale.setScalar(1 + 0.12 * g); });
  },
  for(k) {
    k.cube({ size: 1.0, pos: [1.5, 0.5, 0] }); const b = k.ball(); k.tags(b, [1.5, 1.35, 0]);
    k.dots([-3.9, 0.32, 0], [0.9, 0.32, 0], { n: 16, r: 0.028, color: COL.red, opacity: 0.45 });
    const dart = k.cone(COL.red, 0.11, 0.42); dart.rotation.z = -Math.PI / 2; k.frame = { target: [-0.6, 0.7, 0], dist: 10.8 };
    const path = arcP(V(0.5, R, 2.3), V(0.15, R, 0), 0.25);
    k.on((p) => {
      b.position.copy(path(ez(seg(p, 0.04, 0.3)))); const q = seg(p, 0.3, 0.64); dart.visible = p > 0.3 && q < 1; dart.position.set(-3.9 + (0.15 - R - 0.2 + 3.9) * q, 0.32, 0);
      const hit = p > 0.64 ? Math.max(0, 1 - (p - 0.64) / 0.14) : 0; b.material.emissive.setHex(hit > 0.05 ? COL.red : COL.gold); b.material.emissiveIntensity = 0.35 + hit * 0.9; b.scale.setScalar(1 - hit * 0.12);
    });
  },
  instead(k) {
    k.ring([0, 0.02, 0], 0.85, { opacity: 0.9 }); k.disc([0, 0.015, 0], 0.85, COL.gold, 0.14);
    const c = k.cube({ size: 1.1, pos: [0, 0.55, 0], floor: false }); const b = k.ball(); k.tags(b, null); k.label('lm', () => c.position.clone().add(V(0, 0.85, 0)), 'tag lm');
    const path = arcP(V(2.8, R, 0), V(0, R, 0), 0.9); k.frame = { target: [0, 0.7, 0], dist: 10.2 };
    k.on((p) => { const q = ez(seg(p, 0.06, 0.38)); c.position.x = -2.6 * q; c.material.opacity = 0.24 - 0.14 * q; b.position.copy(path(ez(seg(p, 0.3, 0.68)))); });
  },
  according(k) {
    const f = (x) => Math.sin(x * 1.5) * 0.55; const P = (z) => (t) => { const x = -2.8 + 5.6 * t; return V(x, z < 0 ? 0.07 : R, z + f(x)); };
    k.pathDots(P(-1.0), { n: 46, r: 0.05 }); k.label('pattern', [-2.8, 0.45, -1.0 + f(-2.8)], 'tag lm'); const b = k.ball(); k.tags(b, null); k.move(b, P(1.0), { n: 46 }); k.frame = { target: [0, 0.4, 0], dist: 10.6 };
  },
  against(k) {
    const c = k.cube({ size: 1.3, pos: [1.0, 0.65, 0] }); k.arrow([1.7, 1.62, 0], [0.2, 1.62, 0]); const b = k.ball(); k.tags(b, [1.65, 1.95, 0]);
    const stop = 1.0 - 0.65 - R - 0.01; const path = lineP(V(-3.4, R, 0), V(stop, R, 0)); const ring = k.ring([0.35, R + 0.05, 0], 0.3, { axis: 'x', color: COL.red }); k.frame = { target: [-0.6, 0.8, 0], dist: 10.6 };
    k.dots([-3.4, 0.05, 0], [stop, 0.05, 0], { n: 18, color: COL.goldDim });
    k.on((p) => { const q = seg(p, 0.06, 0.46); const e = q * q; const sh = p > 0.46 ? Math.sin(p * 150) * 0.03 * (1 - seg(p, 0.46, 0.95) * 0.6) : 0; b.position.copy(path(e)); b.position.x += sh; c.position.x = 1.0 + sh; ring.visible = p > 0.46; ring.scale.setScalar(1 + ((p * 5) % 1) * 0.9); ring.material.opacity = 1 - ((p * 5) % 1); ring.material.transparent = true; });
  },
  about(k) {
    k.cube({ floor: false }); const b = k.ball(); const beam = k.dots([0, 0, 0], [0, 0, 0], { n: 9, color: COL.gold, r: 0.03 }); k.tags(b, TL); k.frame = { target: [0, 1.0, 0], dist: 10.6 };
    k.on((p) => { const a = 0.7 + Math.sin(p * TAU) * 1.15; b.position.set(Math.cos(a) * 2.3, 1.55, Math.sin(a) * 2.3); const d = b.position.clone().lerp(V(0, H, 0), 0.14); beam.userData.set(d, b.position.clone().lerp(V(0, H, 0), 0.72)); });
  },

  source(k) {
    k.cube({ floor: false }); k.label('source', [0, S + 0.32, 0], 'tag lm'); const c = V(0, H, 0);
    const b = k.ball(); k.tags(b, null); k.move(b, lineP(c, V(3.1, 0.5, 0.4)), { t0: 0.06, t1: 0.6 });
    const outs = [[V(-2.2, 0.45, 2.3), 0.18], [V(-2.5, 0.45, -1.9), 0.32]].map(([to, d]) => { const o = k.ball({ r: 0.15, emissive: 0.25 }); k.dots(c, to, { n: 10, color: COL.goldDim, r: 0.03 }); return [o, lineP(c, to), d]; });
    k.frame = { target: [0.3, 0.8, 0], dist: 10.8 };
    k.on((p) => { for (const [o, path, d] of outs) o.position.copy(path(ez(seg(p, d, d + 0.5)))); });
  },
  unto(k) {
    const c = k.cube({ size: 1.3, pos: [1.5, 0.65, 0], floor: false }); k.label('goal', [1.5, 1.62, 0], 'tag lm'); k.ring([0.84, 0.65, 0], 0.3, { axis: 'x', color: COL.goldDim });
    const cream = c.material.color.clone(), gold = c.material.color.clone().setHex(COL.gold);
    const b = k.ball(); k.tags(b, null); k.move(b, lineP(V(-3.4, 0.65, 0), V(1.5, 0.65, 0)), { t1: 0.62, endArrow: false }); k.frame = { target: [-0.5, 0.8, 0], dist: 10.6 };
    k.on((p) => { const g = seg(p, 0.56, 0.72); b.scale.setScalar(1 - 0.7 * g); c.material.color.copy(cream).lerp(gold, g); c.material.opacity = 0.24 + 0.42 * g; });
  },
  because(k) {
    const c = k.cube({ pos: [-1.7, H, 0] }); k.label('cause', [-1.7, S + 0.36, 0], 'tag lm'); const b = k.ball(); k.tags(b, null);
    const wave = k.ring([-1.7, 0.03, 0], 1, { color: COL.cream, opacity: 0.9 }); const A = V(-0.8, 0.55, 0), B = V(1.45, 0.4, 0);
    const link = k.dots(A, A, { n: 10, color: COL.gold, r: 0.04 }); const tip = k.cone(COL.gold, 0.11, 0.26); tip.rotation.z = -Math.PI / 2 - 0.07; k.frame = { target: [0, 0.9, 0], dist: 10.4 };
    k.on((p) => {
      const a = seg(p, 0.04, 0.3); c.scale.setScalar(1 + 0.07 * Math.sin(a * Math.PI * 3) * (1 - a)); wave.scale.setScalar(0.9 + a * 1.5); wave.material.opacity = (1 - a) * 0.9;
      const q = ez(seg(p, 0.24, 0.52)); const head = A.clone().lerp(B, q); link.userData.set(A, head); tip.position.copy(head); tip.visible = q > 0.02;
      const e = seg(p, 0.52, 0.92); b.position.set(1.9, R + Math.abs(Math.sin(e * Math.PI * 2)) * 0.9 * (1 - e * 0.6), 0); b.material.emissiveIntensity = 0.35 + (e > 0 ? 0.7 * (1 - e) : 0);
    });
  },
  basis(k) {
    k.box(3.4, 0.36, 2.4, [0, 0.18, 0], { opacity: 0.5, floor: true }); k.label('base', [-1.7, 0.66, 1.2], 'tag lm'); k.ring([0, 0.372, 0], 0.34);
    const b = k.ball(); k.tags(b, null); const fr = k.box(1.3, 1.6, 1.3, [0, 1.16, 0], { opacity: 0.1 }); k.frame = { target: [0, 0.9, 0], dist: 9.8 };
    k.on((p) => { const q = seg(p, 0, 0.22); b.position.set(0, 0.36 + R + (1 - q) * (1 - q) * 1.3, 0); const g = ez(seg(p, 0.3, 0.7)); fr.visible = g > 0.01; fr.scale.y = Math.max(0.001, g); fr.position.y = 0.36 + 0.8 * g; });
  },
  morethan(k) {
    k.cube({ pos: [-1.0, H, 0] }); k.label('standard', [-1.0, S + 0.34, 0], 'tag lm'); k.dots([-0.2, S, 0], [2.7, S, 0], { n: 14 });
    const b = k.ball(); k.tags(b, null); k.move(b, lineP(V(1.5, R, 0), V(1.5, S + 1.15, 0)), { t1: 0.66 }); k.frame = { target: [0.3, 1.35, 0], dist: 10.4 };
    k.on(() => { b.material.emissiveIntensity = b.position.y > S + R ? 0.9 : 0.3; });
  },
  each(k) {
    const xs = [-2.4, -0.8, 0.8, 2.4]; const cs = xs.map((x) => k.cube({ size: 0.9, pos: [x, 0.45, -0.75], floor: false }));
    const pts = [V(-3.7, R, 0.35), ...xs.map((x) => V(x, R, 0.35))]; const path = (t) => { const f = Math.min(3.9999, t * 4); const i = Math.floor(f); return arcP(pts[i], pts[i + 1], 0.75)(f - i); };
    const b = k.ball(); k.tags(b, null); for (const x of xs) k.label('lm', [x, 1.15, -0.75], 'tag lm');
    k.move(b, path, { n: 48, ease: (t) => t, t0: 0.05, t1: 0.85, endArrow: false }); k.frame = { target: [0, 0.6, 0], dist: 11 };
    k.on((p) => { const t = seg(p, 0.05, 0.85) * 4; cs.forEach((c, i) => { c.material.opacity = t >= i + 0.97 ? 0.62 : 0.2; }); });
  },
  except(k) {
    const xs = [-2.6, -1.3, 0, 1.3, 2.6]; const cs = xs.map((x, i) => k.cube({ size: 0.8, pos: [x, 0.4, -0.6], floor: false, opacity: i === 2 ? 0.06 : 0.2 }));
    cs[2].userData.edges.material.color.setHex(COL.red); k.ring([0, 0.02, -0.6], 0.78, { color: COL.red, opacity: 0.9 }); k.label('excluded', [0, 1.1, -0.6], 'tag lm absent');
    const stops = [V(-3.8, R, 0.4), V(xs[0], R, 0.4), V(xs[1], R, 0.4), V(xs[3], R, 0.4), V(xs[4], R, 0.4)], hts = [0.7, 0.7, 1.3, 0.7];
    const path = (t) => { const f = Math.min(3.9999, t * 4); const i = Math.floor(f); return arcP(stops[i], stops[i + 1], hts[i])(f - i); };
    const b = k.ball(); k.tags(b, null); k.move(b, path, { n: 48, ease: (t) => t, t0: 0.05, t1: 0.85, endArrow: false }); k.frame = { target: [0, 0.6, 0], dist: 11.2 };
    const order = [0, 1, 3, 4]; k.on((p) => { const t = seg(p, 0.05, 0.85) * 4; order.forEach((ci, i) => { cs[ci].material.opacity = t >= i + 0.97 ? 0.62 : 0.2; }); });
  },

  // ───────── 指示與來去 ─────────
  this(k) { deixis(k); const b = k.ball(); b.position.set(-1.05, R, 1.4); idle(k, b, 0.1); k.dots([-1.6, 0.6, 0.85], [-1.15, 0.38, 1.3], { n: 4 }); k.tags(b, null); },
  that_mid(k) { deixis(k); const b = k.ball(); b.position.set(1.05, R, 1.4); idle(k, b, 0.1); k.dots([-1.55, 0.6, 0.8], [0.85, 0.36, 1.36], { n: 12 }); k.tags(b, null); },
  that_far(k) { deixis(k); const b = k.ball(); b.position.set(FAR[0], R, FAR[2]); idle(k, b, 0.1); k.dots([-1.6, 0.65, 0.5], [FAR[0] - 0.1, 0.4, FAR[2] + 0.2], { n: 18 }); k.tags(b, null); },
  here(k) { deixis(k); k.disc([-1.8, 0.02, 0.7], 0.9, COL.gold, 0.4); k.ring([-1.8, 0.03, 0.7], 0.9); const ptr = k.pointer([-1.8, 1.95, 0.7], COL.gold); k.on((p) => { ptr.position.y = 1.95 + Math.sin(p * TAU * 2) * 0.07; }); },
  there(k) { deixis(k); k.disc([FAR[0], 0.02, FAR[2]], 0.9, COL.gold, 0.4); k.ring([FAR[0], 0.03, FAR[2]], 0.9); const ptr = k.pointer([FAR[0], 0.9, FAR[2]], COL.gold); k.dots([-1.6, 0.65, 0.5], [FAR[0] - 0.1, 0.3, FAR[2] + 0.5], { n: 18 }); k.on((p) => { ptr.position.y = 0.9 + Math.sin(p * TAU * 2) * 0.07; }); },
  come(k) { deixis(k); const b = k.ball(); k.tags(b, null); k.move(b, lineP(V(FAR[0], R, FAR[2] - 0.1), V(-1.45, R, 0.0)), { endArrow: false }); },
  go(k) { deixis(k); const b = k.ball(); k.tags(b, null); k.move(b, lineP(V(-1.45, R, 0.0), V(FAR[0], R, FAR[2] - 0.1))); },
};

function ramp(k, dir) {
  const a = Math.atan2(1.9, 3.4); k.wedge(3.4, 1.9, 1.4);
  const nx = -Math.sin(a) * (R + 0.02), ny = Math.cos(a) * (R + 0.02); const lo = V(-1.55 + nx, 0.08 + ny, 0), hi = V(1.5 + nx, 1.79 + ny, 0);
  const b = k.ball({ shadow: false }); k.tags(b, [1.75, 2.15, 0.7]); k.move(b, dir > 0 ? lineP(lo, hi) : lineP(hi, lo), { endArrow: false });
  if (dir > 0) k.arrow([-2.6, 0.2, 0], [-2.6, 2.6, 0], { r: 0.04, head: 0.15 }); else k.arrow([2.7, 2.6, 0], [2.7, 0.2, 0], { r: 0.04, head: 0.15 });
  k.frame = { target: [0, 1.05, 0], dist: 10.2 };
}

// ── 方位全圖：一個方塊，周圍同時擺出各種位置（球）和路徑（箭頭） ──
export function OVERVIEW(k, ids) {
  const want = new Set(ids); const Y = 2, h = 0.8, r = 0.17;
  k.cube({ size: 1.6, pos: [0, Y, 0], face: true, floor: false });
  k.ring([0, Y, 0], 1.38, { color: COL.goldDim, opacity: 0.55, tube: 0.014 });
  const A = [];
  const ballAt = (id, p, lp) => A.push({ id, kind: 'ball', p: V(...p), label: V(...lp) });
  const arr = (id, a, b, lp, arc = 0) => A.push({ id, kind: 'arrow', a: V(...a), b: V(...b), arc, label: V(...lp) });
  ballAt('in', [0, Y, 0], [0, Y - 0.45, 0]);
  ballAt('on', [0, Y + h + r, 0], [0.7, Y + h + 0.3, 0]);
  ballAt('above', [0, Y + h + 1.05, 0], [0.7, Y + h + 1.2, 0]);
  ballAt('under', [0, Y - h - 0.55, 0], [0.7, Y - h - 0.7, 0]);
  ballAt('beside', [h + r + 0.02, Y, 0], [h + 0.35, Y - 0.5, 0.2]);
  ballAt('near', [h + 1.2, Y, 0], [h + 1.55, Y + 0.45, 0]);
  ballAt('front', [0, Y, h + 0.9], [0, Y - 0.48, h + 1.1]);
  ballAt('behind', [0, Y, -(h + 0.9)], [0, Y + 0.48, -(h + 1.1)]);
  ballAt('around', [-0.976, Y, 0.976], [-1.45, Y + 0.42, 1.45]);
  arr('into', [-3.5, Y + 0.3, 0.34], [-0.3, Y + 0.3, 0.34], [-3.6, Y + 0.66, 0.34]);
  arr('outof', [-0.3, Y - 0.3, -0.34], [-3.5, Y - 0.3, -0.34], [-3.6, Y - 0.66, -0.34]);
  arr('to', [3.1, Y - 0.55, 3.1], [0.94, Y - 0.55, 0.94], [3.2, Y - 0.2, 3.2]);
  arr('from', [-0.94, Y - 0.55, -0.94], [-3.1, Y - 0.55, -3.1], [-3.2, Y - 0.2, -3.2]);
  arr('through', [3.0, Y + 0.45, -3.0], [-3.0, Y + 0.45, 3.0], [3.1, Y + 0.82, -3.1]);
  arr('onto', [2.9, Y - 0.9, 1.1], [0.42, Y + h + 0.12, 0.42], [3.0, Y - 1.25, 1.1], 1.0);
  arr('off', [-0.42, Y + h + 0.12, -0.42], [-2.9, Y - 0.9, -1.1], [-3.0, Y - 1.25, -1.1], 0.6);
  arr('up', [-2.9, Y - 1.4, 2.2], [-2.9, Y + 1.5, 2.2], [-2.9, Y + 1.88, 2.2]);
  arr('down', [2.9, Y + 1.5, -2.2], [2.9, Y - 1.4, -2.2], [2.9, Y + 1.88, -2.2]);
  arr('past', [-3.3, Y - 1.25, 3.7], [3.3, Y - 1.25, 3.7], [3.5, Y - 0.9, 3.7]);
  for (const a of A) {
    if (!want.has(a.id)) continue;
    if (a.kind === 'ball') { const b = k.ball({ r, shadow: false }); b.position.copy(a.p); a.hit = a.p; }
    else if (a.arc) { const path = arcP(a.a, a.b, a.arc); k.pathDots(path, { n: 22, r: 0.035, color: COL.gold }); const c = k.cone(COL.gold, 0.11, 0.26); const e = path(1), d = e.clone().sub(path(0.96)).normalize(); c.position.copy(e); c.quaternion.setFromUnitVectors(V(0, 1, 0), d); a.hit = path(0.5); }
    else { k.arrow(a.a, a.b, { color: COL.gold, r: 0.028, head: 0.11 }); a.hit = a.a.clone().lerp(a.b, 0.5); }
    k.anchors.push(a);
  }
  k.frame = { target: [0, Y, 0], dist: 12.2, wide: 1.22 };
}
export const OVERVIEW_IDS = ['in', 'on', 'above', 'under', 'beside', 'near', 'front', 'behind', 'around', 'into', 'outof', 'to', 'from', 'through', 'onto', 'off', 'up', 'down', 'past'];
