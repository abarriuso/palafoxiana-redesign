// ============================================================
//  Biblioteca Palafoxiana — script.js (módulo ES)
//  Encapsulado en módulo: sin contaminación de window.
//  La lógica pura vive en ./src/logic.js (testeable con Vitest).
// ============================================================
import {
  resolveTheme,
  shouldShowCard,
  computeOverflow,
  wrapIndex,
  lookup,
  hasHtml,
  safeSetHTML,
  isHoneypotTriggered,
  computeScrollProgress,
  isScrolled,
  pickLanguage,
} from './src/logic.js';

/* ── Constantes (números mágicos nombrados) ──────────────── */
const SCROLL_HEADER_THRESHOLD = 60;   // px para encoger el header
const SUBMIT_SIM_DELAY        = 1200; // ms de la simulación de envío
const FEEDBACK_HIDE_MS        = 6000; // ms antes de ocultar el feedback

const PREFERS_REDUCED_MOTION =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const PREFERS_DARK =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-color-scheme: dark)').matches;

const STORAGE = {
  lang:  'palafoxiana.lang',
  theme: 'palafoxiana.theme',
};

/* Wrappers de localStorage a prueba de entornos sin almacenamiento
   (modo privado, cuota llena, navegadores restrictivos). */
function safeGet(key) {
  try { return localStorage.getItem(key); }
  catch (e) { console.warn('storage unavailable (get)', e); return null; }
}
function safeSet(key, val) {
  try { localStorage.setItem(key, val); }
  catch (e) { console.warn('storage unavailable (set)', e); }
}
function safeRemove(key) {
  try { localStorage.removeItem(key); }
  catch (e) { console.warn('storage unavailable (remove)', e); }
}

