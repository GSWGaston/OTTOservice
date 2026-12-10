// Carro procedural (sedã 4 portas, azul-marinho), nas proporções do Volvo 240 de models/car.glb (escala 4,3 m), sem logotipo.
// Eixos: x = frente (+), y = cima, z = lado direito do carro (+); o motorista fica em z negativo. Unidade: metro. Chão em y = 0.
// Grupos nomeados: Body, Hood, Door_FL, Interior, Wheel_FL/FR/RL/RR, Glass, Headlights, Taillights, EngineBay.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const WHEELS = { front: 1.297, rear: -1.055, y: 0.276, z: 0.64, r: 0.276 };
const ARCH_R = 0.37;
const HOOD_HINGE = V(0.86, 0.855);
// Porta do motorista (dianteira esquerda, z negativo): vão de x DOOR_X0 a DOOR_X1, dobradiça na borda da frente.
const DRIVER = -1, DOOR_X0 = -0.13, DOOR_X1 = 0.72, DOOR_HINGE = V(DOOR_X1, 0, DRIVER * 0.755);
const aPillar = (y) => (y <= 0.905 ? DOOR_X1 : 0.70 - (y - 0.905) * (0.30 / 0.31)); // borda da frente da janela

/* ---------- materiais ---------- */
function materials() {
  return {
    paint: new THREE.MeshPhysicalMaterial({ color: 0x1c2b4f, roughness: 0.3, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.55 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x05070a, roughness: 0.35, metalness: 0, envMapIntensity: 0.12 }),
    tire: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.92 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.28 }),
    rimDark: new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }),
    disc: new THREE.MeshStandardMaterial({ color: 0xa4a7ab, metalness: 0.4, roughness: 0.4 }),
    caliper: new THREE.MeshStandardMaterial({ color: 0x8e1b1f, metalness: 0.3, roughness: 0.45 }),
    liner: new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 1, side: THREE.DoubleSide }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe8eaee, metalness: 1, roughness: 0.12 }),
    headlight: new THREE.MeshPhysicalMaterial({ color: 0xdfe6ee, roughness: 0.08, metalness: 0.4, emissive: 0xfff4dc, emissiveIntensity: 0.55, clearcoat: 1 }),
    tailRed: new THREE.MeshPhysicalMaterial({ color: 0x8c0d12, roughness: 0.15, emissive: 0x5a0306, emissiveIntensity: 0.6, clearcoat: 1 }),
    amber: new THREE.MeshPhysicalMaterial({ color: 0xd9791a, roughness: 0.15, emissive: 0x5a2a00, emissiveIntensity: 0.5, clearcoat: 1 }),
    tailClear: new THREE.MeshPhysicalMaterial({ color: 0xd9dde2, roughness: 0.1, metalness: 0.5, clearcoat: 1 }),
    plate: new THREE.MeshStandardMaterial({ color: 0xd4d7db, roughness: 0.5 }),
    plateBand: new THREE.MeshStandardMaterial({ color: 0x1f4fa8, roughness: 0.5 }),
    seam: new THREE.MeshStandardMaterial({ color: 0x2a2b2e, roughness: 0.8 }),
    handle: new THREE.MeshStandardMaterial({ color: 0xcfd0cc, roughness: 0.35 }),
    bay: new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.85 }),
    engine: new THREE.MeshStandardMaterial({ color: 0x4a4d52, metalness: 0.6, roughness: 0.45 }),
    black: new THREE.MeshStandardMaterial({ color: 0x111214, roughness: 0.7 }),
    yellow: new THREE.MeshStandardMaterial({ color: 0xffd400, roughness: 0.45 }),
    red: new THREE.MeshStandardMaterial({ color: 0xb3171c, roughness: 0.5 }),
    milky: new THREE.MeshStandardMaterial({ color: 0xe9e4d6, roughness: 0.4, transparent: true, opacity: 0.85 }),
    exhaust: new THREE.MeshStandardMaterial({ color: 0x9a9da2, metalness: 0.9, roughness: 0.35 }),
    dash: new THREE.MeshStandardMaterial({ color: 0x24262a, roughness: 0.8 }),
    seat: new THREE.MeshStandardMaterial({ color: 0x3b3632, roughness: 0.9 }),
    carpet: new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 1 }),
    gauge: new THREE.MeshStandardMaterial({ color: 0x0b0c0e, roughness: 0.4, emissive: 0x9fb4c8, emissiveIntensity: 0.12 }),
    cold: new THREE.MeshStandardMaterial({ color: 0x2a7fff, emissive: 0x2a7fff, emissiveIntensity: 1.2 }),
    hot: new THREE.MeshStandardMaterial({ color: 0xff3b2a, emissive: 0xff3b2a, emissiveIntensity: 1.2 }),
    acOn: new THREE.MeshStandardMaterial({ color: 0x3dff7a, emissive: 0x3dff7a, emissiveIntensity: 1.4 }),
  };
}

