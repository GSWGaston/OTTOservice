// Seção "Escolha o serviço": lista (HTML puro) + carro 3D carregado só quando a seção chega perto da tela.
import cfg from './cameraPoses.js';

const root = document.getElementById('servicos-3d');
if (root) init();

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch (e) { return false; }
}

function init() {
  const stage = root.querySelector('.car3d-stage');
  const buttons = [...root.querySelectorAll('.car3d-btn')];
  const panels = [...root.querySelectorAll('.car3d-card')];
  const reset = root.querySelector('.car3d-reset');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let viewer = null, loading = false, visible = false, pose = 'geral';

  function select(name) {
    pose = name;
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.pose === name)));
    panels.forEach((p) => { p.hidden = p.dataset.panel !== name; });
    reset.hidden = name === 'geral';
    root.classList.toggle('is-posed', name !== 'geral');
    if (viewer) viewer.goTo(name);
  }

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-pose]');
    if (!b) return;
    select(b.dataset.pose === pose && b !== reset ? 'geral' : b.dataset.pose); // clicar de novo volta à visão geral
  });

  async function load() {
    loading = true;
    let canvas;
    try {
      if (!webglAvailable()) throw new Error('WebGL indisponível');
      const { createViewer } = await import('./carViewer.js');
      canvas = document.createElement('canvas');
      canvas.className = 'car3d-canvas';
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', 'Carro em 3D. Escolha um serviço na lista para ver a parte correspondente.');
      stage.prepend(canvas);
      viewer = await createViewer(canvas, cfg, { reducedMotion: reduced });
      viewer.goTo(pose, true);
      root.classList.add('is-3d');
      viewer.setActive(visible);
    } catch (err) {
      if (canvas) canvas.remove();
      viewer = null;
      root.classList.add('is-fallback'); // fica a imagem estática; a lista e os cards continuam funcionando
    }
  }

  new IntersectionObserver((entries) => {
    visible = entries[entries.length - 1].isIntersecting;
    if (visible && !loading) load();
    if (viewer) viewer.setActive(visible); // fora da tela: para de renderizar
  }, { rootMargin: '200px 0px' }).observe(stage);

  if (document.documentElement.classList.contains('is-dev')) {
    window.__car3d = { get viewer() { return viewer; }, select, load };
  }
}
