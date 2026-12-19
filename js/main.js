/* ==========================================================
   Otto Service — configuração editável
   Troque os valores abaixo sem mexer no resto do código.
   Textos longos (serviços, avaliações, "sobre") ficam no index.html,
   marcados com comentários TODO.
   ========================================================== */

// Link "Deixar uma avaliação" (Google Perfil da Empresa > "Pedir avaliações").
// Enquanto tiver "SEU_", o botão usa a busca do Google Maps como fallback.
const GOOGLE_WRITE_REVIEW_URL = 'https://g.page/r/SEU_CODIGO/review';

const CONFIG = {
  whatsapp: '5551980620795',
  whatsappMessage: 'Olá! Gostaria de pedir um orçamento na Otto Service.',
  whatsappServiceMessage: 'Olá! Gostaria de pedir um orçamento de {servico} na Otto Service.',

  foundedYear: 1985,          // TODO: confirmar ano de fundação com o cliente
  googleRating: '4,8',        // TODO: nota real do Google
  googleReviewCount: '000',   // TODO: quantidade real de avaliações

  googleReviewsUrl: 'https://www.google.com/maps/search/?api=1&query=Otto+Service+Av.+Otto+Niemeyer+2068+Porto+Alegre',
  googleWriteReviewUrl: GOOGLE_WRITE_REVIEW_URL,
  instagramUrl: 'https://www.instagram.com/ottoservice2068/',
  facebookUrl: 'https://www.facebook.com/share/1Co1Ls3T2d/',

  // Horário de funcionamento (0 = domingo ... 6 = sábado), horário de Brasília
  hours: {
    1: ['08:00', '18:30'],
    2: ['08:00', '18:30'],
    3: ['08:00', '18:30'],
    4: ['08:00', '18:30'],
    5: ['08:00', '18:30'],
    6: ['08:00', '13:00'],
  },
};

/* ==========================================================
   Daqui para baixo: comportamento da página
   ========================================================== */
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const isPlaceholder = (url) => !url || url.includes('SEU_') || url.includes('SUA_');

// Modo desenvolvimento: destaca dados provisórios (localhost, arquivo local ou ?dev)
if (['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname) || /[?&]dev\b/.test(location.search)) {
  document.documentElement.classList.add('is-dev');
}

/* ---------- Horário de Brasília ---------- */
function nowInSaoPaulo() {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'America/Sao_Paulo', weekday: 'short', hour: '2-digit', minute: '2-digit', year: 'numeric', hourCycle: 'h23',
    }).formatToParts(new Date()).map((p) => [p.type, p.value])
  );
  const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(parts.weekday);
  return { day, minutes: Number(parts.hour) * 60 + Number(parts.minute), year: Number(parts.year) };
}
const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const fmtHour = (hhmm) => hhmm.replace(':00', 'h').replace(':', 'h');

function isOpen(hours, day, minutes) {
  const slot = hours[day];
  return !!slot && minutes >= toMin(slot[0]) && minutes < toMin(slot[1]);
}
// auto-teste rápido (só aparece no console se quebrar)
console.assert(isOpen(CONFIG.hours, 1, 480) && !isOpen(CONFIG.hours, 1, 1110) && !isOpen(CONFIG.hours, 0, 600) && isOpen(CONFIG.hours, 6, 779), 'isOpen falhou');

/* ---------- Preenche dados do CONFIG ---------- */
const sp = nowInSaoPaulo();
$$('[data-founded]').forEach((el) => { el.textContent = CONFIG.foundedYear; });
$$('[data-years]').forEach((el) => { el.textContent = sp.year - CONFIG.foundedYear; });
$$('[data-year]').forEach((el) => { el.textContent = sp.year; });
$$('[data-rating]').forEach((el) => { el.textContent = CONFIG.googleRating; });
$$('[data-review-count]').forEach((el) => { el.textContent = CONFIG.googleReviewCount; });
$$('[data-link]').forEach((el) => {
  const url = CONFIG[el.dataset.link];
  if (!isPlaceholder(url)) el.href = url;
});