const translations = {
  es: {
    /* aviso */
    'notice.text':     'Rediseño conceptual con fines educativos. <strong>No es el sitio oficial</strong> de la Biblioteca Palafoxiana ni tiene relación con la institución.',
    'notice.official': 'Sitio oficial:',

    /* nav */
    'nav.home':              'Inicio',
    'nav.services':          'Visitar',
    'nav.services-visitors': 'Para visitantes',
    'nav.services-research': 'Investigadores ↗',
    'nav.history':           'Historia',
    'nav.history-library':   'Biblioteca',
    'nav.history-acervo':    'Colección',
    'nav.history-palafox':   'Juan de Palafox ↗',
    'nav.contact':           'Contacto',
    'nav.catalog':           'Catálogo ↗',
    'nav.events':            'Actividades ↗',
    'nav.books':             'Publicaciones',
    'nav.books-abeja':       'La Abeja Poblana ↗',
    'nav.books-gaceta':      'Gaceta Literaria ↗',
    'nav.books-digital':      'Digitalizaciones ↗',
    'nav.books-pubs':        'Publicaciones ↗',
    'nav.books-galleries':   'Galerías ↗',
    'nav.guide':             'Guía',
    'nav.guide-app':         'App ↗',

    /* hero */
    'hero.badge':    'UNESCO · Memoria del Mundo · 2005',
    'hero.title':    'Biblioteca<br>Palafoxiana',
    'hero.subtitle': 'La primera biblioteca pública de América',
    'hero.location': 'Puebla, México',

    /* visit */
    'visit.tag':              'Visitar',
    'visit.title':            'Antes de venir',
    'visit.hours':            'Horarios',
    'visit.hours-detail':     'De martes a domingo<br>de 10:00 a 18:00 h',
    'visit.hours-note':       'Los lunes está cerrada',
    'visit.location':         'Ubicación',
    'visit.location-detail':  '5 Oriente Núm. 5, 2º piso<br>Casa de Cultura, Centro, Puebla',
    'visit.location-link':    'Ver en el mapa →',
    'visit.admission':        'Entrada',
    'visit.admission-detail': '$40 MXN la entrada general<br>$20 MXN con credencial de estudiante',
    'visit.admission-note':   'Los martes la entrada es gratis',
    'visit.services':         'Servicios',
    'visit.services-detail':  'Visitas guiadas gratis<br>Audioguía y exposiciones',
    'visit.services-note':    'También hay una sala de exposiciones temporales',
    'visit.cta':              'Pedir una visita guiada',
    'visit.cta-note':         'No cuestan nada. Escríbenos y te confirmamos el día.',

    /* history */
    'history.tag':   'Historia',
    'history.title': 'Un obispo y sus cinco mil libros',
    'history.p1':    'En 1646, el obispo de Puebla <strong>Juan de Palafox y Mendoza</strong> regaló sus 5,000 libros al seminario con una condición: que pudiera consultarlos cualquiera que supiera leer. Así empezó la primera biblioteca pública de América.',
    'history.p2':    'La sala que se ve hoy es posterior. La mandó construir en 1773 el obispo <strong>Francisco Fabián y Fuero</strong>: mide <strong>43 metros de largo</strong> y tiene tres pisos de estantería de cedro y ayacahuite.',
    'history.p3':    'El fondo siguió creciendo y hoy pasa de los 45,000 volúmenes. En 1981 se declaró Monumento Histórico y en 2005 la UNESCO la incluyó en su registro Memoria del Mundo.',

    /* gallery */
    'gallery.tag':       'Galería',
    'gallery.title':     'La sala por dentro',
    'gallery.img1':      'Sala principal de la Biblioteca Palafoxiana',
    'gallery.img2':      'Anaqueles de la biblioteca',
    'gallery.img3':      'Detalle arquitectónico de la sala',
    'gallery.img4':      'Sala lateral de lectura',
    'gallery.img5':      'Volúmenes encuadernados en piel',
    'gallery.img6':      'Estanterías en tres niveles',

    /* collection */
    'collection.tag':       'Acervo',
    'collection.title':     'Qué hay en los estantes',
    'collection.lead':      'Libros impresos, manuscritos e impresos sueltos sobre 54 materias y en 14 idiomas. Entre ellos hay 9 incunables y más de 5,000 manuscritos.',
    'collection.show-more': 'Mostrar más',
    'collection.show-less': 'Mostrar menos',
    'collection.note':      'Esto es solo una muestra. El fondo completo va del derecho canónico a la química, y del náhuatl al árabe.',
    'tab.todos':            'Todos',
    'tab.incunable':        'Incunables',
    'tab.libros':           'Libros impresos',
    'badge.incunable':      'Incunable',
    'badge.teologia':       'Teología',
    'badge.ciencia':        'Ciencia',
    'badge.literatura':     'Literatura',

    /* fichas de libro */
    'book.chronicarum-author': 'Hartmann Schedel · imp. A. Koberger',
    'book.astronomia-author':  'Nicolás Copérnico · imp. W. Iansonius',
    'book.astronomia-alt':     'Portada de Astronomia Instaurata, de Copérnico, con el sello de la biblioteca',
    'book.principia-author':   'Isaac Newton · Ámsterdam',
    'book.principia-alt':      'Portada de los Principia de Newton, impresa en rojo y negro',
    'book.century-16':         's. XVI',
    'book.century-17':         's. XVII',

    /* contact + form */
    'contact.tag':                 'Contacto',
    'contact.title':               'Escríbenos',
    'contact.address-label':       'Dirección',
    'contact.street':              '5 Oriente Núm. 5, 2º piso',
    'contact.phone-label':         'Teléfonos',
    'contact.hours-label':         'Horarios',
    'contact.hours-detail':        'De martes a domingo<br>de 10:00 a 18:00 h',
    'contact.social-label':        'Síguenos',
    'contact.name-label':          'Nombre completo',
    'contact.name-placeholder':    'Tu nombre',
    'contact.email-label':         'Correo electrónico',
    'contact.email-placeholder':   'tu@correo.com',
    'contact.subject-label':       'Motivo de contacto',
    'contact.subject-placeholder': 'Selecciona un motivo',
    'contact.subject-visit':       'Información de visita',
    'contact.subject-guided':      'Reservar visita guiada',
    'contact.subject-research':    'Acceso para investigación',
    'contact.subject-press':       'Prensa y comunicación',
    'contact.subject-other':       'Otro asunto',
    'contact.message-label':       'Mensaje',
    'contact.message-placeholder': '¿En qué te podemos ayudar?',
    'contact.message-hint':        'Es una demo y este formulario no envía nada. Para escribir a la biblioteca, usa los datos de contacto.',
    'contact.name-error':          'Escribe tu nombre',
    'contact.email-error':         'Escribe un correo válido',
    'contact.subject-error':       'Selecciona un motivo',
    'contact.message-error':       'Escribe un mensaje de al menos 10 caracteres',
    'contact.submit':              'Enviar mensaje (demo)',
    'contact.submit-loading':      'Enviando…',
    'contact.privacy':             'Esta página es un rediseño sin servidor detrás. Lo que escribas aquí no se envía ni se guarda.',
    'contact.success':             'Es una demo, así que no se ha enviado nada. Para escribir a la biblioteca, usa los teléfonos o las redes.',
    'contact.error':               'Algo ha fallado (es un error simulado). Prueba otra vez o llama a la biblioteca.',

    /* footer */
    'footer.subtitle': 'Patrimonio UNESCO · Memoria del Mundo',
    'footer.col1':     'Visitar',
    'footer.col2':     'Acervo',
    'footer.col3':     'Contacto',
    'footer.credits':  'Rediseño conceptual con fines educativos',
  },

  en: {
    /* notice */
    'notice.text':     'Conceptual redesign for educational purposes. <strong>This is not the official site</strong> of the Biblioteca Palafoxiana and has no connection with the institution.',
    'notice.official': 'Official site:',

    /* nav */
    'nav.home':              'Home',
    'nav.services':          'Visit',
    'nav.services-visitors': 'For visitors',
    'nav.services-research': 'Researchers ↗',
    'nav.history':           'History',
    'nav.history-library':   'Library',
    'nav.history-acervo':    'Collection',
    'nav.history-palafox':   'Juan de Palafox ↗',
    'nav.contact':           'Contact',
    'nav.catalog':           'Catalogue ↗',
    'nav.events':            'Events ↗',
    'nav.books':             'Publications',
    'nav.books-abeja':       'La Abeja Poblana ↗',
    'nav.books-gaceta':      'Gaceta Literaria ↗',
    'nav.books-digital':     'Digitisations ↗',
    'nav.books-pubs':        'Publications ↗',
    'nav.books-galleries':   'Galleries ↗',
    'nav.guide':             'Guide',
    'nav.guide-app':         'App ↗',

    /* hero */
    'hero.badge':    'UNESCO · Memory of the World · 2005',
    'hero.title':    'Biblioteca<br>Palafoxiana',
    'hero.subtitle': 'The first public library in the Americas',
    'hero.location': 'Puebla, Mexico',

    /* visit */
    'visit.tag':              'Visit',
    'visit.title':            'Before you go',
    'visit.hours':            'Hours',
    'visit.hours-detail':     'Tuesday to Sunday<br>10 am to 6 pm',
    'visit.hours-note':       'Closed on Mondays',
    'visit.location':         'Location',
    'visit.location-detail':  '5 Oriente Núm. 5, 2nd floor<br>Casa de Cultura, Centro, Puebla',
    'visit.location-link':    'Open in Maps →',
    'visit.admission':        'Admission',
    'visit.admission-detail': '$40 MXN general<br>$20 MXN with a student ID',
    'visit.admission-note':   'Free on Tuesdays',
    'visit.services':         'Services',
    'visit.services-detail':  'Free guided tours<br>Audio guide and exhibitions',
    'visit.services-note':    'There is also a temporary exhibition room',
    'visit.cta':              'Book a guided tour',
    'visit.cta-note':         "They're free. Write to us and we'll confirm a date.",

    /* history */
    'history.tag':   'History',
    'history.title': 'A bishop and his five thousand books',
    'history.p1':    'In 1646 <strong>Juan de Palafox y Mendoza</strong>, Bishop of Puebla, gave his 5,000 books to the seminary on one condition: anyone who could read was allowed to use them. That was the start of the first public library in the Americas.',
    'history.p2':    'The hall you see today came later. Bishop <strong>Francisco Fabián y Fuero</strong> had it built in 1773. It is <strong>43 metres long</strong>, with three tiers of cedar and ayacahuite shelving.',
    'history.p3':    'The collection kept growing and now holds more than 45,000 volumes. It was declared a Historic Monument in 1981, and in 2005 UNESCO added it to its Memory of the World register.',

    /* gallery */
    'gallery.tag':       'Gallery',
    'gallery.title':     'Inside the hall',
    'gallery.img1':      'Main hall of the Biblioteca Palafoxiana',
    'gallery.img2':      'Library shelves',
    'gallery.img3':      'Architectural detail of the hall',
    'gallery.img4':      'Side reading room',
    'gallery.img5':      'Leather-bound volumes',
    'gallery.img6':      'Shelving on three levels',

    /* collection */
    'collection.tag':       'Collection',
    'collection.title':     "What's on the shelves",
    'collection.lead':      'Printed books, manuscripts and broadsides covering 54 subjects in 14 languages. Among them are 9 incunabula and more than 5,000 manuscripts.',
    'collection.show-more': 'Show more',
    'collection.show-less': 'Show less',
    'collection.note':      'This is just a sample. The full collection runs from canon law to chemistry, and from Nahuatl to Arabic.',
    'tab.todos':            'All',
    'tab.incunable':        'Incunabula',
    'tab.libros':           'Printed books',
    'badge.incunable':      'Incunable',
    'badge.teologia':       'Theology',
    'badge.ciencia':        'Science',
    'badge.literatura':     'Literature',

    /* book cards */
    'book.chronicarum-author': 'Hartmann Schedel · printed by A. Koberger',
    'book.astronomia-author':  'Nicolaus Copernicus · printed by W. Iansonius',
    'book.astronomia-alt':     "Title page of Copernicus's Astronomia Instaurata, with the library's stamp",
    'book.principia-author':   'Isaac Newton · Amsterdam',
    'book.principia-alt':      "Title page of Newton's Principia, printed in red and black",
    'book.century-16':         '1500s',
    'book.century-17':         '1600s',

    /* contact + form */
    'contact.tag':                 'Contact',
    'contact.title':               'Write to us',
    'contact.address-label':       'Address',
    'contact.street':              '5 Oriente Núm. 5, 2nd floor',
    'contact.phone-label':         'Phone',
    'contact.hours-label':         'Hours',
    'contact.hours-detail':        'Tuesday to Sunday<br>10 am to 6 pm',
    'contact.social-label':        'Follow us',
    'contact.name-label':          'Full name',
    'contact.name-placeholder':    'Your name',
    'contact.email-label':         'Email address',
    'contact.email-placeholder':   'you@email.com',
    'contact.subject-label':       'Reason for contact',
    'contact.subject-placeholder': 'Select a reason',
    'contact.subject-visit':       'Visit information',
    'contact.subject-guided':      'Book a guided tour',
    'contact.subject-research':    'Research access',
    'contact.subject-press':       'Press & communications',
    'contact.subject-other':       'Other',
    'contact.message-label':       'Message',
    'contact.message-placeholder': 'How can we help?',
    'contact.message-hint':        'This is a demo and the form sends nothing. To reach the library, use the contact details.',
    'contact.name-error':          'Enter your name',
    'contact.email-error':         'Enter a valid email address',
    'contact.subject-error':       'Select a reason',
    'contact.message-error':       'Write a message of at least 10 characters',
    'contact.submit':              'Send message (demo)',
    'contact.submit-loading':      'Sending…',
    'contact.privacy':             'This redesign has no server behind it. Nothing you type here is sent or stored.',
    'contact.success':             "It's a demo, so nothing was sent. To reach the library, use the phone numbers or social links.",
    'contact.error':               'Something went wrong (a simulated error). Try again or call the library.',

    /* footer */
    'footer.subtitle': 'UNESCO Heritage · Memory of the World',
    'footer.col1':     'Visit',
    'footer.col2':     'Collection',
    'footer.col3':     'Contact',
    'footer.credits':  'Conceptual redesign for educational purposes',
  },
};

