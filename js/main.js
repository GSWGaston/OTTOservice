/* ==========================================================
   Otto Service — configuração editável
   Troque os valores abaixo sem mexer no resto do código.
   Textos longos (serviços, avaliações, "sobre") ficam no index.html,
   marcados com comentários TODO.
   ========================================================== */

// Endpoint do formulário (Formspree: crie um form em formspree.io e cole a URL aqui).
// Enquanto tiver "SEU_ID", o formulário avisa que não está configurado e NÃO envia.
const FORM_ENDPOINT = 'https://formspree.io/f/SEU_ID';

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
  instagramUrl: 'https://www.instagram.com/SEU_PERFIL', // TODO
  facebookUrl: 'https://www.facebook.com/SUA_PAGINA',   // TODO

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

/* ---------- Formulário ---------- */
const form = $('#form-contato');
const formStatus = $('.form-status', form);

const rules = {
  nome: (v) => (v.trim().length >= 2 ? '' : 'Informe seu nome.'),
  telefone: (v) => {
    const d = v.replace(/\D/g, '');
    return d.length >= 10 && d.length <= 13 ? '' : 'Informe um telefone com DDD, ex.: (51) 99999-9999.';
  },
  servico: (v) => (v ? '' : 'Escolha um serviço.'),
  mensagem: (v) => (v.trim().length >= 5 ? '' : 'Conte um pouco sobre o que o carro precisa.'),
  email: (v) => (!v.trim() || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim()) ? '' : 'E-mail inválido. Deixe em branco se preferir.'),
};

function validateField(field) {
  const msg = rules[field.name](field.value);
  field.setAttribute('aria-invalid', msg ? 'true' : 'false');
  $(`#e-${field.name}`).textContent = msg;
  return !msg;
}

function showStatus(type, text) {
  formStatus.className = `form-status is-${type}`;
  formStatus.textContent = text;
  formStatus.hidden = false;
}

Object.keys(rules).forEach((name) => {
  const field = form.elements[name];
  field.addEventListener('blur', () => { if (field.value) validateField(field); });
  field.addEventListener('input', () => { if (field.getAttribute('aria-invalid') === 'true') validateField(field); });
});

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const fields = Object.keys(rules).map((n) => form.elements[n]);
  const invalid = fields.filter((f) => !validateField(f));
  if (invalid.length) {
    invalid[0].focus();
    showStatus('error', 'Confira os campos destacados.');
    return;
  }

  if (isPlaceholder(FORM_ENDPOINT)) {
    showStatus('error', 'O formulário ainda não está configurado e sua mensagem não foi enviada. Fale com a gente pelo WhatsApp (51) 98062-0795 ou pelo telefone (51) 3249-5911.');
    return;
  }

  const button = $('button[type="submit"]', form);
  button.disabled = true;
  button.textContent = 'Enviando…';
  try {
    const res = await fetch(FORM_ENDPOINT, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
    if (!res.ok) throw new Error(res.status);
    form.reset();
    fields.forEach((f) => f.removeAttribute('aria-invalid'));
    showStatus('ok', 'Pedido enviado! Vamos responder em breve, em horário comercial.');
  } catch {
    showStatus('error', 'Não foi possível enviar agora. Tente de novo ou chame no WhatsApp (51) 98062-0795.');
  } finally {
    button.disabled = false;
    button.textContent = 'Enviar pedido';
  }
});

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
