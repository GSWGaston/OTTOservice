// Carro procedural (sedã 4 portas, branco), baseado em refs/NOTAS.md.
// Eixos: x = frente (+), y = cima, z = lado esquerdo do carro (+). Unidade: metro. Chão em y = 0.
// Grupos nomeados: Body, Hood, Wheel_FL/FR/RL/RR, Glass, Headlights, Taillights, EngineBay.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const V = (x, y, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

export const WHEELS = { front: 1.25, rear: -1.215, y: 0.30, z: 0.73, r: 0.30 };
const ARCH_R = 0.40;
const HOOD_HINGE = V(0.86, 0.86);

/* ---------- materiais ---------- */
function materials() {
  return {
    paint: new THREE.MeshPhysicalMaterial({ color: 0xebebe6, roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 }),
    trim: new THREE.MeshStandardMaterial({ color: 0x0d0e10, roughness: 0.55 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x0a0e14, roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.55, depthWrite: false }),
    tire: new THREE.MeshStandardMaterial({ color: 0x151515, roughness: 0.92 }),
    rim: new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: 1, roughness: 0.28 }),
    rimDark: new THREE.MeshStandardMaterial({ color: 0x2a2c30, metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }),
    disc: new THREE.MeshStandardMaterial({ color: 0xa4a7ab, metalness: 0.4, roughness: 0.4 }),
    caliper: new THREE.MeshStandardMaterial({ color: 0x8e1b1f, metalness: 0.3, roughness: 0.45 }),
    liner: new THREE.MeshStandardMaterial({ color: 0x0a0a0b, roughness: 1, side: THREE.DoubleSide }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xe8eaee, metalness: 1, roughness: 0.12 }),
    headlight: new THREE.MeshPhysicalMaterial({ color: 0xdfe6ee, roughness: 0.08, metalness: 0.4, emissive: 0xfff4dc, emissiveIntensity: 0.55, clearcoat: 1 }),
    tailRed: new THREE.MeshPhysicalMaterial({ color: 0x8c0d12, roughness: 0.15, emissive: 0x5a0306, emissiveIntensity: 0.6, clearcoat: 1 }),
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
  };
}

/* ---------- geometria auxiliar ---------- */
// Arredonda os cantos da frente e da traseira vistos de cima.
function deform(geo) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i);
    const t = smooth(1.5, 2.17, Math.abs(x));
    const rel = Math.min(1, Math.abs(z) / 0.845);
    x -= Math.sign(x) * 0.22 * Math.pow(rel, 2.5) * t;
    z *= 1 - 0.04 * t;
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

// Polígono (x, y) projetado na lateral (side = +1 esquerda, -1 direita).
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

/* ---------- partes ---------- */
function bodyShape() {
  const s = new THREE.Shape(), a = Math.asin(0.09 / ARCH_R), dx = ARCH_R * Math.cos(a);
  s.moveTo(-2.00, 0.21);
  for (const cx of [WHEELS.rear, WHEELS.front]) {
    s.lineTo(cx - dx, 0.21);
    s.absarc(cx, WHEELS.y, ARCH_R, Math.PI + a, -a, true);
  }
  s.lineTo(1.98, 0.21);
  s.quadraticCurveTo(2.11, 0.22, 2.11, 0.36);
  s.lineTo(2.11, 0.50);
  s.quadraticCurveTo(2.10, 0.62, 2.03, 0.665);
  s.lineTo(0.84, 0.825);
  s.lineTo(0.80, 0.855);
  s.lineTo(-1.36, 0.885);
  s.quadraticCurveTo(-1.42, 0.90, -1.50, 0.915);
  s.quadraticCurveTo(-1.95, 0.94, -2.06, 0.90);
  s.quadraticCurveTo(-2.12, 0.86, -2.12, 0.74);
  s.lineTo(-2.13, 0.40);
  s.quadraticCurveTo(-2.12, 0.22, -2.00, 0.21);
  return s;
}

const CABIN_HW = 0.73; // meia largura da cabine na base
const tumble = (y) => 1 - 0.16 * Math.min(1, Math.max(0, (y - 0.9) / 0.48));
function cabinShape() {
  const s = new THREE.Shape();
  s.moveTo(0.74, 0.82);
  s.lineTo(-0.02, 1.30);
  s.quadraticCurveTo(-0.10, 1.335, -0.30, 1.335);
  s.lineTo(-0.70, 1.335);
  s.quadraticCurveTo(-0.88, 1.33, -0.95, 1.27);
  s.lineTo(-1.38, 0.86);
  s.lineTo(-1.30, 0.80);
  s.lineTo(0.70, 0.78);
  return s;
}

