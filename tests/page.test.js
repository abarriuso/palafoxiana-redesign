// La página de verdad: index.html con script.js en marcha, manejada como lo haría un visitante.
import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const root = resolve(import.meta.dirname, '..');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const $ = (s) => document.querySelector(s);
const click = (s) => $(s).click();
const key = (k, extra = {}) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...extra }));

let reduced;
let added = [];

/** Carga la página de cero, con el navegador en `lang`. */
async function open(lang = 'es-MX') {
  document.documentElement.innerHTML = html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/^[\s\S]*?<html[^>]*>/, '').replace(/<\/html>[\s\S]*$/, '');
  vi.spyOn(window.navigator, 'language', 'get').mockReturnValue(lang);
  vi.resetModules();
  // Los escuchadores de document sobreviven a la recarga: se quitan al acabar cada test.
  const add = document.addEventListener.bind(document);
  vi.spyOn(document, 'addEventListener').mockImplementation((type, fn, opts) => { added.push([type, fn]); add(type, fn, opts); });
  await import('../script.js');
  document.dispatchEvent(new Event('DOMContentLoaded'));
}

beforeEach(() => {
  localStorage.clear();
  reduced = false;
  vi.stubGlobal('matchMedia', (q) => ({ matches: q.includes('reduced-motion') && reduced }));
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  for (const [type, fn] of added) document.removeEventListener(type, fn);
  added = [];
});

describe('idioma', () => {
  it('sale del navegador y no se guarda hasta que se elige', async () => {
    await open('en-US');
    expect(document.documentElement.lang).toBe('en');
    expect($('#nombre, [name="nombre"], [name="name"]').placeholder).toBe('Your name');
    expect(localStorage.getItem('palafoxiana.lang')).toBeNull();
    click('.lang-btn[data-lang="es"]');
    expect(document.documentElement.lang).toBe('es');
    expect(localStorage.getItem('palafoxiana.lang')).toBe('es');
  });

  it('lo elegido manda sobre el navegador', async () => {
    localStorage.setItem('palafoxiana.lang', 'es');
    await open('en-US');
    expect(document.documentElement.lang).toBe('es');
  });
});

describe('formulario', () => {
  const fill = () => {
    const form = $('#contact-form');
    for (const el of form.querySelectorAll('input, textarea, select')) {
      if (el.name === 'website') continue;
      if (el.tagName === 'SELECT') el.selectedIndex = [...el.options].findIndex((o) => o.value && !o.disabled);
      else if (el.type === 'checkbox') el.checked = true;
      else el.value = el.type === 'email' ? 'ana@example.com' : 'Un texto lo bastante largo';
    }
    return form;
  };
  const submit = (form) => form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));

  it('vacío: marca los campos, enfoca el primero y no envía nada', async () => {
    await open();
    submit($('#contact-form'));
    const invalid = document.querySelectorAll('#contact-form [aria-invalid="true"]');
    expect(invalid.length).toBeGreaterThan(2);
    expect(document.activeElement).toBe(invalid[0]);
    expect($('.form-submit').disabled).toBe(false);
  });

  it('cambiar de idioma mientras envía deja el botón en el idioma nuevo', async () => {
    await open('es-ES');
    vi.useFakeTimers();
    submit(fill());
    expect($('.form-submit').disabled).toBe(true);
    expect($('.form-submit-label').textContent).toBe('Enviando…');
    click('.lang-btn[data-lang="en"]');
    await vi.advanceTimersByTimeAsync(1300);
    expect($('.form-submit').disabled).toBe(false);
    expect($('.form-submit-label').textContent).toBe('Send message (demo)');
    expect($('.form-feedback').classList.contains('success')).toBe(true);
    await vi.advanceTimersByTimeAsync(6100);
    expect($('.form-feedback').textContent).toBe('');
  });
});

describe('colección', () => {
  const visible = () => [...document.querySelectorAll('.book-card')].filter((c) => !c.classList.contains('hidden'));

  it('el filtro solo deja las fichas de su categoría', async () => {
    await open();
    const all = visible().length;
    click('.tab-btn[data-tab="incunable"]');
    expect(visible().length).toBeGreaterThan(0);
    expect(visible().length).toBeLessThan(all);
    expect(visible().every((c) => c.dataset.category.split(' ').includes('incunable'))).toBe(true);
    expect($('.tab-btn[data-tab="incunable"]').getAttribute('aria-selected')).toBe('true');
  });

  it('«Mostrar menos» sigue siéndolo al cambiar de idioma', async () => {
    await open('es-ES');
    click('#books-show-more');
    expect($('#books-show-more span').textContent).toBe('Mostrar menos');
    click('.lang-btn[data-lang="en"]');
    expect($('#books-show-more span').textContent).toBe('Show less');
  });

  it('con movimiento reducido, el filtro no anima el desplazamiento', async () => {
    reduced = true;
    await open();
    click('.tab-btn[data-tab="libros"]');
    expect($('#books-grid').scrollIntoView).toHaveBeenCalledWith({ behavior: 'auto', block: 'nearest' });
  });
});

describe('galería ampliada', () => {
  it('abre, da la vuelta con las flechas y devuelve el foco al cerrar', async () => {
    await open();
    const items = document.querySelectorAll('#gallery-grid .gallery-item');
    items[0].focus();
    items[0].click();
    expect($('#lightbox').classList.contains('open')).toBe(true);
    expect(document.activeElement).toBe($('#lightbox-close'));
    expect($('#lightbox-counter').textContent).toBe(`1 / ${items.length}`);
    key('ArrowLeft');
    expect($('#lightbox-counter').textContent).toBe(`${items.length} / ${items.length}`);
    key('Escape');
    expect($('#lightbox').classList.contains('open')).toBe(false);
    expect(document.activeElement).toBe(items[0]);
  });
});

describe('menú del móvil', () => {
  it('bloquea el fondo mientras está abierto y Escape lo cierra', async () => {
    await open();
    click('.menu-toggle');
    expect($('.main-nav').classList.contains('open')).toBe(true);
    expect(document.body.style.overflow).toBe('hidden');
    key('Escape');
    expect($('.main-nav').classList.contains('open')).toBe(false);
    expect(document.body.style.overflow).toBe('');
  });
});

describe('wrap-picture.mjs', () => {
  it('pasarlo otra vez no cambia la página', () => {
    const dir = mkdtempSync(join(tmpdir(), 'palafox-'));
    try {
      copyFileSync(join(root, 'index.html'), join(dir, 'index.html'));
      execFileSync(process.execPath, [join(root, 'wrap-picture.mjs')], { cwd: dir });
      expect(readFileSync(join(dir, 'index.html'), 'utf8')).toBe(html);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
