/* ---------- Idiomas (ES por defecto · EN · FR · EU en preparación) ----------
   Las traducciones están en assets/i18n.js. El idioma elegido se guarda en el
   navegador (localStorage) y se mantiene al pasar de una página a otra. */
const I18N = window.ZUGASTI_I18N || {};
const LANG_KEY = 'zugasti-lang';
const EU_MSG = 'Euskerazko web orria garapen prozesuan dago. Eskerrik asko';
let lang = 'es';
try { lang = localStorage.getItem(LANG_KEY) || 'es'; } catch (e) { /* sin localStorage */ }
if (!['es', 'en', 'fr'].includes(lang)) lang = 'es';
// Un enlace con ?lang=en o ?lang=fr abre la web directamente en ese idioma
const qsLang = new URLSearchParams(location.search).get('lang');
if (['es', 'en', 'fr'].includes(qsLang)) {
  lang = qsLang;
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* sin localStorage */ }
}

const tr = (es) => (lang !== 'es' && I18N[es] && I18N[es][lang]) || es;

(() => {
  if (lang === 'es') return;
  document.documentElement.lang = lang;
  const norm = (s) => s.replace(/\s+/g, ' ').trim();
  const UNIT_OK = new Set(['em', 'strong', 'span', 'br', 'i', 'b', 'small', 'sup', 'sub', 'u', 'abbr', 'cite', 'q', 'time']);
  const INLINE = new Set([...UNIT_OK, 'a', 'img']);
  const SKIP = new Set(['script', 'style', 'svg', 'noscript', 'iframe']);
  const inlineOnly = (el) => Array.from(el.querySelectorAll('*')).every((d) => UNIT_OK.has(d.localName));
  const pick = (key) => (I18N[key] && I18N[key][lang]) || null;

  const walk = (el) => {
    Array.from(el.childNodes).forEach((c) => {
      if (c.nodeType === 3) {
        const t = norm(c.nodeValue);
        const v = t && pick(t);
        if (v) {
          const lead = c.nodeValue.match(/^\s*/)[0];
          const trail = c.nodeValue.match(/\s*$/)[0];
          c.nodeValue = lead + v + trail;
        }
        return;
      }
      if (c.nodeType !== 1 || SKIP.has(c.localName)) return;
      const txt = norm(c.textContent);
      if (txt && !INLINE.has(c.localName) && inlineOnly(c)) {
        const v = pick(txt);
        if (v) c.innerHTML = v;
      } else {
        walk(c);
      }
    });
  };
  walk(document.body);

  document.querySelectorAll('[alt],[aria-label],[title]').forEach((el) => {
    ['alt', 'aria-label', 'title'].forEach((a) => {
      const val = el.getAttribute(a);
      const v = val && pick(norm(val));
      if (v) el.setAttribute(a, v);
    });
  });
  const tt = pick(norm(document.title));
  if (tt) document.title = tt;
})();

/* Selector de idioma, arriba a la derecha */
(() => {
  const header = document.querySelector('header.site');
  if (!header) return;
  const box = document.createElement('div');
  box.className = 'lang-switch';
  box.setAttribute('role', 'group');
  box.setAttribute('aria-label', tr('Idioma'));
  [['es', 'ES', 'Español'], ['en', 'EN', 'English'], ['fr', 'FR', 'Français'], ['eu', 'EU', 'Euskara']].forEach(([code, label, name]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.lang = code;
    b.title = name;
    if (code === lang) { b.classList.add('is-active'); b.setAttribute('aria-pressed', 'true'); }
    b.addEventListener('click', () => {
      if (code === 'eu') { showNote(); return; }
      if (code === lang) return;
      try { localStorage.setItem(LANG_KEY, code); } catch (e) { /* sin localStorage */ }
      location.reload();
    });
    box.appendChild(b);
  });
  const note = document.createElement('div');
  note.className = 'lang-note';
  note.lang = 'eu';
  note.setAttribute('role', 'status');
  note.textContent = EU_MSG;
  let timer;
  const showNote = () => {
    note.classList.add('show');
    clearTimeout(timer);
    timer = setTimeout(() => note.classList.remove('show'), 5000);
  };
  note.addEventListener('click', () => note.classList.remove('show'));
  const actions = header.querySelector('.header-actions');
  const toggle = header.querySelector('.nav-toggle');
  if (actions && toggle) actions.insertBefore(box, toggle); else header.appendChild(box);
  header.appendChild(note);
})();

