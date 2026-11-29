import * as THREE from '../vendor/three/three.module.min.js';
import { AREAS, PLATFORM } from '../data/templeMount3d.js';

/**
 * דגם הר הבית בתלת־ממד (שלב 12). מצויר לתוך קנבס המשחק הדו־ממדי, כמו סדנת המשכן:
 * אין לולאה נוספת ואין שכבת DOM. מסובבים בגרירה, מתקרבים בגלגלת, ולוחצים על אזור.
 */
export class TempleMountView3D {
  constructor({ pixelRatio = 1, width = 600, height = 330 } = {}) {
    this.canvas = document.createElement('canvas');
    this.width = width; this.height = height;
    this.disposed = false; this.failed = false;
    this.geometries = []; this.meshes = [];
    this.highlight = null; this.marked = new Map();
    this._lost = e => { e.preventDefault(); this.failed = true; };
    this.canvas.addEventListener('webglcontextlost', this._lost);
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
      this.renderer.setPixelRatio(Math.min(pixelRatio, 1.75));
      this.renderer.setSize(width, height, false);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.25;
      this.renderer.shadowMap.enabled = true;
      this.scene = new THREE.Scene();
      this.scene.background = new THREE.Color('#bfe0f4');
      this.camera = new THREE.PerspectiveCamera(38, width / height, 0.5, 900);
      this.raycaster = new THREE.Raycaster();
      this.target = new THREE.Vector3(-3, 4, 6);
      this.materials = this._materials();
      this._lights();
      this._ground();
      for (const area of AREAS) for (const node of area.nodes) this._mesh(node, area.id);
      this._hitVolumes();
      this.azimuth = 0.9; this.elevation = 0.62; this.distance = 160;
      this._camera();
    } catch (error) {
      this.dispose();
      throw error;
    }
  }

  _materials() {
    const m = (color, metalness = 0, roughness = 0.7, extra = {}) => new THREE.MeshStandardMaterial({ color, metalness, roughness, ...extra });
    return {
      platform: m('#d9c69a', 0, 0.95), hill: m('#9fbf8c', 0, 1), marble: m('#f3efe6', 0.05, 0.45),
      roof: m('#c9a77a', 0, 0.8), lattice: m('#b9a27a', 0, 0.8), floor: m('#e8dcc0', 0, 0.9),
      wall: m('#efe5cc', 0, 0.75), bronze: m('#c98a4a', 0.6, 0.4), altar: m('#ece4d0', 0, 0.9),
      fire: new THREE.MeshBasicMaterial({ color: '#ffb347' }), heichal: m('#f8f4ea', 0.05, 0.4),
      gold: m('#e8c25a', 0.7, 0.3),
    };
  }
  _lights() {
    this.scene.add(new THREE.HemisphereLight('#fff6e0', '#7a8a7a', 2.4));
    const sun = new THREE.DirectionalLight('#ffeac0', 2.8);
    sun.position.set(60, 120, 80); sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -90, right: 90, top: 70, bottom: -70, near: 1, far: 320 });
    this.scene.add(sun);
  }
  _ground() {
    const hill = new THREE.BoxGeometry(260, 2, 220); this.geometries.push(hill);
    const h = new THREE.Mesh(hill, this.materials.hill); h.position.y = -1; h.receiveShadow = true; this.scene.add(h);
    const plat = new THREE.BoxGeometry(PLATFORM.w, PLATFORM.h, PLATFORM.d); this.geometries.push(plat);
    const p = new THREE.Mesh(plat, this.materials.platform); p.position.y = PLATFORM.h / 2;
    p.receiveShadow = true; p.castShadow = true; this.scene.add(p);
  }
  _mesh(node, areaId) {
    const g = node.kind === 'box' ? new THREE.BoxGeometry(...node.size) : new THREE.CylinderGeometry(node.size[0], node.size[1], node.size[2], 10);
    this.geometries.push(g);
    // each mesh gets its own material instance, so highlighting one area never tints another
    const mesh = new THREE.Mesh(g, this.materials[node.material].clone());
    mesh.position.set(...node.position);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.area = areaId;
    this.meshes.push(mesh);
    this.scene.add(mesh);
  }

  /**
   * Invisible hit volumes, so a child can tap them easily: the fifteen steps (a small target
   * under the gate) win first; the soreg's ground ring sits just above the platform, so the
   * courts, which stand higher, are still hit first when tapped.
   */
  _hitVolumes() {
    const ghost = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    this.materials.hit = ghost;
    const add = (area, x, y, z, w, h, d, priority) => {
      const g = new THREE.BoxGeometry(w, h, d); this.geometries.push(g);
      const m = new THREE.Mesh(g, ghost); m.position.set(x, y + h / 2, z);
      m.userData.area = area; m.userData.priority = priority;
      this.scene.add(m); (priority ? this.priorityHits : this.groundHits).push(m);
    };
    this.priorityHits = []; this.groundHits = [];
    add('steps', 8, PLATFORM.h, 0, 7, 14, 15, true);
    const [x, z, w, d] = AREAS.find(a => a.id === 'soreg').plan;
    add('soreg', x + w / 2, PLATFORM.h, z + d / 2, w, 0.15, d, false);
  }

  orbit(dx, dy) {
    this.azimuth -= dx * 0.009;
    this.elevation = THREE.MathUtils.clamp(this.elevation + dy * 0.006, 0.2, 1.4);
    this._camera();
  }
  zoom(dir) { this.distance = THREE.MathUtils.clamp(this.distance * Math.exp(dir * 0.12), 70, 300); this._camera(); }
  _camera() {
    const r = this.distance * Math.cos(this.elevation);
    this.camera.position.set(this.target.x + Math.sin(this.azimuth) * r, this.target.y + Math.sin(this.elevation) * this.distance,
      this.target.z + Math.cos(this.azimuth) * r);
    this.camera.lookAt(this.target);
    this.camera.updateMatrixWorld();
  }

  /** x, y are local to the 3D rectangle. Returns the area id under the point, or null. */
  pick(x, y) {
    if (this.disposed || this.failed || x < 0 || y < 0 || x > this.width || y > this.height) return null;
    this.raycaster.setFromCamera(new THREE.Vector2(x / this.width * 2 - 1, 1 - y / this.height * 2), this.camera);
    const first = this.raycaster.intersectObjects(this.priorityHits, false)[0];
    if (first) return first.object.userData.area;
    const hit = this.raycaster.intersectObjects([...this.meshes, ...this.groundHits], false)[0];
    return hit?.object.userData.area || null;
  }

  /** where an area's label should be drawn, in local rectangle coordinates */
  project(areaId) {
    const ms = this.meshes.filter(m => m.userData.area === areaId);
    if (!ms.length) return null;
    const box = new THREE.Box3();
    for (const m of ms) box.expandByObject(m);
    const c = box.getCenter(new THREE.Vector3()); c.y = box.max.y + 2;
    const p = c.project(this.camera);
    return { x: (p.x + 1) * this.width / 2, y: (1 - p.y) * this.height / 2, visible: p.z < 1 };
  }

  /** hover = soft glow; marked = 'right' (green) / 'wrong' (amber), kept until cleared */
  setState(hover, marked) {
    for (const mesh of this.meshes) {
      if (!mesh.material.emissive) continue;   // the altar fire is unlit
      const id = mesh.userData.area, mark = marked.get(id);
      const color = mark === 'right' ? 0x2f9a3a : mark === 'wrong' ? 0xc0601a : id === hover ? 0x6a5a18 : 0x000000;
      mesh.material.emissive.setHex(color);
      mesh.material.emissiveIntensity = mark ? 0.9 : id === hover ? 0.5 : 0;
    }
  }

  draw(ctx, rect, pixelRatio = 1) {
    if (this.disposed || this.failed) throw new Error('תצוגת התלת־ממד אינה זמינה');
    const ratio = Math.min(pixelRatio, 1.75);
    if (this.renderer.getPixelRatio() !== ratio) { this.renderer.setPixelRatio(ratio); this.renderer.setSize(this.width, this.height, false); }
    this.renderer.render(this.scene, this.camera);
    ctx.drawImage(this.canvas, rect.x, rect.y, rect.w, rect.h);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.canvas?.removeEventListener('webglcontextlost', this._lost);
    for (const g of this.geometries) g.dispose();
    for (const m of this.meshes) m.material.dispose();
    for (const m of Object.values(this.materials || {})) m.dispose();
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
  }
}