/* ---------- geometria auxiliar ---------- */
// Arredonda os cantos da frente e da traseira vistos de cima.
function deform(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i);
    const t = smooth(1.6, 2.1, Math.abs(x));
    const rel = Math.min(1, Math.abs(z) / 0.755);
    x -= Math.sign(x) * 0.09 * Math.pow(rel, 3) * t; // só mexe em x: a lateral continua plana (sem vincos de sombra)
    p.setXYZ(i, x, p.getY(i), z);
  }
}

// Extrusão centrada em z. Devolve [tampas (normais planas), laterais (normais suavizadas)].
function extrude(shape, depth, bevel, opts = {}) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, steps: opts.steps || 1, curveSegments: opts.curve || 12,
    bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: opts.bevelSegs || 3,
  });
  geo.translate(0, 0, -depth / 2);
  if (opts.fn) opts.fn(geo);
  const [g0, g1] = geo.groups;
  const part = (g) => {
    const out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.Float32BufferAttribute(
      geo.attributes.position.array.slice(g.start * 3, (g.start + g.count) * 3), 3));
    return out;
  };
  const caps = part(g0); caps.computeVertexNormals();
  const sides = mergeVertices(part(g1), 1e-4); sides.computeVertexNormals();
  return [caps, sides];
}

const raycaster = new THREE.Raycaster();
function hitOn(targets, origin, dir) {
  raycaster.set(origin, dir);
  return raycaster.intersectObjects(targets, false)[0];
}

// Malha projetada sobre a superfície (faróis, grade, vidros, frisos...).
// c: centro; u, v: eixos do plano; out: direção para fora; hu(t): meia largura; [v0, v1]: faixa em v.
function decal(targets, mat, { c, u, v, out, hu, v0, v1, su = 8, sv = 3, off = 0.004 }) {
  const pos = [], idx = [];
  const nOut = out.clone().normalize(), back = nOut.clone().negate();
  for (let j = 0; j <= sv; j++) {
    const tv = j / sv, vv = v0 + (v1 - v0) * tv, w = typeof hu === 'function' ? hu(tv) : hu;
    for (let i = 0; i <= su; i++) {
      const p = c.clone().addScaledVector(u, -w + 2 * w * (i / su)).addScaledVector(v, vv);
      const h = hitOn(targets, p.clone().addScaledVector(nOut, 2), back);
      if (h) p.copy(h.point).addScaledVector(h.face.normal, off);
      pos.push(p.x, p.y, p.z);
    }
  }
  const flip = u.clone().cross(v).dot(nOut) < 0;
  for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) {
    const a = j * (su + 1) + i, b = a + 1, c2 = a + su + 1, d = c2 + 1;
    if (flip) idx.push(a, d, b, a, c2, d); else idx.push(a, b, d, a, d, c2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

// Polígono (x, y) projetado na lateral (side = +1 direita, -1 esquerda).
function sideShape(targets, mat, pts, side, off) {
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))));
  const p = g.attributes.position, dir = V(0, 0, -side);
  for (let i = 0; i < p.count; i++) {
    const h = hitOn(targets, V(p.getX(i), p.getY(i), side * 2), dir);
    if (h) p.setXYZ(i, h.point.x, h.point.y, h.point.z + side * off);
  }
  if (side < 0) g.index.array.reverse();
  g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

