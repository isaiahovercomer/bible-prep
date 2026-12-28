// 3D 舞台：three.js 場景、鏡頭操作（滑鼠／觸控／鍵盤）、循環動畫、標籤、縮圖、點選。
import * as THREE from '../vendor/three.custom.min.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { SCENES, OVERVIEW } from './scenes.js';

import { COL, TAU, clamp, V, toV, ez, seg } from './geo.js';
export { COL, V, ez, seg };

const DEFAULT_DIR = V(0.52, 0.42, 0.75).normalize();

// ── 場景工具箱：每個概念的場景都用這些零件組起來 ──
export class Kit {
  constructor(stage, quiet = false) {
    this.stage = stage; this.quiet = quiet; this.g = new THREE.Group();
    this.ups = []; this.labels = []; this.balls = []; this.floors = [];
    this.frame = { target: [0, 0.9, 0], dist: 9.4 }; this.anchors = [];
  }
  add(o) { this.g.add(o); return o; }
  mat(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.05, ...o }); }
  glass(color, opacity) { return new THREE.MeshStandardMaterial({ color, transparent: true, opacity: Math.min(0.92, opacity * (COL.glassK || 1)), roughness: 0.25, metalness: 0, depthWrite: false, side: THREE.DoubleSide }); }
  box(w, h, d, pos, { color = COL.cream, opacity = 0.24, edges = true, floor = false, solid = false } = {}) {
    const geo = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, solid ? this.mat(color) : this.glass(color, opacity));
    m.position.copy(toV(pos)); m.renderOrder = 2;
    if (edges) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: solid ? COL.solidEdge : COL.edge, transparent: true, opacity: solid ? 0.25 : 0.9 })); m.add(e); m.userData.edges = e; }
    if (floor) this.floors.push({ m, w, d, top: h / 2 });
    return this.add(m);
  }
  wedge(len, height, depth, opacity = 0.3) { // 斜坡（三角柱）
    const sh = new THREE.Shape(); sh.moveTo(-len / 2, 0); sh.lineTo(len / 2, 0); sh.lineTo(len / 2, height); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: false }); geo.translate(0, 0, -depth / 2);
    const m = new THREE.Mesh(geo, this.glass(COL.cream, opacity)); m.renderOrder = 2;
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: COL.edge, transparent: true, opacity: 0.9 }))); return this.add(m);
  }
  cube({ size = 1.6, pos, face = false, floor = true, opacity = 0.24 } = {}) {
    const c = this.box(size, size, size, pos || [0, size / 2, 0], { floor, opacity });
    if (face) { // 兩隻眼睛＋地上的箭頭，表示「正面」朝 +Z
      const eye = new THREE.SphereGeometry(size * 0.07, 16, 12); const em = this.mat(COL.eye);
      for (const sx of [-1, 1]) { const e = new THREE.Mesh(eye, em); e.position.set(sx * size * 0.2, size * 0.15, size / 2 + 0.01); c.add(e); }
      const mouth = new THREE.Mesh(new THREE.TorusGeometry(size * 0.13, size * 0.022, 8, 20, Math.PI), em); mouth.rotation.z = Math.PI; mouth.position.set(0, -size * 0.1, size / 2 + 0.01); c.add(mouth);
    }
    return c;
  }
  ball({ r = 0.24, color = COL.gold, shadow = true, emissive = 0.35 } = {}) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 24), this.mat(color, { roughness: 0.32, metalness: 0.15, emissive: color, emissiveIntensity: emissive }));
    m.userData.r = r; m.renderOrder = 1;
    if (shadow) {
      const s = new THREE.Mesh(new THREE.CircleGeometry(r * 1.15, 24), new THREE.MeshBasicMaterial({ color: COL.shadow, transparent: true, opacity: COL.shadowA, depthWrite: false }));
      s.rotation.x = -Math.PI / 2; s.renderOrder = 3; this.add(s); m.userData.shadow = s; this.balls.push(m);
    }
    if (COL.face && r >= 0.2) { // 可愛科普：主體有一張小臉（朝向預設鏡頭）
      const f = new THREE.Group(); const em = new THREE.MeshBasicMaterial({ color: COL.eye });
      for (const sx of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.SphereGeometry(r * 0.11, 10, 8), em); e.position.set(sx * r * 0.36, r * 0.2, r * 0.9); f.add(e);
        const ch = new THREE.Mesh(new THREE.CircleGeometry(r * 0.14, 14), new THREE.MeshBasicMaterial({ color: 0xff8fa3, transparent: true, opacity: 0.75, depthWrite: false })); ch.position.set(sx * r * 0.64, -r * 0.06, r * 0.79).multiplyScalar(1.02); ch.lookAt(ch.position.clone().multiplyScalar(2)); f.add(ch);
      }
      const mo = new THREE.Mesh(new THREE.TorusGeometry(r * 0.15, r * 0.035, 6, 14, Math.PI), em); mo.rotation.z = Math.PI; mo.position.set(0, -r * 0.1, r * 0.97); f.add(mo);
      f.rotation.y = Math.atan2(DEFAULT_DIR.x, DEFAULT_DIR.z); m.add(f);
    }
    return this.add(m);
  }
  ghost(r = 0.24, color = COL.gold) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), new THREE.MeshBasicMaterial({ color, wireframe: true, transparent: true, opacity: 0.5 })); return this.add(m); }
  strip({ len = 7, wid = 1.6, axis = 'x', color = COL.road, opacity = 0.85, y = 0.02 } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(axis === 'x' ? len : wid, 0.04, axis === 'x' ? wid : len), new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.6 }));
    m.position.y = y; return this.add(m);
  }
  ring(pos, r = 0.4, { color = COL.gold, tube = 0.022, axis = 'y', opacity = 1 } = {}) {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 48), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity }));
    if (axis === 'y') m.rotation.x = Math.PI / 2; else if (axis === 'x') m.rotation.y = Math.PI / 2;
    m.position.copy(toV(pos)); return this.add(m);
  }
  disc(pos, r, color = COL.gold, opacity = 0.35) { const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.copy(toV(pos)); return this.add(m); }
  // 點狀線：n 個小球排在 a→b；回傳物件可再 set(a,b)
  dots(a, b, { n = 12, r = 0.035, color = COL.cream, opacity = 0.85 } = {}) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity }), n);
    const M = new THREE.Matrix4();
    im.userData.set = (p, q) => { const A = toV(p), B = toV(q); for (let i = 0; i < n; i++) { const t = n === 1 ? 0 : i / (n - 1); M.makeTranslation(A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t, A.z + (B.z - A.z) * t); im.setMatrixAt(i, M); } im.instanceMatrix.needsUpdate = true; };
    im.userData.set(a, b); im.frustumCulled = false; return this.add(im);
  }
  // 沿任意路徑的點列（樣式、軌道等）
  pathDots(path, { n = 40, r = 0.04, color = COL.cream, opacity = 0.9 } = {}) {
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(r, 8, 6), new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity }), n);
    const M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const v = path(i / (n - 1)); M.makeTranslation(v.x, v.y, v.z); im.setMatrixAt(i, M); }
    im.frustumCulled = false; return this.add(im);
  }
  arrow(a, b, { color = COL.cream, r = 0.035, head = 0.13 } = {}) {
    const A = toV(a), B = toV(b); const dir = B.clone().sub(A); const len = dir.length(); dir.normalize();
    const g = new THREE.Group(); const m = new THREE.MeshBasicMaterial({ color });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r, r, Math.max(0.01, len - head * 2), 10), m); shaft.position.y = (len - head * 2) / 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(head, head * 2, 14), m); cone.position.y = len - head;
    g.add(shaft, cone); g.position.copy(A); g.quaternion.setFromUnitVectors(V(0, 1, 0), dir); return this.add(g);
  }
  cone(color = COL.gold, r = 0.11, h = 0.26) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 14), new THREE.MeshBasicMaterial({ color })); return this.add(m); }
  figure(pos, color) { // 人形：說話者／聽者／觀察者
    const g = new THREE.Group(); const m = this.mat(color, { roughness: 0.5 });
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.85, 20), m); body.position.y = 0.425;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.2, 20, 16), m); head.position.y = 1.0;
    g.add(body, head); g.position.copy(toV(pos)); return this.add(g);
  }
  pointer(pos, color = COL.cream) { const c = this.cone(color, 0.14, 0.34); c.rotation.x = Math.PI; c.position.copy(toV(pos)); c.userData.baseY = c.position.y; return c; }
  // 時間軸
  timeline() {
    const y = 1.0; const m = new THREE.MeshBasicMaterial({ color: COL.silver });
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 7.2, 8), m); line.rotation.z = Math.PI / 2; line.position.set(0, y, 0); this.add(line);
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.28, 12), m); head.rotation.z = -Math.PI / 2; head.position.set(3.7, y, 0); this.add(head);
    for (let x = -3; x <= 3; x++) { const t = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.16, 6), m); t.position.set(x, y, 0); this.add(t); }
    this.label('time', [3.5, y + 0.45, 0]); this.frame = { target: [0, 1.0, 0], dist: 9.6 };
    return y;
  }
  flag(x, y = 1.0) {
    const g = new THREE.Group(); const m = this.mat(COL.cream);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.5, 8), m); pole.position.y = 0.15;
    const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.lineTo(0.55, -0.2); sh.lineTo(0, -0.4); sh.closePath();
    const fl = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: COL.cream, side: THREE.DoubleSide })); fl.position.set(0.02, 0.9, 0);
    g.add(pole, fl); g.position.set(x, y, 0); this.add(g); this.label('event', [x, y + 1.15, 0]); return g;
  }
  bar(y = 1.0, color = COL.gold, r = 0.06) { // 可伸縮的粗線段（時間軸上的範圍）
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 12), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.9 })); m.rotation.z = Math.PI / 2;
    m.userData.set = (a, b) => { const len = Math.max(0.001, b - a); m.scale.y = len; m.position.set((a + b) / 2, y, 0); }; m.userData.set(0, 0.001); return this.add(m);
  }
  label(key, pos, cls = '') { if (!this.quiet) this.labels.push({ key, pos: typeof pos === 'function' ? pos : (() => toV(pos)), cls }); }
  tags(ball, lmPos) { if (ball) this.label('tr', () => ball.position.clone().add(V(0, (ball.userData.r || 0.24) + 0.28, 0)), 'tag tr'); if (lmPos) this.label('lm', lmPos, 'tag lm'); }
  on(fn) { this.ups.push(fn); }
  // 讓球沿路徑移動：整條路徑先以淡點顯示，走過的部分變亮；終點有箭頭
  move(ball, path, { t0 = 0.08, t1 = 0.7, ease = ez, n = 34, endArrow = true } = {}) {
    const dim = new THREE.Color(COL.goldDim), lit = new THREE.Color(COL.gold);
    const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.042, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), n);
    const M = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const v = path(i / (n - 1)); M.makeTranslation(v.x, v.y, v.z); im.setMatrixAt(i, M); im.setColorAt(i, dim); }
    im.frustumCulled = false; this.add(im);
    if (endArrow) { const c = this.cone(COL.gold, 0.12, 0.3); const e = path(1), d = e.clone().sub(path(0.97)).normalize(); c.position.copy(e).addScaledVector(d, (ball.userData.r || 0.24) + 0.3); c.quaternion.setFromUnitVectors(V(0, 1, 0), d); }
    this.on((p) => {
      const e = ease(seg(p, t0, t1)); ball.position.copy(path(e));
      for (let i = 0; i < n; i++) im.setColorAt(i, i / (n - 1) <= e ? lit : dim);
      im.instanceColor.needsUpdate = true;
    });
    return im;
  }
  pulse(ball, amp = 0.07) { this.on((p) => { const s = 1 + Math.sin(p * TAU * 2) * amp; ball.scale.setScalar(s); }); }
  update(p) {
    for (const f of this.ups) f(p);
    for (const b of this.balls) { // 影子落在球正下方最近的平面上（地面或方塊頂面）——判斷「接觸／不接觸」的線索
      const s = b.userData.shadow; let fy = 0;
      for (const f of this.floors) { const c = f.m.position; const top = c.y + f.top; if (Math.abs(b.position.x - c.x) <= f.w / 2 && Math.abs(b.position.z - c.z) <= f.d / 2 && top <= b.position.y + 0.01) fy = Math.max(fy, top); }
      const h = Math.max(0, b.position.y - (b.userData.r || 0.24) - fy);
      s.position.set(b.position.x, fy + 0.015, b.position.z); s.scale.setScalar(1 + h * 0.35); s.material.opacity = (COL.shadowA * 1.08) / (1 + h * 1.1); s.visible = b.visible;
    }
  }
  dispose() { this.g.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose()); }); this.g.removeFromParent(); }
}