document.addEventListener('DOMContentLoaded', () => {
  initTheme();
  initLanguage();
  initLenis();
  initDropdowns();
  initMobileMenu();
  initSmoothScroll();
  initScrollFx();
  initCollectionTabs();
  initContactForm();
  initFooterYear();
  initLightbox();
});

/* ── Theme ───────────────────────────────────────────── */
function initTheme() {
  const toggle = document.getElementById('theme-toggle');
  if (!toggle) return;

  // Migrate legacy storage keys (primera versión del sitio)
  const legacyDark = safeGet('darkMode');
  const legacyLang = safeGet('lang');
  if (legacyDark !== null && safeGet(STORAGE.theme) === null) {
    safeSet(STORAGE.theme, legacyDark === 'true' ? 'dark' : 'light');
    safeRemove('darkMode');
  }
  if (legacyLang !== null && safeGet(STORAGE.lang) === null) {
    safeSet(STORAGE.lang, legacyLang);
    safeRemove('lang');
  }

  const stored = safeGet(STORAGE.theme);
  const isDark = resolveTheme(stored, PREFERS_DARK);

  applyTheme(isDark);
  toggle.checked = isDark;
  toggle.setAttribute('aria-checked', String(isDark));

  toggle.addEventListener('change', () => {
    applyTheme(toggle.checked);
    safeSet(STORAGE.theme, toggle.checked ? 'dark' : 'light');
    toggle.setAttribute('aria-checked', String(toggle.checked));
  });
}