// Friso fino entre dois pontos da lateral.
function sideLine(targets, mat, a, b, side) {
  const mid = V((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
  const v = V(b[0] - a[0], b[1] - a[1], 0), len = v.length() / 2; v.normalize();
  const u = V(-v.y, v.x, 0);
  return decal(targets, mat, { c: mid, u, v, out: V(0, 0, side), hu: 0.0035, v0: -len, v1: len, su: 1, sv: 6, off: 0.003 });
}

// Grade projetada na lateral (side = +1 ou -1), de y0 a y1; xr(y) devolve [x0, x1] em cada altura.
function sideGrid(targets, mat, { y0, y1, xr, side, off, su = 10, sv = 10 }) {
  const pos = [], idx = [], dir = V(0, 0, -side);
  for (let j = 0; j <= sv; j++) {
    const y = y0 + (y1 - y0) * (j / sv), [x0, x1] = xr(y);
    for (let i = 0; i <= su; i++) {
      const x = x0 + (x1 - x0) * (i / su), h = hitOn(targets, V(x, y, side * 2), dir);
      pos.push(x, y, h ? h.point.z + side * off : side * 0.76);
    }
  }
  for (let j = 0; j < sv; j++) for (let i = 0; i < su; i++) {
    const a = j * (su + 1) + i, b = a + 1, c = a + su + 1, d = c + 1;
    if (side > 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, mat);
}

// Recorte (clipping) que abre o vão da porta do motorista e o espaço dos bancos da frente.
// Os planos marcam uma caixa; com clipIntersection, só some o que está dentro de todos.
const plane = (nx, ny, nz, c) => new THREE.Plane(new THREE.Vector3(nx, ny, nz).normalize(), c);
function cutMaterial(base, planes) {
  const mat = base.clone();
  Object.assign(mat, { clippingPlanes: planes, clipIntersection: true });
  return mat;
}
const BODY_CUT = [plane(1, 0, 0, -DOOR_X1), plane(-1, 0, 0, DOOR_X0), plane(0, -1, 0, 0.27), plane(0, 0, -DRIVER, -0.70)];
const aN = V(0.31, 0.30).normalize(); // normal da linha da coluna A (para frente e para cima)
const CABIN_CUT = [plane(1, 0, 0, -DOOR_X1), plane(-1, 0, 0, DOOR_X0), plane(0, -1, 0, 0.80), plane(0, 1, 0, -1.17), plane(0, 0, -DRIVER, 0.30),
  plane(aN.x, aN.y, 0, -(aN.x * 0.70 + aN.y * 0.905))];

/* ---------- partes ---------- */
function bodyShape() {
  // Perfil lateral (o chanfro de 0,04 m da extrusão soma por fora).
  const s = new THREE.Shape(), a = Math.asin(0.05 / ARCH_R), dx = ARCH_R * Math.cos(a);
  s.moveTo(-1.98, 0.23);
  for (const cx of [WHEELS.rear, WHEELS.front]) {
    s.lineTo(cx - dx, 0.23);
    s.absarc(cx, WHEELS.y, ARCH_R, Math.PI + a, -a, true);
  }
  s.lineTo(1.98, 0.23);
  s.quadraticCurveTo(2.04, 0.23, 2.04, 0.30);
  s.lineTo(2.04, 0.66);
  s.quadraticCurveTo(2.04, 0.70, 2.00, 0.70);
  s.lineTo(0.84, 0.82);
  s.lineTo(0.80, 0.845);
  s.lineTo(-1.36, 0.86);
  s.lineTo(-1.40, 0.865);
  s.lineTo(-1.98, 0.82);
  s.quadraticCurveTo(-2.04, 0.815, -2.04, 0.76);
  s.lineTo(-2.04, 0.30);
  s.quadraticCurveTo(-2.04, 0.23, -1.98, 0.23);
  return s;
}

const CABIN_HW = 0.67; // meia largura da cabine na base
const tumble = (y) => 1 - 0.18 * Math.min(1, Math.max(0, (y - 0.88) / 0.38));
function cabinShape() {
  // Para-brisa quase em pé, teto reto e vidro traseiro curto (como o 240).
  const s = new THREE.Shape();
  s.moveTo(0.80, 0.84);
  s.lineTo(0.38, 1.21);
  s.quadraticCurveTo(0.33, 1.235, 0.22, 1.235);
  s.lineTo(-0.82, 1.235);
  s.quadraticCurveTo(-0.90, 1.235, -0.93, 1.20);
  s.lineTo(-1.30, 0.88);
  s.lineTo(-1.25, 0.82);
  s.lineTo(0.76, 0.80);
  return s;
}

function wheel(m, side, name, x) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, WHEELS.y, side * WHEELS.z);
  g.scale.setScalar(WHEELS.r / 0.30); // medidas abaixo são para raio 0,30

  const prof = [[0.19, -0.095], [0.27, -0.097], [0.293, -0.088], [0.30, -0.055], [0.30, 0.055], [0.293, 0.088], [0.27, 0.097], [0.19, 0.095]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, 48).rotateX(Math.PI / 2), m.tire);

  const disc = new THREE.Shape(); disc.absarc(0, 0, 0.178, 0, Math.PI * 2, false);
  for (let k = 0; k < 12; k++) { // aro de fendas, no estilo do 240
    const a0 = k * (Math.PI * 2 / 12), a1 = a0 + 0.30, hole = new THREE.Path();
    hole.absarc(0, 0, 0.150, a0, a1, false);
    hole.absarc(0, 0, 0.100, a1, a0, true);
    disc.holes.push(hole);
  }
  const rimGeo = new THREE.ExtrudeGeometry(disc, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 20 });
  const rim = new THREE.Mesh(rimGeo, m.rim); rim.position.z = 0.055;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.08, 0.03, 24).rotateX(Math.PI / 2), m.rim); cap.position.z = 0.085;
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.182, 0.182, 0.15, 32, 1, true).rotateX(Math.PI / 2), m.rimDark); barrel.position.z = 0.0;
  const brake = new THREE.Mesh(new THREE.CylinderGeometry(0.128, 0.128, 0.022, 36).rotateX(Math.PI / 2), m.disc); brake.position.z = 0.0;
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.07, 0.05), m.caliper); caliper.position.set(-0.07, 0.09, 0.03); caliper.rotation.z = -0.6;

  g.add(tire, rim, cap, barrel, brake, caliper);
  if (side < 0) g.rotation.y = Math.PI;
  return g;
}