/* ---------- Links de WhatsApp ---------- */
const waLink = (servico) => {
  const msg = servico ? CONFIG.whatsappServiceMessage.replace('{servico}', servico) : CONFIG.whatsappMessage;
  return `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg)}`;
};
$$('[data-wa]').forEach((el) => { el.href = waLink(el.dataset.wa); });

/* ---------- Aberto agora ---------- */
const status = $('[data-open-status]');
if (status) {
  const open = isOpen(CONFIG.hours, sp.day, sp.minutes);
  status.textContent = open ? `Aberto agora · fecha às ${fmtHour(CONFIG.hours[sp.day][1])}` : 'Fechado agora';
  status.classList.add(open ? 'is-open' : 'is-closed');
  status.hidden = false;
}

/* ---------- Menu mobile ---------- */
const toggle = $('.nav-toggle');
const nav = $('#menu');
const setMenu = (open) => {
  toggle.setAttribute('aria-expanded', String(open));
  toggle.querySelector('.sr-only').textContent = open ? 'Fechar menu' : 'Abrir menu';
  nav.classList.toggle('is-open', open);
};
toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
$$('a', nav).forEach((a) => a.addEventListener('click', () => setMenu(false)));
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); toggle.focus(); }
});

/* ---------- WhatsApp flutuante (aparece depois do hero) ---------- */
const waFloat = $('.wa-float');
const hero = $('.hero');
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => waFloat.classList.toggle('is-visible', !entry.isIntersecting))
    .observe(hero);

  /* ---------- Animações ao rolar ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -10% 0px' });
  $$('.reveal').forEach((el) => io.observe(el));
} else {
  waFloat.classList.add('is-visible');
  $$('.reveal').forEach((el) => el.classList.add('is-in'));
}

/* ---------- Avaliações ao vivo do Google (função api/google-reviews.js na Vercel) ----------
   Sem a função configurada (ou em localhost), fica o conteúdo fixo do HTML. */
const MIN_STARS = 4;   // só mostra avaliações com esta nota ou mais
const MAX_REVIEWS = 4;

function starsHTML(n) {
  const on = '<svg aria-hidden="true"><use href="#i-star"/></svg>';
  const off = '<svg class="star-off" aria-hidden="true"><use href="#i-star"/></svg>';
  return on.repeat(n) + off.repeat(5 - n);
}

function applyGoogle(data) {
  if (!data) return;
  if (data.rating) {
    const r = data.rating.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    $$('[data-rating]').forEach((el) => { el.textContent = r; });
  }
  if (data.count) $$('[data-review-count]').forEach((el) => { el.textContent = data.count.toLocaleString('pt-BR'); });
  if (data.rating && data.count) $$('.stats [data-placeholder], .rating-summary').forEach((el) => el.removeAttribute('data-placeholder'));
  if (data.mapsUrl) $$('[data-link="googleReviewsUrl"]').forEach((el) => { el.href = data.mapsUrl; });
  if (data.writeReviewUrl) $$('[data-link="googleWriteReviewUrl"]').forEach((el) => { el.href = data.writeReviewUrl; });

  const list = (data.reviews || []).filter((v) => v.rating >= MIN_STARS && v.text.trim()).slice(0, MAX_REVIEWS);
  const grid = $('.reviews-grid');
  if (!list.length || !grid) return;

  grid.replaceChildren(...list.map((v) => {
    const li = document.createElement('li');
    li.className = 'review is-in';
    li.innerHTML = `<span class="stars" role="img" aria-label="${v.rating} de 5 estrelas">${starsHTML(v.rating)}</span><p></p><footer><strong></strong><time></time></footer>`;
    $('p', li).textContent = v.text; // textContent: texto do Google nunca vira HTML
    const name = $('strong', li);
    if (v.authorUrl) {
      const a = document.createElement('a');
      a.href = v.authorUrl; a.target = '_blank'; a.rel = 'noopener'; a.textContent = v.author;
      name.append(a);
    } else name.textContent = v.author;
    if (v.time) {
      const t = $('time', li);
      t.dateTime = v.time.slice(0, 10);
      t.textContent = new Date(v.time).toLocaleDateString('pt-BR', { month: 'short', year: 'numeric' }).replace(' de ', ' ');
    }
    return li;
  }));
  const note = document.createElement('p');
  note.className = 'reviews-source';
  note.textContent = 'Avaliações publicadas no Google';
  grid.after(note);
}