function wheel(m, side, name, x) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, WHEELS.y, side * WHEELS.z);

  const prof = [[0.19, -0.095], [0.27, -0.097], [0.293, -0.088], [0.30, -0.055], [0.30, 0.055], [0.293, 0.088], [0.27, 0.097], [0.19, 0.095]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const tire = new THREE.Mesh(new THREE.LatheGeometry(prof, 48).rotateX(Math.PI / 2), m.tire);

  const disc = new THREE.Shape(); disc.absarc(0, 0, 0.178, 0, Math.PI * 2, false);
  for (let k = 0; k < 5; k++) {
    const a0 = k * (Math.PI * 2 / 5) + 0.27, a1 = a0 + 0.72, hole = new THREE.Path();
    hole.absarc(0, 0, 0.152, a0, a1, false);
    hole.absarc(0, 0, 0.068, a1 - 0.08, a0 + 0.08, true);
    disc.holes.push(hole);
  }
  const rimGeo = new THREE.ExtrudeGeometry(disc, { depth: 0.02, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 20 });
  const rim = new THREE.Mesh(rimGeo, m.rim); rim.position.z = 0.055;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.03, 24).rotateX(Math.PI / 2), m.rim); cap.position.z = 0.085;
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
  const cx = 1.42, slope = 0.1345;
  g.position.set(cx, 0.865 - (cx - 0.88) * slope + 0.006, 0);
  g.rotation.z = -Math.atan(slope);

  const s = new THREE.Shape(), L = 0.50, W = 0.66, r = 0.18;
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
    box(0.22, 0.16, 0.16, m.black, -0.30, 0.08, -0.46),       // bateria
    cyl(0.016, 0.02, m.red, -0.36, 0.17, -0.42),              // polo +
    cyl(0.016, 0.02, m.black, -0.24, 0.17, -0.42),            // polo -
    cyl(0.055, 0.10, m.milky, 0.30, 0.05, -0.50),             // reservatório
    box(0.05, 0.04, 1.10, m.engine, 0.45, 0.02, 0));          // travessa do radiador
  g.visible = false;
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
  const bodyMeshes = extrude(bodyShape(), 1.61, 0.04, { steps: 14, curve: 10, fn: deform }).map((g) => new THREE.Mesh(g, m.paint));
  const cabinMeshes = extrude(cabinShape(), CABIN_HW * 2 - 0.10, 0.05, {
    steps: 6, curve: 8,
    fn: (geo) => { const p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) * tumble(p.getY(i))); },
  }).map((g) => new THREE.Mesh(g, m.paint));
  body.add(...bodyMeshes, ...cabinMeshes);
  car.add(body, glass, heads, tails);
  car.updateMatrixWorld(true);
  const B = bodyMeshes, C = cabinMeshes;

  // Capô (articulado na base do para-brisa)
  const hoodShape = new THREE.Shape([V(0.86, 0.835), V(2.05, 0.676), V(2.05, 0.70), V(0.86, 0.86)].map((p) => new THREE.Vector2(p.x, p.y)));
  const hoodGeo = extrude(hoodShape, 1.46, 0.02, { steps: 12, curve: 2, bevelSegs: 2, fn: deform });
  const hood = new THREE.Group(); hood.name = 'Hood';
  hood.position.copy(HOOD_HINGE);
  for (const g of hoodGeo) { g.translate(-HOOD_HINGE.x, -HOOD_HINGE.y, 0); hood.add(new THREE.Mesh(g, m.paint)); }
  car.add(hood);
  const bay = engineBay(m);
  car.add(bay);

  // Para-brisa e vidro traseiro (base escura + vidro)
  const wsDir = V(-0.76, 0.48).normalize(), wsOut = V(0.48, 0.76).normalize();
  const rwDir = V(0.43, 0.41).normalize(), rwOut = V(-0.41, 0.43).normalize();
  const hwAt = (c, dir, v0, v1, ins) => (t) => CABIN_HW * tumble(c.y + dir.y * (v0 + (v1 - v0) * t)) - ins;
  const wsC = V(0.36, 1.06), rwC = V(-1.165, 1.065);
  for (const [mat, ins, off, vv] of [[m.trim, 0.06, 0.004, [-0.42, 0.42]], [m.glass, 0.10, 0.009, [-0.40, 0.37]]]) {
    glass.add(decal(C, mat, { c: wsC, u: V(0, 0, 1), v: wsDir, out: wsOut, hu: hwAt(wsC, wsDir, vv[0], vv[1], ins), v0: vv[0], v1: vv[1], su: 10, sv: 4, off }));
  }
  for (const [mat, ins, off, vv] of [[m.trim, 0.08, 0.004, [-0.27, 0.26]], [m.glass, 0.12, 0.009, [-0.24, 0.23]]]) {
    glass.add(decal(C, mat, { c: rwC, u: V(0, 0, 1), v: rwDir, out: rwOut, hu: hwAt(rwC, rwDir, vv[0], vv[1], ins), v0: vv[0], v1: vv[1], su: 10, sv: 4, off }));
  }

  for (const side of [1, -1]) {
    // Janelas laterais: moldura preta (inclui coluna B) + 2 vidros
    glass.add(sideShape(C, m.trim, [[0.466, 0.955], [-0.05, 1.28], [-0.82, 1.28], [-1.12, 0.955]], side, 0.004));
    glass.add(sideShape(C, m.glass, [[0.44, 0.967], [-0.045, 1.267], [-0.265, 1.267], [-0.265, 0.967]], side, 0.008));
    glass.add(sideShape(C, m.glass, [[-0.335, 0.967], [-0.335, 1.267], [-0.815, 1.267], [-1.095, 0.967]], side, 0.008));

    // Frisos das portas e maçanetas
    for (const [a, b] of [[[0.72, 0.30], [0.72, 0.925]], [[-0.30, 0.24], [-0.30, 0.925]], [[-0.80, 0.24], [-0.80, 0.62]], [[-0.80, 0.62], [-1.0, 0.80]], [[-1.0, 0.80], [-1.06, 0.925]], [[0.72, 0.24], [-0.80, 0.24]]]) {
      body.add(sideLine(B, m.seam, a, b, side));
    }
    for (const hx of [0.36, -0.62]) {
      body.add(decal(B, m.handle, { c: V(hx, 0.835), u: V(1, 0, 0), v: V(0, 1, 0), out: V(0, 0, side), hu: 0.06, v0: -0.014, v1: 0.014, su: 2, sv: 1, off: 0.006 }));
    }

    // Retrovisor
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), m.paint);
    mirror.scale.set(0.05, 0.065, 0.12); mirror.position.set(0.50, 1.0, side * 0.80);
    const glassM = new THREE.Mesh(new THREE.CircleGeometry(1, 20), m.trim);
    glassM.scale.set(0.05, 0.045, 1); glassM.rotation.y = -Math.PI / 2; glassM.position.set(0.432, 1.0, side * 0.80);
    body.add(mirror, glassM);

    // Faróis (lente + refletor cromado) e lanternas (vermelho + faixa clara)
    heads.add(decal(B, m.chrome, { c: V(2.2, 0.60, side * 0.57), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: 0.235, v0: -0.058, v1: 0.058, su: 12, sv: 3, off: 0.004 }));
    heads.add(decal(B, m.headlight, { c: V(2.2, 0.60, side * 0.57), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: 0.22, v0: -0.048, v1: 0.048, su: 12, sv: 3, off: 0.008 }));
    tails.add(decal(B, m.tailRed, { c: V(-2.3, 0.75, side * 0.56), u: V(0, 0, 1), v: V(0, 1, 0), out: V(-1, 0, 0), hu: 0.26, v0: -0.08, v1: 0.08, su: 12, sv: 4, off: 0.004 }));
    tails.add(decal(B, m.tailClear, { c: V(-2.3, 0.73, side * 0.56), u: V(0, 0, 1), v: V(0, 1, 0), out: V(-1, 0, 0), hu: 0.25, v0: -0.014, v1: 0.014, su: 12, sv: 1, off: 0.008 }));

    // Para-barro / caixa de roda escura
    for (const x of [WHEELS.front, WHEELS.rear]) {
      const liner = new THREE.Mesh(new THREE.CylinderGeometry(0.355, 0.355, 0.48, 32, 1, true, -Math.PI / 2 - 0.25, Math.PI + 0.5).rotateX(-Math.PI / 2), m.liner);
      liner.position.set(x, WHEELS.y, side * 0.60);
      body.add(liner);
    }
  }

  // Frente: grade, friso cromado, emblema genérico, tomada de ar, placa
  body.add(decal(B, m.trim, { c: V(2.3, 0.597), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: 0.30, v0: -0.042, v1: 0.042, su: 10, sv: 2 }));
  for (const y of [0.578, 0.597, 0.616]) body.add(decal(B, m.seam, { c: V(2.3, y), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: 0.29, v0: -0.003, v1: 0.003, su: 10, sv: 1, off: 0.007 }));
  body.add(decal(B, m.chrome, { c: V(2.3, 0.645), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: 0.30, v0: -0.006, v1: 0.006, su: 10, sv: 1, off: 0.006 }));
  body.add(decal(B, m.chrome, { c: V(2.3, 0.597), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: (t) => 0.045 * Math.sqrt(Math.max(0.05, 1 - (2 * t - 1) ** 2)), v0: -0.03, v1: 0.03, su: 2, sv: 6, off: 0.010 }));
  body.add(decal(B, m.trim, { c: V(2.3, 0.29), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: 0.56, v0: -0.04, v1: 0.04, su: 14, sv: 2 }));
  body.add(decal(B, m.trim, { c: V(2.3, 0.42), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: 0.215, v0: -0.078, v1: 0.078, su: 4, sv: 2, off: 0.004 }));
  body.add(decal(B, m.seam, { c: V(2.3, 0.515), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: 0.80, v0: -0.003, v1: 0.003, su: 16, sv: 1, off: 0.003 }));
  body.add(decal(B, m.plate, { c: V(2.3, 0.42), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: 0.20, v0: -0.065, v1: 0.065, su: 4, sv: 2, off: 0.007 }));
  body.add(decal(B, m.plateBand, { c: V(2.3, 0.472), u: V(0, 0, 1), v: V(0, 1, 0), out: V(1, 0, 0), hu: 0.20, v0: -0.013, v1: 0.013, su: 4, sv: 1, off: 0.009 }));

  // Traseira: placa entre as lanternas e emblema
  body.add(decal(B, m.trim, { c: V(-2.3, 0.74), u: V(0, 0, 1), v: V(0, 1, 0), out: V(-1, 0, 0), hu: 0.215, v0: -0.078, v1: 0.078, su: 4, sv: 2, off: 0.004 }));
  body.add(decal(B, m.seam, { c: V(-2.3, 0.62), u: V(0, 0, 1), v: V(0, 1, 0), out: V(-1, 0, 0), hu: 0.80, v0: -0.003, v1: 0.003, su: 16, sv: 1, off: 0.003 }));
  body.add(decal(B, m.plate, { c: V(-2.3, 0.74), u: V(0, 0, 1), v: V(0, 1, 0), out: V(-1, 0, 0), hu: 0.20, v0: -0.065, v1: 0.065, su: 4, sv: 2, off: 0.007 }));
  body.add(decal(B, m.plateBand, { c: V(-2.3, 0.792), u: V(0, 0, 1), v: V(0, 1, 0), out: V(-1, 0, 0), hu: 0.20, v0: -0.013, v1: 0.013, su: 4, sv: 1, off: 0.009 }));
  body.add(decal(B, m.chrome, { c: V(-2.3, 0.86), u: V(0, 0, 1), v: V(0, 1, 0), out: V(-1, 0, 0), hu: (t) => 0.045 * Math.sqrt(Math.max(0.05, 1 - (2 * t - 1) ** 2)), v0: -0.028, v1: 0.028, su: 2, sv: 6, off: 0.006 }));

  // Escapamento (saída traseira esquerda) e silencioso
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 16, 1, true).rotateZ(Math.PI / 2), m.exhaust);
  tip.material.side = THREE.DoubleSide; tip.position.set(-2.05, 0.19, 0.42);
  const muffler = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.3, 20).rotateZ(Math.PI / 2), m.exhaust);
  muffler.position.set(-1.84, 0.19, 0.40);
  body.add(tip, muffler);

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
  return { car, setHood };
}