function engineBay(m) {
  const g = new THREE.Group();
  g.name = 'EngineBay';
  const cx = 1.45, slope = 0.12 / 1.16;
  g.position.set(cx, 0.86 - (cx - 0.84) * slope + 0.006, 0);
  g.rotation.z = -Math.atan(slope);

  const s = new THREE.Shape(), L = 0.50, W = 0.62, r = 0.18;
  s.moveTo(-L, -W); s.lineTo(L - r, -W); s.quadraticCurveTo(L, -W, L, -W + r);
  s.lineTo(L, W - r); s.quadraticCurveTo(L, W, L - r, W); s.lineTo(-L, W); s.closePath();
  const plate = new THREE.Mesh(new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2), m.bay);

  const box = (w, h, d, mat, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); return b; };
  const cyl = (r1, h, mat, x, y, z) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r1, h, 20), mat); c.position.set(x, y, z); return c; };

  g.add(plate,
    box(0.46, 0.10, 0.52, m.engine, -0.02, 0.05, 0.02),       // bloco
    box(0.40, 0.06, 0.20, m.black, -0.02, 0.13, 0.08),        // tampa de válvulas
    cyl(0.032, 0.035, m.yellow, 0.06, 0.175, 0.10),           // tampa do óleo
    cyl(0.012, 0.05, m.yellow, -0.16, 0.15, -0.12),           // vareta
    box(0.28, 0.12, 0.24, m.black, 0.06, 0.06, 0.44),         // caixa do filtro de ar
    // perto da dobradiça o capô aberto fica baixo: lá só cabem peças baixas
    box(0.22, 0.16, 0.16, m.black, 0.24, 0.08, -0.46),        // bateria
    cyl(0.016, 0.02, m.red, 0.18, 0.17, -0.42),               // polo +
    cyl(0.016, 0.02, m.black, 0.30, 0.17, -0.42),             // polo -
    cyl(0.055, 0.10, m.milky, -0.22, 0.05, -0.50),            // reservatório
    box(0.05, 0.04, 1.04, m.engine, 0.45, 0.02, 0));          // travessa do radiador
  g.visible = false;
  return g;
}