const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

if (navToggle && navLinks) {
  navToggle.addEventListener('click', () => {
    navLinks.classList.toggle('open');
    navToggle.textContent = navLinks.classList.contains('open') ? tr('CERRAR') : 'MENU';
  });

  navLinks.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => {
      navLinks.classList.remove('open');
      navToggle.textContent = 'MENU';
    });
  });
}

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0, rootMargin: '0px 0px -10% 0px' });

  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));
}

/* ---------- Pestanas de categoria en Seleccion de obra ---------- */
(() => {
  const tabs = Array.from(document.querySelectorAll('.obra-tabs a'));
  const cats = Array.from(document.querySelectorAll('.obra-cat'));
  if (!tabs.length || !cats.length) return;

  const showOnly = (id) => {
    cats.forEach((el) => {
      el.hidden = !(id === 'todo' || el.id === id);
    });
  };

  const setActive = (link) => {
    tabs.forEach((a) => a.classList.remove('is-active'));
    if (link) link.classList.add('is-active');
  };

  const activate = (id, scroll) => {
    showOnly(id);
    const link = tabs.find((a) => a.dataset.cat === id);
    setActive(link);
    if (scroll) {
      const target = id === 'todo' ? document.querySelector('.obra-tabs') : document.getElementById(id);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  tabs.forEach((a) => {
    a.addEventListener('click', (e) => {
      e.preventDefault();
      const id = a.dataset.cat;
      activate(id, true);
      const hash = id === 'todo' ? location.pathname + location.search : '#' + id;
      history.replaceState(null, '', hash);
    });
  });

  const initial = location.hash ? location.hash.slice(1) : null;
  if (initial && document.getElementById(initial)) {
    activate(initial, false);
  } else {
    cats.forEach((el) => { el.hidden = true; });
  }
})();

/* ---------- Lightbox de galerias ---------- */
(() => {
  const shots = Array.from(document.querySelectorAll('.shot'));
  if (!shots.length) return;

  const box = document.createElement('div');
  box.className = 'lightbox';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', tr('Vista ampliada de la obra'));
  box.innerHTML =
    '<button class="lb-btn lb-close" aria-label="' + tr('Cerrar') + '">X</button>' +
    '<button class="lb-btn lb-prev" aria-label="' + tr('Anterior') + '">&#8592;</button>' +
    '<button class="lb-btn lb-next" aria-label="' + tr('Siguiente') + '">&#8594;</button>' +
    '<figure><img alt=""><figcaption></figcaption></figure>';
  document.body.appendChild(box);

  const lbImg = box.querySelector('img');
  const lbCap = box.querySelector('figcaption');
  const closeBtn = box.querySelector('.lb-close');
  let index = -1;

  const show = (i) => {
    index = (i + shots.length) % shots.length;
    const shot = shots[index];
    const img = shot.querySelector('img');
    const cap = shot.closest('figure') ? shot.closest('figure').querySelector('figcaption') : null;
    lbImg.src = img.getAttribute('src');
    lbImg.alt = img.getAttribute('alt') || '';
    lbCap.innerHTML = cap ? cap.innerHTML : '';
  };

  const open = (i) => {
    show(i);
    box.classList.add('open');
    document.body.style.overflow = 'hidden';
    closeBtn.focus();
  };

  const close = () => {
    box.classList.remove('open');
    document.body.style.overflow = '';
    lbImg.removeAttribute('src');
    if (index > -1) shots[index].focus();
  };

  shots.forEach((shot, i) => {
    shot.addEventListener('click', (e) => {
      e.preventDefault();
      open(i);
    });
  });

  closeBtn.addEventListener('click', close);
  box.querySelector('.lb-prev').addEventListener('click', () => show(index - 1));
  box.querySelector('.lb-next').addEventListener('click', () => show(index + 1));
  box.addEventListener('click', (e) => { if (e.target === box) close(); });

  document.addEventListener('keydown', (e) => {
    if (!box.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    else if (e.key === 'ArrowLeft') show(index - 1);
    else if (e.key === 'ArrowRight') show(index + 1);
  });
})();