// 全圖標籤互相擋到時，依序試這些位移（橫向單位＝半個標籤寬，直向單位＝一個標籤高）
const LABEL_SHIFTS = [[0, -1], [0, 1], [1, -1], [-1, -1], [1, 1], [-1, 1], [0, -2], [0, 2], [1, 0], [-1, 0], [1, -2], [-1, -2], [1, 2], [-1, 2], [0, -3], [0, 3]];
export class Stage {
  constructor(el, { labelText, wordFor } = {}) {
    this.el = el; this.labelText = labelText || ((k) => k); this.wordFor = wordFor || ((id) => id);
    this.canvas = document.createElement('canvas'); this.canvas.className = 'stage-canvas'; this.canvas.tabIndex = 0;
    this.overlay = document.createElement('div'); this.overlay.className = 'stage-labels';
    el.append(this.canvas, this.overlay);
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.renderer.setClearColor(0x000000, 0);
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    this.hemi = new THREE.HemisphereLight(0xffffff, COL.hemi, 1.15); this.scene.add(this.hemi);
    const dl = new THREE.DirectionalLight(0xffffff, 1.6); dl.position.set(3.5, 6, 4.5); this.scene.add(dl);
    this.fill = new THREE.DirectionalLight(COL.fill, 0.5); this.fill.position.set(-4, 2, -3); this.scene.add(this.fill);
    // 地面
    const ground = new THREE.Mesh(new THREE.CircleGeometry(8.5, 64), new THREE.MeshBasicMaterial({ color: COL.ground, transparent: true, opacity: COL.groundA, depthWrite: false }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.002; this.scene.add(ground); this.ground = ground;
    this.grid = this._grid(); this.scene.add(this.grid);
    this.rim = new THREE.Mesh(new THREE.TorusGeometry(8.5, 0.02, 6, 96), new THREE.MeshBasicMaterial({ color: COL.goldDim })); this.rim.rotation.x = Math.PI / 2; this.scene.add(this.rim);

    this.controls = new OrbitControls(this.camera, this.canvas);
    Object.assign(this.controls, { enableDamping: true, dampingFactor: 0.09, minDistance: 3, maxDistance: 26, maxPolarAngle: Math.PI * 0.94, zoomSpeed: 0.9, rotateSpeed: 0.85, autoRotateSpeed: 1.6 });
    this.controls.addEventListener('start', () => { this.userMoved = true; });
    this.kit = null; this.id = null; this.t = 0; this.cycle = 4.6; this.speed = 1; this.paused = false; this.phase = 0; this.showTags = true;
    this.clock = performance.now(); this.visible = true; this.keys = new Set();
    this._bindKeys(); this._bindPick();
    new ResizeObserver(() => this.resize()).observe(el); this.resize();
    this.camera.position.copy(V(0, 0.9, 0).addScaledVector(DEFAULT_DIR, 9.4)); this.controls.target.set(0, 0.9, 0);
    this._raf = this._raf.bind(this); requestAnimationFrame(this._raf);
  }
  _grid() { const g = new THREE.GridHelper(16, 16, COL.grid, COL.grid); g.material.transparent = true; g.material.opacity = COL.gridA; g.position.y = 0.001; return g; }
  // 換主題：地面、格線、燈光換色，再把目前的場景重畫一次
  applyTheme() {
    this.hemi.groundColor.setHex(COL.hemi); this.fill.color.setHex(COL.fill);
    this.ground.material.color.setHex(COL.ground); this.ground.material.opacity = COL.groundA; this.rim.material.color.setHex(COL.goldDim);
    this.scene.remove(this.grid); this.grid.geometry.dispose(); this.grid.material.dispose(); this.grid = this._grid(); this.scene.add(this.grid);
    if (this.mode === 'concept' && this.id) this.load(this.id); else if (this.mode === 'overview' && this._ov) this.loadOverview(...this._ov); else if (this.kit) this.blank();
  }
  resize() {
    const w = this.el.clientWidth || 300, h = this.el.clientHeight || 200;
    this.renderer.setSize(w, h, false); this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); this.w = w; this.h = h;
    if (this.kit && !this.userMoved) this._applyFrame(this.kit, false);
  }
  _fit(dist, aspect, wide = 1.18) { return dist * Math.max(1, wide / aspect); }
  _applyFrame(kit, keepDir = true) {
    const t = toV(kit.frame.target); let dir = this.camera.position.clone().sub(this.controls.target).normalize();
    if (!keepDir || !isFinite(dir.x) || dir.lengthSq() < 0.5) dir = DEFAULT_DIR.clone();
    this.controls.target.copy(t); this.camera.position.copy(t).addScaledVector(dir, this._fit(kit.frame.dist, this.camera.aspect, kit.frame.wide)); this.controls.update();
  }
  _swap(kit) {
    if (this.kit) this.kit.dispose();
    this.kit = kit; this.scene.add(kit.g); this.overlay.textContent = '';
    kit.labelEls = kit.labels.map((l) => { const d = document.createElement('div'); d.className = 'slabel ' + (l.cls || ''); d.textContent = l.text ?? this.labelText(l.key); if (l.id) { d.dataset.id = l.id; } this.overlay.append(d); return d; });
    this._applyFrame(kit, this.userMoved); this.t = 0; this._tick(0); this.render();
  }
  load(id) {
    const kit = new Kit(this); const fn = SCENES[id]; if (!fn) return;
    fn(kit); if (!this.showTags) kit.labels = kit.labels.filter((l) => !/\btag\b/.test(l.cls));
    this.id = id; this.mode = 'concept'; this._swap(kit);
  }
  blank() { this.id = null; this.mode = 'blank'; this._swap(new Kit(this)); }
  loadOverview(ids, { hideWords = false } = {}) {
    this._ov = [ids, { hideWords }];
    const kit = new Kit(this); OVERVIEW(kit, ids);
    for (const a of kit.anchors) kit.labels.push({ key: a.id, id: a.id, text: hideWords ? '？' : this.wordFor(a.id), pos: () => a.label, cls: 'word' + (hideWords ? ' q' : '') });
    this.id = null; this.mode = 'overview'; this._swap(kit);
  }
  refreshLabels() { if (!this.kit) return; this.kit.labels.forEach((l, i) => { const d = this.kit.labelEls[i]; if (d) { d.textContent = l.id ? (d.classList.contains('q') ? '？' : this.wordFor(l.id)) : this.labelText(l.key); d._w = d._h = null; } }); }
  setTags(on) { this.showTags = on; if (this.mode === 'concept' && this.id) this.load(this.id); }
  setPaused(v) { this.paused = v; }
  setSpeed(v) { this.speed = v; }
  setAutoRotate(v) { this.controls.autoRotate = v; }
  resetView() { this.userMoved = false; if (this.kit) this._applyFrame(this.kit, false); }
  view(name) { // 預設視角：正面／側面／俯視
    const dirs = { front: V(0, 0.18, 1), side: V(1, 0.18, 0), top: V(0.001, 1, 0.02), iso: DEFAULT_DIR }; const t = this.controls.target; const d = this.camera.position.distanceTo(t);
    this.camera.position.copy(t).addScaledVector(dirs[name].clone().normalize(), d); this.controls.update(); this.userMoved = true;
  }
  _tick(dt) {
    if (!this.paused) this.t += dt * this.speed;
    this.phase = (this.t / this.cycle) % 1;
    if (this.kit) this.kit.update(this.phase);
  }
  _keysStep(dt) {
    if (!this.keys.size) return; const k = this.keys, c = this.controls; const rot = 1.6 * dt; this.userMoved = true;
    const off = this.camera.position.clone().sub(c.target); const sph = new THREE.Spherical().setFromVector3(off);
    if (k.has('ArrowLeft')) sph.theta -= rot; if (k.has('ArrowRight')) sph.theta += rot;
    if (k.has('ArrowUp')) sph.phi -= rot; if (k.has('ArrowDown')) sph.phi += rot;
    if (k.has('+') || k.has('=') || k.has('PageUp')) sph.radius *= 1 - 1.2 * dt; if (k.has('-') || k.has('_') || k.has('PageDown')) sph.radius *= 1 + 1.2 * dt;
    sph.phi = clamp(sph.phi, 0.05, Math.PI * 0.94); sph.radius = clamp(sph.radius, c.minDistance, c.maxDistance);
    const pan = V(0, 0, 0); const right = V(1, 0, 0).applyQuaternion(this.camera.quaternion); const fwd = V(0, 0, -1).applyQuaternion(this.camera.quaternion); fwd.y = 0; fwd.normalize();
    const ps = 3 * dt; if (k.has('a')) pan.addScaledVector(right, -ps); if (k.has('d')) pan.addScaledVector(right, ps); if (k.has('w')) pan.addScaledVector(fwd, ps); if (k.has('s')) pan.addScaledVector(fwd, -ps);
    if (k.has('q')) pan.y += ps; if (k.has('e')) pan.y -= ps;
    c.target.add(pan); this.camera.position.copy(c.target).add(new THREE.Vector3().setFromSpherical(sph));
  }
  _bindKeys() {
    const ok = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '_', 'PageUp', 'PageDown', 'a', 'd', 'w', 's', 'q', 'e']);
    this.canvas.addEventListener('keydown', (ev) => { const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; if (ok.has(key)) { this.keys.add(key); ev.preventDefault(); } else if (key === ' ') { this.onKey?.('toggle'); ev.preventDefault(); } else if (key === 'r' || key === 'Home') { this.resetView(); } else if (key === '[' || key === ',') this.onKey?.('prev'); else if (key === ']' || key === '.') this.onKey?.('next'); });
    this.canvas.addEventListener('keyup', (ev) => { const key = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; this.keys.delete(key); });
    this.canvas.addEventListener('blur', () => this.keys.clear());
  }
  _bindPick() {
    let down = null;
    this.canvas.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    this.canvas.addEventListener('pointerup', (e) => {
      if (!down) return; const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y); const quick = performance.now() - down.t < 600; down = null;
      if (moved > 8 || !quick || this.mode !== 'overview' || !this.kit) return;
      const r = this.canvas.getBoundingClientRect(); const px = e.clientX - r.left, py = e.clientY - r.top; let best = null, bd = 46;
      for (const a of this.kit.anchors) for (const pt of [a.label, a.hit]) { if (!pt) continue; const s = this._project(pt); if (!s) continue; const d = Math.hypot(s.x - px, s.y - py); if (d < bd) { bd = d; best = a; } }
      if (best) this.onPick?.(best.id);
    });
    this.overlay.addEventListener('click', (e) => { const id = e.target?.dataset?.id; if (id) this.onPick?.(id); });
  }
  _project(v) { const p = v.clone().project(this.camera); if (p.z > 1 || p.z < -1) return null; return { x: (p.x * 0.5 + 0.5) * this.w, y: (-p.y * 0.5 + 0.5) * this.h }; }
  _labels() {
    const k = this.kit; if (!k || !k.labelEls) return; const items = [];
    k.labels.forEach((l, i) => { const d = k.labelEls[i]; const v = l.pos(); const s = this._project(v); if (!s) { d.style.display = 'none'; return; } d.style.display = ''; items.push({ d, s, z: v.distanceToSquared(this.camera.position) }); });
    if (this.mode === 'overview') { // 全圖的標籤多：由近到遠排，重疊的往上或往下讓開
      const placed = []; items.sort((a, b) => a.z - b.z);
      for (const it of items) {
        const w = it.d._w || (it.d._w = it.d.offsetWidth), hh = it.d._h || (it.d._h = it.d.offsetHeight); const x0 = it.s.x, y0 = it.s.y, sx = w / 2 + 4, sy = hh + 3;
        const free = (x, y) => !placed.some((r) => Math.abs(r.x - x) < (r.w + w) / 2 + 3 && Math.abs(r.y - y) < (r.h + hh) / 2 + 2);
        let x = x0, y = y0;
        if (!free(x, y)) for (const [dx, dy] of LABEL_SHIFTS) { const cx = x0 + dx * sx, cy = y0 + dy * sy; if (free(cx, cy)) { x = cx; y = cy; break; } } // 由近的位置試到遠的，找到不擋別人的就用
        placed.push({ x, y, w, h: hh }); it.s.x = x; it.s.y = y;
      }
    }
    for (const it of items) it.d.style.transform = `translate(-50%,-50%) translate(${it.s.x.toFixed(1)}px,${it.s.y.toFixed(1)}px)`;
  }
  markAnchor(id, cls) { if (!this.kit?.labelEls) return; this.kit.labels.forEach((l, i) => { if (l.id === id) { const d = this.kit.labelEls[i]; d.classList.remove('q'); d.classList.add(cls); d.textContent = this.wordFor(id); d._w = d._h = null; } }); }
  render() { this.renderer.render(this.scene, this.camera); this._labels(); }
  _raf(now) {
    requestAnimationFrame(this._raf);
    const dt = Math.min(0.05, (now - this.clock) / 1000); this.clock = now;
    if (!this.visible || document.hidden || this.frozen) return;
    this._keysStep(dt); this.controls.update(); this._tick(dt); this.render();
  }
  // 把某個概念的場景畫成小圖（靜止在動作中段）
  thumb(id, px = 168, phase = 0.6, type = 'image/webp', quality = 0.82) {
    const fn = SCENES[id]; if (!fn) return '';
    const keep = { kit: this.kit, pos: this.camera.position.clone(), tgt: this.controls.target.clone(), aspect: this.camera.aspect };
    if (keep.kit) this.scene.remove(keep.kit.g);
    const kit = new Kit(this, true); fn(kit); this.scene.add(kit.g);
    this.renderer.setPixelRatio(1); this.renderer.setSize(px, px, false); this.camera.aspect = 1; this.camera.updateProjectionMatrix();
    const t = toV(kit.frame.target); this.camera.position.copy(t).addScaledVector(DEFAULT_DIR, kit.frame.dist * 0.74); this.camera.lookAt(t);
    kit.update(phase); this.rim.visible = false; this.renderer.render(this.scene, this.camera); this.rim.visible = true;
    const url = this.canvas.toDataURL(type, quality);
    kit.dispose(); if (keep.kit) this.scene.add(keep.kit.g);
    this.renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); this.renderer.setSize(this.w, this.h, false); this.camera.aspect = keep.aspect; this.camera.updateProjectionMatrix();
    this.camera.position.copy(keep.pos); this.controls.target.copy(keep.tgt); this.camera.lookAt(keep.tgt);
    return url;
  }
  snapshot() { this.render(); return this.canvas.toDataURL('image/png'); }
}