function applyTheme(isDark) {
  const root = document.documentElement;
  // 1. Desactivamos transitions y ocultamos los 1px que viven en capas
  //    compositadas (header sticky, secciones con transform). Esas capas
  //    pueden tardar 1 frame en repintarse y mostrar el color stale del
  //    tema anterior — sin esto se ve una "línea blanca" bajo el header
  //    al pasar de claro a oscuro.
  root.classList.add('no-theme-transition', 'theme-swap');
  root.setAttribute('data-theme', isDark ? 'dark' : 'light');
  // Con toggle manual, la barra del navegador debe seguir la elección del
  // usuario y no la preferencia del SO. Quitamos el `media` de los metas
  // (que sólo servía para el primer paint sin JS) y fijamos el color activo
  // en todos ellos; si no, en un SO oscuro el meta dark seguiría ganando al
  // pasar a claro.
  const themeMetas = document.querySelectorAll('meta[name="theme-color"]');
  themeMetas.forEach(meta => {
    meta.removeAttribute('media');
    meta.setAttribute('content', isDark ? '#0e0d0b' : '#f3eee2');
  });
  // 2. Forzamos reflow y esperamos dos rAF para que el compositor tenga
  //    la textura nueva antes de restaurar los pseudo-elementos.
  void root.offsetHeight;
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      root.classList.remove('no-theme-transition', 'theme-swap');
    });
  });
}