if (!document.documentElement.classList.contains('is-dev')) {
  fetch('/api/google-reviews')
    .then((r) => (r.status === 200 ? r.json() : null))
    .then(applyGoogle)
    .catch(() => {}); // falhou: mantém o conteúdo fixo
}

/* ---------- Vercel Web Analytics ----------
   Ative em Vercel > projeto > Analytics. Visitas funcionam no plano gratuito;
   os eventos de clique (WhatsApp / Ligar) só aparecem nos planos pagos. */
window.va = window.va || function () { (window.vaq = window.vaq || []).push(arguments); };
if (!document.documentElement.classList.contains('is-dev')) {
  const s = document.createElement('script');
  s.defer = true;
  s.src = '/_vercel/insights/script.js';
  document.head.append(s);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="https://wa.me"], a[href^="tel:"]');
  if (!a) return;
  const local = a.classList.contains('wa-float') ? 'flutuante'
    : (a.closest('section[id]') || {}).id || a.closest('header, footer')?.tagName.toLowerCase() || 'outro';
  const data = { local };
  if (a.dataset.wa) data.servico = a.dataset.wa;
  window.va('event', { name: a.href.startsWith('tel:') ? 'Ligar' : 'WhatsApp', data });
});

/* ---------- Animações leves ---------- */
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

// Dúvidas frequentes: abre/fecha deslizando a altura (sem JS ou com menos movimento, abre direto)
$$('.faq details').forEach((d) => {
  const summary = $('summary', d);
  const answer = $('p', d);
  summary.addEventListener('click', (e) => {
    if (reduceMotion.matches || !d.animate) return;
    e.preventDefault();
    if (d.dataset.animating) return;
    d.dataset.animating = '1';
    const closedH = summary.offsetHeight + (d.offsetHeight - d.clientHeight);
    const opening = !d.open;
    d.style.overflow = 'hidden';
    let anim;
    if (opening) {
      d.open = true;
      anim = d.animate({ height: [`${closedH}px`, `${d.offsetHeight}px`] }, { duration: 280, easing: 'ease-out' });
      answer.animate({ opacity: [0, 1], transform: ['translateY(-6px)', 'none'] }, { duration: 280, easing: 'ease-out' });
    } else {
      d.classList.add('is-closing');
      anim = d.animate({ height: [`${d.offsetHeight}px`, `${closedH}px`] }, { duration: 220, easing: 'ease-in' });
      answer.animate({ opacity: [1, 0] }, { duration: 180, fill: 'forwards' });
    }
    const done = () => {
      if (!opening) d.open = false;
      d.classList.remove('is-closing');
      d.style.overflow = '';
      delete d.dataset.animating;
      answer.getAnimations().forEach((a) => a.cancel());
    };
    anim.finished.catch(() => {}).then(done); // também libera se a animação for cancelada
  });
});

// Cards entram em sequência (até 4 por linha)
$$('.services-grid > .reveal, .reviews-grid > .reveal').forEach((el) => {
  const i = [...el.parentNode.children].indexOf(el) % 4;
  el.style.setProperty('--d', `${i * 0.08}s`);
});

/* ---------- Hero: última palavra do título troca sozinha (efeito de digitação) ---------- */
const rotator = $('.rotator');
if (rotator && !reduceMotion.matches) {
  const words = rotator.dataset.rotate.split(',');
  const h1 = rotator.closest('h1');
  h1.setAttribute('aria-label', h1.textContent); // leitor de tela ouve só a frase original
  rotator.classList.add('is-typing');
  let w = 0, txt = words[0], deleting = true;
  const tick = () => {
    if (deleting) {
      txt = txt.slice(0, -1);
      if (!txt) { deleting = false; w = (w + 1) % words.length; }
    } else {
      txt = words[w].slice(0, txt.length + 1);
      if (txt === words[w]) deleting = true;
    }
    rotator.textContent = txt;
    setTimeout(tick, deleting && txt === words[w] ? 2200 : deleting ? 45 : 90);
  };
  setTimeout(tick, 2500);
}