function interior(m) {
  const g = new THREE.Group(); g.name = 'Interior';
  const rbox = (w, h, d, mat, x, y, z, r = 0.02) => { const b = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), mat); b.position.set(x, y, z); g.add(b); return b; };
  const box = (w, h, d, mat, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); g.add(b); return b; };
  const knob = (mat, x, y, z, r = 0.022) => { const k = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.022, 24).rotateZ(Math.PI / 2), mat); k.position.set(x, y, z); g.add(k); return k; };

  // Assoalho, laterais internas (a da porta do motorista vai na própria porta)
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 1.44).rotateX(-Math.PI / 2), m.carpet); floor.position.set(-0.27, 0.28, 0); g.add(floor);
  const card = (x0, x1, side) => {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, 0.60), m.dash);
    if (side > 0) c.rotation.y = Math.PI; // virada para dentro do carro
    c.position.set((x0 + x1) / 2, 0.58, side * 0.715); g.add(c);
  };
  card(-1.25, DOOR_X0, DRIVER); card(-1.25, 0.72, -DRIVER);

  // Painel, console central e quadro de instrumentos
  rbox(0.26, 0.30, 1.42, m.dash, 0.64, 0.77, 0, 0.04);
  rbox(0.12, 0.42, 0.30, m.dash, 0.54, 0.58, 0);
  rbox(0.60, 0.12, 0.20, m.dash, 0.05, 0.38, 0);
  rbox(0.12, 0.10, 0.40, m.dash, 0.55, 0.94, DRIVER * 0.36);
  for (const z of [DRIVER * 0.28, DRIVER * 0.44]) {
    const gg = new THREE.Mesh(new THREE.CircleGeometry(0.042, 28), m.gauge); gg.rotation.y = -Math.PI / 2; gg.position.set(0.488, 0.935, z); g.add(gg);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.004, 6, 28).rotateY(Math.PI / 2), m.chrome); ring.position.set(0.487, 0.935, z); g.add(ring);
  }

  // Saídas de ar: duas no centro e uma em cada ponta (moldura cromada, fundo preto, aletas)
  for (const z of [-0.075, 0.075, -0.60, 0.60]) {
    box(0.02, 0.076, 0.13, m.chrome, 0.505, 0.80, z);
    box(0.022, 0.062, 0.116, m.black, 0.502, 0.80, z);
    for (const dy of [-0.018, 0, 0.018]) box(0.006, 0.005, 0.11, m.chrome, 0.49, 0.80 + dy, z);
  }

  // Comando do ar-condicionado no console: temperatura (azul/vermelho), ventilação e botão A/C aceso
  box(0.01, 0.12, 0.26, m.black, 0.478, 0.62, 0);
  knob(m.chrome, 0.468, 0.635, -0.085); knob(m.chrome, 0.468, 0.635, 0); knob(m.chrome, 0.468, 0.635, 0.085);
  box(0.004, 0.010, 0.025, m.cold, 0.472, 0.598, 0.072);
  box(0.004, 0.010, 0.025, m.hot, 0.472, 0.598, 0.098);
  rbox(0.012, 0.022, 0.05, m.dash, 0.47, 0.585, -0.06, 0.004);
  box(0.004, 0.008, 0.016, m.acOn, 0.463, 0.585, -0.06);

  // Volante e coluna (lado do motorista)
  const wheelG = new THREE.Group(); wheelG.position.set(0.36, 0.84, DRIVER * 0.36); wheelG.rotation.z = 0.40;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.016, 10, 40).rotateY(Math.PI / 2), m.black);
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.32), m.black);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20).rotateZ(Math.PI / 2), m.black);
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.22, 12).rotateZ(Math.PI / 2), m.black); column.position.x = 0.11;
  wheelG.add(rim, spoke, hub, column); g.add(wheelG);

  // Alavanca de câmbio e bancos da frente
  box(0.02, 0.14, 0.02, m.black, 0.22, 0.50, 0);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), m.black); ball.position.set(0.22, 0.58, 0); g.add(ball);
  for (const z of [0.36, -0.36]) {
    rbox(0.50, 0.12, 0.48, m.seat, -0.10, 0.46, z, 0.04);
    rbox(0.12, 0.62, 0.48, m.seat, -0.40, 0.80, z, 0.04).rotation.z = 0.18;
    rbox(0.10, 0.14, 0.28, m.seat, -0.48, 1.12, z, 0.03).rotation.z = 0.18;
  }
  return g;
}