/* ── Language ────────────────────────────────────────── */
let cachedLangBtns = null;
let cachedI18nEls = null;
let cachedI18nPlaceholderEls = null;
let cachedI18nAltEls = null;

function initLanguage() {
  const stored = pickLanguage(safeGet(STORAGE.lang), window.navigator.language);

  cachedLangBtns = Array.from(document.querySelectorAll('.lang-btn'));
  cachedLangBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      if (btn.dataset.lang !== document.documentElement.lang) {
        setLanguage(btn.dataset.lang);
      }
    });
  });

  setLanguage(stored);
}

function setLanguage(lang) {
  safeSet(STORAGE.lang, lang);
  document.documentElement.lang = lang;

  if (!cachedLangBtns) cachedLangBtns = Array.from(document.querySelectorAll('.lang-btn'));
  cachedLangBtns.forEach(btn => {
    const active = btn.dataset.lang === lang;
    btn.classList.toggle('active', active);
    btn.setAttribute('aria-pressed', String(active));
  });

  if (!cachedI18nEls) cachedI18nEls = Array.from(document.querySelectorAll('[data-i18n]'));
  if (!cachedI18nPlaceholderEls) cachedI18nPlaceholderEls = Array.from(document.querySelectorAll('[data-i18n-placeholder]'));
  if (!cachedI18nAltEls) cachedI18nAltEls = Array.from(document.querySelectorAll('[data-i18n-alt]'));

  cachedI18nEls.forEach(el => {
    const value = lookup(translations, lang, el.dataset.i18n);
    if (value === undefined) return;
    // Solo usamos innerHTML cuando la traducción contiene marcado
    // intencional (ej. <strong>). El resto va por textContent.
    if (hasHtml(value)) {
      safeSetHTML(el, value);
    } else {
      el.textContent = value;
    }
  });
  cachedI18nPlaceholderEls.forEach(el => {
    const value = lookup(translations, lang, el.dataset.i18nPlaceholder);
    if (value !== undefined) el.setAttribute('placeholder', value);
  });
  cachedI18nAltEls.forEach(el => {
    const value = lookup(translations, lang, el.dataset.i18nAlt);
    if (value !== undefined) el.setAttribute('alt', value);
  });

  document.dispatchEvent(new CustomEvent('languagechange', { detail: { lang } }));
}

