// Cena 3D: renderer, luz de ambiente, câmera com transições entre poses (js/cameraPoses.js).
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { buildCar } from './carModel.js';

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const DESIGN_ASPECT = 4 / 3; // poses pensadas para um palco 4:3; mais estreito = câmera recua

async function loadCar(cfg) {
  if (cfg.model) {
    try {
      const head = await fetch(cfg.model, { method: 'HEAD' });
      const type = head.headers.get('content-type') || '';
      if (head.ok && !type.includes('text/html')) {
        const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js');
        const gltf = await new GLTFLoader().loadAsync(cfg.model);
        const car = gltf.scene;
        car.rotation.y = cfg.modelRotationY || 0;
        // Ajusta para ~4,3 m de comprimento, centrado, apoiado no chão
        let box = new THREE.Box3().setFromObject(car), size = box.getSize(new THREE.Vector3());
        car.scale.setScalar(4.3 / Math.max(size.x, size.z));
        box = new THREE.Box3().setFromObject(car);
        const c = box.getCenter(new THREE.Vector3());
        car.position.set(-c.x, -box.min.y, -c.z);
        const wrap = new THREE.Group(); wrap.add(car);
        const hood = car.getObjectByName('Hood');
        const rest = hood ? hood.rotation.z : 0;
        return { car: wrap, setHood: (a) => { if (hood) hood.rotation.z = rest + a; } };
      }
    } catch (e) { /* sem modelo: usa o procedural */ }
  }
  return buildCar();
}

export async function createViewer(canvas, cfg, { reducedMotion = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 1.3);
  key.position.set(4, 7, 3);
  scene.add(key);

  const { car, setHood } = await loadCar(cfg);
  scene.add(car);

  const camera = new THREE.PerspectiveCamera(32, DESIGN_ASPECT, 0.1, 60);
  const controls = new OrbitControls(camera, canvas);
  Object.assign(controls, { enableZoom: false, enablePan: false, enableDamping: true, dampingFactor: 0.08, rotateSpeed: 0.6 });
  canvas.style.touchAction = 'pan-y'; // rolar a página no celular continua funcionando
  controls.autoRotateSpeed = cfg.autoRotateSpeed;

  let current = 'geral', tween = null, hood = 0, interacted = false, dirty = true;
  controls.addEventListener('start', () => { interacted = true; controls.autoRotate = false; });

  const sph = new THREE.Spherical();
  function poseVectors(name) {
    const p = cfg.poses[name] || cfg.poses.geral;
    const target = new THREE.Vector3(...p.target);
    const offset = new THREE.Vector3(...p.position).sub(target);
    offset.multiplyScalar(Math.max(1, DESIGN_ASPECT / camera.aspect));
    return { target, offset, fov: p.fov || 34, hood: p.hood ? cfg.hoodAngle : 0 };
  }

  function setLimits(name, offset) {
    sph.setFromVector3(offset);
    const d = cfg.drag;
    if (name === 'geral') {
      controls.minAzimuthAngle = -Infinity; controls.maxAzimuthAngle = Infinity;
      controls.minPolarAngle = 0.75; controls.maxPolarAngle = 1.5;
    } else {
      controls.minAzimuthAngle = sph.theta - d.azimuth; controls.maxAzimuthAngle = sph.theta + d.azimuth;
      controls.minPolarAngle = Math.max(0.05, sph.phi - d.polar); controls.maxPolarAngle = Math.min(1.55, sph.phi + d.polar);
    }
    controls.minDistance = sph.radius * (1 - d.distance); controls.maxDistance = sph.radius * (1 + d.distance);
    controls.autoRotate = name === 'geral' && !interacted && !reducedMotion;
  }

  function apply(target, offset, fov) {
    controls.target.copy(target);
    camera.position.copy(target).add(offset);
    camera.fov = fov; camera.updateProjectionMatrix();
    camera.lookAt(target);
  }

  function goTo(name, instant = false) {
    if (!cfg.poses[name]) name = 'geral';
    if (name !== 'geral') interacted = true;
    current = name;
    const to = poseVectors(name);
    if (controls._sphericalDelta) controls._sphericalDelta.set(0, 0, 0);
    if (instant || reducedMotion) {
      tween = null; hood = to.hood; setHood(hood);
      apply(to.target, to.offset, to.fov); setLimits(name, to.offset);
      controls.enabled = true; controls.update(); dirty = true;
      return;
    }
    const fromOff = camera.position.clone().sub(controls.target);
    const a = new THREE.Spherical().setFromVector3(fromOff), b = new THREE.Spherical().setFromVector3(to.offset);
    let dTheta = b.theta - a.theta; // caminho mais curto ao redor do carro
    if (dTheta > Math.PI) dTheta -= 2 * Math.PI; else if (dTheta < -Math.PI) dTheta += 2 * Math.PI;
    tween = { t0: performance.now(), a, b, dTheta, fromT: controls.target.clone(), to, fromFov: camera.fov, fromHood: hood };
    controls.enabled = false; controls.autoRotate = false;
  }

  function stepTween(now) {
    const k = Math.min(1, (now - tween.t0) / (cfg.duration * 1000)), e = ease(k), { a, b, to } = tween;
    sph.set(a.radius + (b.radius - a.radius) * e, a.phi + (b.phi - a.phi) * e, a.theta + tween.dTheta * e);
    const target = tween.fromT.clone().lerp(to.target, e);
    apply(target, new THREE.Vector3().setFromSpherical(sph), tween.fromFov + (to.fov - tween.fromFov) * e);
    hood = tween.fromHood + (to.hood - tween.fromHood) * e; setHood(hood);
    if (k >= 1) { tween = null; setLimits(current, to.offset); controls.enabled = true; controls.update(); }
  }

  function render(now = performance.now()) {
    if (tween) { stepTween(now); dirty = true; }
    else if (controls.update()) dirty = true;
    if (dirty) { renderer.render(scene, camera); dirty = false; }
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    if (!tween) goTo(current, true);
    dirty = true;
  }
  const ro = new ResizeObserver(resize); ro.observe(canvas);
  resize();
  goTo('geral', true);

  let active = false;
  return {
    goTo,
    render: () => { dirty = true; render(); },
    setActive(on) {
      if (on === active) return;
      active = on;
      renderer.setAnimationLoop(on ? render : null);
    },
    get pose() { return current; },
    scene, camera, car, renderer,
  };
}