/* ---------- montagem ---------- */
export function buildCar() {
  const m = materials();
  const car = new THREE.Group(); car.name = 'Car';
  const body = new THREE.Group(); body.name = 'Body';
  const glass = new THREE.Group(); glass.name = 'Glass';
  const heads = new THREE.Group(); heads.name = 'Headlights';
  const tails = new THREE.Group(); tails.name = 'Taillights';

  // Carroceria principal e cabine
  const bodyPaint = cutMaterial(m.paint, BODY_CUT), cabinPaint = cutMaterial(m.paint, CABIN_CUT);
  const bodyMeshes = extrude(bodyShape(), 1.43, 0.04, { steps: 14, curve: 10, fn: deform }).map((g) => new THREE.Mesh(g, bodyPaint));
  const cabinMeshes = extrude(cabinShape(), CABIN_HW * 2 - 0.10, 0.05, {
    steps: 6, curve: 8,
    fn: (geo) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * tumble(p.getY(i))); },
  }).map((g) => new THREE.Mesh(g, cabinPaint));
  body.add(...bodyMeshes, ...cabinMeshes);
  car.add(body, glass, heads, tails);
  car.updateMatrixWorld(true);
  const B = bodyMeshes, C = cabinMeshes;

  // Capô (articulado na base do para-brisa)
  const hoodShape = new THREE.Shape([V(0.86, 0.83), V(2.04, 0.70), V(2.04, 0.725), V(0.86, 0.855)].map((p) => new THREE.Vector2(p.x, p.y)));
  const hoodGeo = extrude(hoodShape, 1.34, 0.02, { steps: 12, curve: 2, bevelSegs: 2, fn: deform });
  const hood = new THREE.Group(); hood.name = 'Hood';
  hood.position.copy(HOOD_HINGE);
  for (const g of hoodGeo) { g.translate(-HOOD_HINGE.x, -HOOD_HINGE.y, 0); hood.add(new THREE.Mesh(g, m.paint)); }
  car.add(hood);
  const bay = engineBay(m);
  car.add(bay);

  // Para-brisa e vidro traseiro (base escura + vidro)
  const wsDir = V(-0.42, 0.40).normalize(), wsOut = V(0.40, 0.42).normalize();
  const rwDir = V(0.42, 0.37).normalize(), rwOut = V(-0.37, 0.42).normalize();
  const hwAt = (c, dir, v0, v1, ins) => (t) => CABIN_HW * tumble(c.y + dir.y * (v0 + (v1 - v0) * t)) - ins;
  const wsC = V(0.64, 1.06), rwC = V(-1.15, 1.06);
  for (const [mat, ins, off, vv] of [[m.chrome, 0.04, 0.003, [-0.29, 0.29]], [m.trim, 0.06, 0.005, [-0.27, 0.27]], [m.glass, 0.09, 0.009, [-0.25, 0.245]]]) {
    glass.add(decal(C, mat, { c: wsC, u: V(0, 0, 1), v: wsDir, out: wsOut, hu: hwAt(wsC, wsDir, vv[0], vv[1], ins), v0: vv[0], v1: vv[1], su: 10, sv: 4, off }));
  }
  for (const [mat, ins, off, vv] of [[m.chrome, 0.05, 0.003, [-0.28, 0.27]], [m.trim, 0.07, 0.005, [-0.26, 0.25]], [m.glass, 0.10, 0.009, [-0.235, 0.225]]]) {
    glass.add(decal(C, mat, { c: rwC, u: V(0, 0, 1), v: rwDir, out: rwOut, hu: hwAt(rwC, rwDir, vv[0], vv[1], ins), v0: vv[0], v1: vv[1], su: 10, sv: 4, off }));
  }

  // Faixa horizontal na lateral (frisos, borrachão), de x0 a x1 na altura y.
  const strip = (mat, x0, x1, y, h, side, off) => decal(B, mat, {
    c: V((x0 + x1) / 2, y), u: V(0, 1, 0), v: V(1, 0, 0), out: V(0, 0, side), hu: h, v0: -(x1 - x0) / 2, v1: (x1 - x0) / 2, su: 1, sv: 40, off });
  // Retângulo na frente (dir = 1) ou na traseira (dir = -1), centrado em (y, z).
  const face = (mat, dir, y, z, hw, hh, off = 0.004, su = 8, sv = 2) => decal(B, mat, {
    c: V(dir * 2.3, y, z), u: V(0, 0, 1), v: V(0, 1, 0), out: V(dir, 0, 0), hu: hw, v0: -hh, v1: hh, su, sv, off });

  for (const side of [1, -1]) {
    // Janelas laterais: contorno cromado + moldura preta (inclui coluna B) + 2 vidros
    // No lado do motorista a parte da frente (janela da porta) vai no grupo Door_FL
    const front = side !== DRIVER;
    body.add(sideShape(C, m.chrome, front ? [[0.72, 0.895], [0.395, 1.225], [-0.905, 1.225], [-1.22, 0.895]] : [[DOOR_X0, 0.895], [DOOR_X0, 1.225], [-0.905, 1.225], [-1.22, 0.895]], side, 0.003));
    body.add(sideShape(C, m.trim, front ? [[0.70, 0.905], [0.40, 1.215], [-0.90, 1.215], [-1.20, 0.905]] : [[DOOR_X0, 0.905], [DOOR_X0, 1.215], [-0.90, 1.215], [-1.20, 0.905]], side, 0.006));
    if (front) glass.add(sideShape(C, m.glass, [[0.66, 0.92], [0.39, 1.20], [-0.11, 1.20], [-0.11, 0.92]], side, 0.008));
    glass.add(sideShape(C, m.glass, [[-0.19, 0.92], [-0.19, 1.20], [-0.885, 1.20], [-1.16, 0.92]], side, 0.008));

    // Frisos das portas e maçanetas
    for (const [a, b] of [[[0.72, 0.30], [0.72, 0.87]], [[-0.13, 0.24], [-0.13, 0.87]], [[-0.86, 0.24], [-0.86, 0.62]], [[-0.86, 0.62], [-0.99, 0.76]], [[-0.99, 0.76], [-1.04, 0.87]], [[0.72, 0.24], [-0.86, 0.24]]]) {
      body.add(sideLine(B, m.seam, a, b, side));
    }
    for (const hx of front ? [0.25, -0.55] : [-0.55]) {
      body.add(decal(B, m.chrome, { c: V(hx, 0.78), u: V(1, 0, 0), v: V(0, 1, 0), out: V(0, 0, side), hu: 0.06, v0: -0.013, v1: 0.013, su: 2, sv: 1, off: 0.006 }));
    }
    // Borrachão preto com friso cromado em toda a lateral e soleira preta entre as rodas
    for (const [x0, x1] of front ? [[-2.05, 2.05]] : [[-2.05, DOOR_X0], [DOOR_X1, 2.05]]) {
      body.add(strip(m.trim, x0, x1, 0.69, 0.02, side, 0.005));
      body.add(strip(m.chrome, x0, x1, 0.712, 0.004, side, 0.006));
    }
    for (const [x0, x1] of front ? [[-0.72, 0.96]] : [[-0.72, DOOR_X0], [DOOR_X1, 0.96]]) body.add(strip(m.trim, x0, x1, 0.29, 0.035, side, 0.005));

    // Retrovisor preto, quadrado
    const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.09, 0.15, 2, 0.02), m.trim);
    mirror.position.set(0.49, 0.93, side * 0.80);
    const glassM = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.065), m.chrome);
    glassM.rotation.y = -Math.PI / 2; glassM.position.set(0.448, 0.93, side * 0.80);
    body.add(mirror, glassM);

    // Faróis retangulares grandes (moldura cromada + lente) e pisca na quina
    heads.add(face(m.chrome, 1, 0.59, side * 0.44, 0.16, 0.105, 0.004, 10, 3));
    heads.add(face(m.headlight, 1, 0.59, side * 0.44, 0.145, 0.09, 0.008, 10, 3));
    heads.add(decal(B, m.amber, { c: V(1.93, 0.55), u: V(1, 0, 0), v: V(0, 1, 0), out: V(0, 0, side), hu: 0.07, v0: -0.05, v1: 0.05, su: 4, sv: 2, off: 0.005 }));
    heads.add(decal(B, m.tailClear, { c: V(1.93, 0.64), u: V(1, 0, 0), v: V(0, 1, 0), out: V(0, 0, side), hu: 0.07, v0: -0.035, v1: 0.035, su: 4, sv: 2, off: 0.005 }));

    // Lanternas ao lado da placa: bloco vermelho com faixas âmbar e branca
    tails.add(face(m.chrome, -1, 0.588, side * 0.47, 0.205, 0.085));
    tails.add(face(m.tailRed, -1, 0.588, side * 0.47, 0.195, 0.075, 0.007));
    tails.add(face(m.amber, -1, 0.635, side * 0.47, 0.195, 0.02, 0.009));
    tails.add(face(m.tailClear, -1, 0.578, side * 0.47, 0.195, 0.018, 0.009));

    // Para-barro / caixa de roda escura
    for (const x of [WHEELS.front, WHEELS.rear]) {
      const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.325, 0.325, 0.40, 32, 1, true, -Math.PI / 2 - 0.25, Math.PI + 0.5).rotateX(-Math.PI / 2), m.liner);
      liner.position.set(x, WHEELS.y, side * 0.55);
      body.add(liner);
    }
  }

  // Frente: grade preta com contorno cromado e barras, emblema genérico
  body.add(face(m.chrome, 1, 0.60, 0, 0.275, 0.118, 0.004, 10, 2));
  body.add(face(m.trim, 1, 0.60, 0, 0.26, 0.105, 0.007, 10, 2));
  for (const y of [0.53, 0.575, 0.625, 0.67]) body.add(face(m.seam, 1, y, 0, 0.255, 0.004, 0.009, 10, 1));
  body.add(face(m.chrome, 1, 0.60, 0, 0.04, 0.03, 0.011, 4, 2));

  // Para-choques pretos grandes (frente e traseira) com friso cromado em cima
  for (const dir of [1, -1]) {
    const bumper = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.16, 1.53, 3, 0.04), m.trim);
    bumper.position.set(dir * 1.925, 0.40, 0);
    const lip = new THREE.Mesh(new RoundedBoxGeometry(0.40, 0.016, 1.50, 2, 0.006), m.chrome);
    lip.position.set(dir * 1.93, 0.475, 0);
    body.add(bumper, lip);
  }
  // Placas (Mercosul): na frente sobre o para-choque, atrás entre as lanternas
  const plate = (x, y, ry) => {
    const g = new THREE.Group(); g.position.set(x, y, 0); g.rotation.y = ry;
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.11), m.plate);
    const band = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.025), m.plateBand); band.position.set(0, 0.043, 0.001);
    g.add(pl, band); return g;
  };
  body.add(plate(2.152, 0.39, Math.PI / 2), plate(-2.085, 0.60, -Math.PI / 2));
  body.add(face(m.chrome, -1, 0.72, 0, 0.04, 0.012, 0.006, 2, 1)); // emblema genérico na tampa

  // Escapamento (saída traseira direita, abaixo do para-choque) e silencioso
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 16, 1, true).rotateZ(Math.PI / 2), m.exhaust);
  tip.material.side = THREE.DoubleSide; tip.position.set(-2.06, 0.25, 0.42);
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.3, 20).rotateZ(Math.PI / 2), m.exhaust);
  muffler.position.set(-1.80, 0.20, 0.40);
  body.add(tip, muffler);

  // Porta do motorista: painel, frisos, maçaneta e janela, montados sobre a superfície e presos na dobradiça
  const door = new THREE.Group(); door.name = 'Door_FL'; door.position.copy(DOOR_HINGE);
  const BC = [...B, ...C];
  const doorParts = [
    sideGrid(BC, m.paint, { y0: 0.25, y1: 0.87, xr: () => [DOOR_X0, DOOR_X1], side: DRIVER, off: 0.010, su: 12, sv: 16 }),
    sideGrid(BC, m.chrome, { y0: 0.87, y1: 1.225, xr: (y) => [DOOR_X0, aPillar(y) + 0.02], side: DRIVER, off: 0.0095, sv: 8 }),
    sideGrid(BC, m.trim, { y0: 0.87, y1: 1.215, xr: (y) => [DOOR_X0, aPillar(y)], side: DRIVER, off: 0.0105, sv: 8 }),
    sideGrid(BC, m.glass, { y0: 0.92, y1: 1.20, xr: (y) => [-0.11, aPillar(y) - 0.03], side: DRIVER, off: 0.012, sv: 8 }),
    sideGrid(BC, m.trim, { y0: 0.67, y1: 0.71, xr: () => [DOOR_X0, DOOR_X1], side: DRIVER, off: 0.012, sv: 2 }),
    sideGrid(BC, m.chrome, { y0: 0.708, y1: 0.716, xr: () => [DOOR_X0, DOOR_X1], side: DRIVER, off: 0.013, sv: 1 }),
    sideGrid(BC, m.trim, { y0: 0.255, y1: 0.325, xr: () => [DOOR_X0, DOOR_X1], side: DRIVER, off: 0.012, sv: 2 }),
    sideGrid(BC, m.chrome, { y0: 0.767, y1: 0.793, xr: () => [0.19, 0.31], side: DRIVER, off: 0.014, su: 2, sv: 1 }),
  ];
  const inner = new THREE.Mesh(new THREE.PlaneGeometry(DOOR_X1 - DOOR_X0, 0.60), m.dash); // forro (visto de dentro)
  if (DRIVER > 0) inner.rotation.y = Math.PI;
  inner.position.set((DOOR_X0 + DOOR_X1) / 2, 0.58, DRIVER * 0.715).sub(DOOR_HINGE);
  for (const part of doorParts) { part.geometry.translate(-DOOR_HINGE.x, -DOOR_HINGE.y, -DOOR_HINGE.z); door.add(part); }
  door.add(inner);
  car.add(door, interior(m));

  // Rodas
  car.add(
    wheel(m, 1, 'Wheel_FL', WHEELS.front), wheel(m, -1, 'Wheel_FR', WHEELS.front),
    wheel(m, 1, 'Wheel_RL', WHEELS.rear), wheel(m, -1, 'Wheel_RR', WHEELS.rear));

  // Sombra de contato
  const cv = document.createElement('canvas'); cv.width = cv.height = 128;
  const ctx = cv.getContext('2d'), grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 64);
  grad.addColorStop(0, 'rgba(0,0,0,0.75)'); grad.addColorStop(0.55, 'rgba(0,0,0,0.45)'); grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad; ctx.fillRect(0, 0, 128, 128);
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 2.6).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
  shadow.name = 'ContactShadow'; shadow.position.y = 0.002; shadow.renderOrder = -1;
  car.add(shadow);

  // Abre o capô (0 = fechado). O compartimento do motor só aparece com o capô aberto.
  const setHood = (angle) => { hood.rotation.z = angle; bay.visible = angle > 0.02; };
  const setDoor = (angle) => { door.rotation.y = DRIVER * angle; }; // ângulo positivo abre para fora
  return { car, setHood, setDoor };
}