/* ── Dropdowns (escritorio) ───────────────────────────── */
function initDropdowns() {
  const items = document.querySelectorAll('.has-dropdown');
  if (!items.length) return;

  items.forEach(item => {
    const toggle = item.querySelector('.dropdown-toggle');
    const dropdown = item.querySelector('.dropdown-menu');
    if (!toggle || !dropdown) return;

    toggle.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = item.classList.contains('open');

      /* cierra los demás dropdowns */
      items.forEach(other => {
        if (other !== item) {
          other.classList.remove('open');
          const otherToggle = other.querySelector('.dropdown-toggle');
          if (otherToggle) otherToggle.setAttribute('aria-expanded', 'false');
        }
      });

      /* abre o cierra este */
      if (isOpen) {
        item.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      } else {
        item.classList.add('open');
        toggle.setAttribute('aria-expanded', 'true');
      }
    });

    dropdown.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        item.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      });
    });
  });

  // Cierra al hacer click fuera
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.has-dropdown')) {
      items.forEach(item => {
        item.classList.remove('open');
        const toggle = item.querySelector('.dropdown-toggle');
        if (toggle) toggle.setAttribute('aria-expanded', 'false');
      });
    }
  });

  // Cierra con Escape
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    items.forEach(item => {
      item.classList.remove('open');
      const toggle = item.querySelector('.dropdown-toggle');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

/* ── Menú hamburguesa (móvil) ─────────────────────────── */
function initMobileMenu() {
  const toggle = document.querySelector('.menu-toggle');
  const nav    = document.querySelector('.main-nav');
  if (!toggle || !nav) return;

  const closeMenu = () => {
    nav.classList.remove('open');
    toggle.classList.remove('active');
    toggle.setAttribute('aria-expanded', 'false');
    document.body.style.overflow = '';
  };

  // El panel cuelga de la cabecera, que baja lo que mida el aviso superior:
  // su alto máximo es lo que queda de pantalla por debajo de ella.
  const header = document.querySelector('header');
  const fitMenu = () => {
    if (header) nav.style.setProperty('--menu-top', `${header.getBoundingClientRect().bottom}px`);
  };
  window.addEventListener('resize', fitMenu);

  const openMenu = () => {
    fitMenu();
    nav.classList.add('open');
    toggle.classList.add('active');
    toggle.setAttribute('aria-expanded', 'true');
    document.body.style.overflow = 'hidden';
  };

  toggle.addEventListener('click', (e) => {
    e.stopPropagation();
    if (nav.classList.contains('open')) {
      closeMenu();
    } else {
      openMenu();
    }
  });

  // Cerrar menú al hacer click en enlace
  nav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', closeMenu);
  });

  // Cerrar menú al hacer click fuera
  document.addEventListener('click', (e) => {
    if (nav.classList.contains('open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
      closeMenu();
    }
  });

  // Cerrar menú con ESC
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      closeMenu();
    }
  });
}

/* ── Lenis smooth scroll ──────────────────────────────── */
let lenis = null;
let lenisRafId = null;
let lenisRunning = false;
function initLenis() {
  if (PREFERS_REDUCED_MOTION) return;
  if (typeof window.Lenis !== 'function') return;

  lenis = new window.Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    smoothTouch: false,
    wheelMultiplier: 1,
    touchMultiplier: 1.4,
  });

  function raf(time) {
    lenis.raf(time);
    if (lenisRunning) lenisRafId = requestAnimationFrame(raf);
  }

  lenisRunning = true;
  lenisRafId = requestAnimationFrame(raf);

  // El bucle se detiene solo cuando el lightbox está abierto.
  const stopWhen = ['lightbox-open'];
  const observer = new MutationObserver(() => {
    const blocked = stopWhen.some(c => document.body.classList.contains(c));
    if (blocked) {
      lenisRunning = false;
      if (lenisRafId) { cancelAnimationFrame(lenisRafId); lenisRafId = null; }
      lenis.stop();
    } else if (!lenisRunning) {
      lenisRunning = true;
      lenis.start();
      lenisRafId = requestAnimationFrame(raf);
    }
  });
  observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });
}

/* ── Smooth scroll para enlaces de anclaje ────────────── */
function initSmoothScroll() {
  document.querySelectorAll('a[href^="#"]').forEach(a => {
    a.addEventListener('click', function (e) {
      const href = this.getAttribute('href');
      if (href === '#' || href.length < 2) return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();

      if (lenis) {
        const headerH = document.querySelector('header')?.offsetHeight || 0;
        lenis.scrollTo(target, { offset: -headerH, duration: 1.2 });
      } else {
        target.scrollIntoView({
          behavior: PREFERS_REDUCED_MOTION ? 'auto' : 'smooth',
          block: 'start',
        });
      }
    });
  });
}

/* ── Scroll effects (single rAF for progress · header shrink) ── */
function initScrollFx() {
  const progress = document.getElementById('scroll-progress');
  const header   = document.querySelector('header');

  let ticking = false;

  const update = () => {
    const y    = window.scrollY;
    const docH = document.documentElement.scrollHeight - window.innerHeight;

    if (progress) progress.style.width = computeScrollProgress(y, docH) + '%';
    if (header)   header.classList.toggle('scrolled', isScrolled(y, SCROLL_HEADER_THRESHOLD));

    ticking = false;
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      requestAnimationFrame(update);
      ticking = true;
    }
  }, { passive: true });

  update();

  // Scroll-triggered fade-ins (one-shot). Las secciones solo se ocultan
  // cuando este módulo ha cargado y añade .fx: si script.js falla (p. ej.
  // al abrir el HTML desde file://) el contenido sigue visible.
  if (!('IntersectionObserver' in window)) return;
  document.documentElement.classList.add('fx');
  const fadeObs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('visible');
        fadeObs.unobserve(e.target);
      }
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.scroll-fade').forEach(el => fadeObs.observe(el));
}

/* ── Footer year ─────────────────────────────────────── */
function initFooterYear() {
  const el = document.getElementById('footer-year');
  if (el) el.textContent = new Date().getFullYear();
}

/* ── Formulario de contacto ──────────────────────────── */
function initContactForm() {
  const form = document.getElementById('contact-form');
  if (!form) return;

  const submitBtn = form.querySelector('.form-submit');
  const submitLbl = form.querySelector('.form-submit-label');
  const feedback  = form.querySelector('.form-feedback');
  const honeypot  = form.querySelector('input[name="website"]');
  if (!submitBtn || !submitLbl) return;

  // Placeholders iniciales (setLanguage ya los reaplica al cambiar idioma)
  applyPlaceholders();

  let feedbackTimer = null;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Spam check — bots fill hidden field
    if (isHoneypotTriggered(honeypot && honeypot.value)) {
      showFeedback('success'); // pretend success
      return;
    }

    // Limpia errores previos antes de validar
    form.querySelectorAll('[aria-invalid="true"]').forEach(el => el.removeAttribute('aria-invalid'));

    if (!form.checkValidity()) {
      markInvalidFields(form);
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    // Loading state
    submitBtn.classList.add('loading');
    submitBtn.disabled = true;
    const originalLabel = submitLbl.textContent;
    submitLbl.textContent = dict('contact.submit-loading') || 'Enviando…';

    try {
      // Simulate API call — replace with real fetch() in production
      await new Promise(r => setTimeout(r, SUBMIT_SIM_DELAY));
      form.reset();
      showFeedback('success');
    } catch {
      showFeedback('error');
    } finally {
      submitBtn.classList.remove('loading');
      submitBtn.disabled = false;
      submitLbl.textContent = originalLabel;
    }
  });

  // Quita el error en cuanto el campo pasa a ser válido
  form.addEventListener('input', (e) => {
    if (e.target.checkValidity()) e.target.removeAttribute('aria-invalid');
  });

  function markInvalidFields(f) {
    f.querySelectorAll('input, select, textarea').forEach(el => {
      if (!el.checkValidity()) el.setAttribute('aria-invalid', 'true');
    });
  }

  function showFeedback(type) {
    if (!feedback) return;
    if (feedbackTimer) clearTimeout(feedbackTimer);
    feedback.className = 'form-feedback ' + type;
    feedback.textContent = dict(`contact.${type}`) || '';
    if (type === 'success') {
      feedbackTimer = setTimeout(() => {
        feedback.className = 'form-feedback';
        feedback.textContent = '';
      }, FEEDBACK_HIDE_MS);
    }
  }

  function applyPlaceholders() {
    form.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
      const value = dict(el.dataset.i18nPlaceholder);
      if (value) el.setAttribute('placeholder', value);
    });
  }
}

function dict(key) {
  const lang = document.documentElement.lang || 'es';
  return (translations[lang] || translations.es)[key];
}

/* ── Filtro de colección (tabs) ──────────────────────── */
function initCollectionTabs() {
  const BOOKS_LIMIT = 4;
  const tabs  = Array.from(document.querySelectorAll('.tab-btn'));
  const cards = Array.from(document.querySelectorAll('.book-card'));
  const grid  = document.getElementById('books-grid');
  const moreBtn = document.getElementById('books-show-more');
  const moreWrap = moreBtn ? moreBtn.parentElement : null;
  if (!tabs.length || !cards.length) return;

  // Marca .over-limit las cards visibles que excedan el límite y
  // muestra/oculta el botón "mostrar más" según haga falta.
  function applyLimit() {
    let visibleCount = 0;
    cards.forEach(card => {
      if (card.classList.contains('hidden')) {
        card.classList.remove('over-limit');
        return;
      }
      visibleCount++;
      if (visibleCount > BOOKS_LIMIT) {
        card.classList.add('over-limit');
      } else {
        card.classList.remove('over-limit');
      }
    });
    const overflow = computeOverflow(visibleCount, BOOKS_LIMIT);
    if (moreWrap) moreWrap.style.display = overflow > 0 ? 'flex' : 'none';
  }

  tabs.forEach((tab, idx) => {
    tab.addEventListener('click', () => {
      const filter = tab.dataset.tab;

      tabs.forEach(t => {
        const active = t === tab;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      if (grid) grid.setAttribute('aria-labelledby', tab.id);

      cards.forEach(card => {
        const show = shouldShowCard(card.dataset.category || '', filter);
        card.classList.toggle('hidden', !show);
      });

      // al cambiar de filtro, replegamos y recalculamos el límite
      if (grid) {
        grid.classList.add('collapsed');
        if (moreBtn) {
          moreBtn.setAttribute('aria-expanded', 'false');
          const span = moreBtn.querySelector('span');
          if (span) span.textContent = dict('collection.show-more');
        }
        grid.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
      applyLimit();
    });

    // Navegación por flechas (patrón APG de tabs)
    tab.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const dir = e.key === 'ArrowRight' ? 1 : -1;
      const next = tabs[(idx + dir + tabs.length) % tabs.length];
      next.focus();
      next.click();
    });
  });

  // botón mostrar más / menos
  if (moreBtn && grid) {
    moreBtn.addEventListener('click', () => {
      const isCollapsed = grid.classList.toggle('collapsed');
      moreBtn.setAttribute('aria-expanded', String(!isCollapsed));
      const span = moreBtn.querySelector('span');
      if (span) span.textContent = dict(isCollapsed ? 'collection.show-more' : 'collection.show-less');
    });
  }

  // estado inicial
  applyLimit();
}

/* ── Lightbox de la galería ──────────────────────────── */
function initLightbox() {
  const grid     = document.getElementById('gallery-grid');
  const lightbox = document.getElementById('lightbox');
  if (!grid || !lightbox) return;

  const items    = Array.from(grid.querySelectorAll('.gallery-item'));
  if (!items.length) return;

  const imgEl    = document.getElementById('lightbox-img');
  const capEl    = document.getElementById('lightbox-caption');
  const counter  = document.getElementById('lightbox-counter');
  const btnClose = document.getElementById('lightbox-close');
  const btnPrev  = document.getElementById('lightbox-prev');
  const btnNext  = document.getElementById('lightbox-next');
  const headerEl = document.querySelector('header');
  const footerEl = document.querySelector('footer');

  const sources = items.map(btn => btn.querySelector('img'));

  let current = 0;
  let lastTrigger = null;

  // Aisla el fondo (header/footer) cuando el diálogo modal está abierto.
  function setBackgroundInert(on) {
    [headerEl, footerEl].forEach(el => { if (el) el.inert = on; });
  }

  function render() {
    // El alt se lee en cada apertura: cambia con el idioma
    const src = sources[current].getAttribute('src');
    const alt = sources[current].getAttribute('alt') || '';
    imgEl.src = src;
    imgEl.alt = alt;
    capEl.textContent = alt;
    counter.textContent = `${current + 1} / ${sources.length}`;
  }

  function open(index, trigger) {
    current = wrapIndex(index, sources.length);
    lastTrigger = trigger || null;
    render();
    lightbox.classList.add('open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('lightbox-open');
    setBackgroundInert(true);
    btnClose.focus();
  }

  function close() {
    lightbox.classList.remove('open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('lightbox-open');
    setBackgroundInert(false);
    imgEl.removeAttribute('src');
    if (lastTrigger) lastTrigger.focus();
  }

  function step(delta) {
    current = wrapIndex(current + delta, sources.length);
    render();
  }

  items.forEach((btn, i) => {
    btn.addEventListener('click', () => open(i, btn));
  });

  btnClose.addEventListener('click', close);
  btnPrev.addEventListener('click', () => step(-1));
  btnNext.addEventListener('click', () => step(1));

  lightbox.addEventListener('click', (e) => {
    if (e.target === lightbox) close();
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('open')) return;
    if (e.key === 'Escape')        { e.preventDefault(); close(); return; }
    if (e.key === 'ArrowLeft')     { e.preventDefault(); step(-1); return; }
    if (e.key === 'ArrowRight')    { e.preventDefault(); step(1);  return; }

    // Focus trap: keep Tab cycling within the lightbox controls
    if (e.key === 'Tab') {
      const focusable = [btnClose, btnPrev, imgEl, btnNext];
      const first = focusable[0];
      const last  = focusable[focusable.length - 1];
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last.focus(); }
      } else {
        if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
      }
    }
  });

  // swipe táctil
  let touchStartX = 0;
  lightbox.addEventListener('touchstart', (e) => {
    touchStartX = e.changedTouches[0].clientX;
  }, { passive: true });
  lightbox.addEventListener('touchend', (e) => {
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
  }, { passive: true });
}
