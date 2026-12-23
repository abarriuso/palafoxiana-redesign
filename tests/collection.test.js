import { readFileSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, resolve } from 'path';
import { describe, it, expect, beforeAll } from 'vitest';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// La página real con script.js en marcha. jsdom no trae matchMedia ni
// scrollIntoView; los <script> insertados con innerHTML no se ejecutan.
beforeAll(async () => {
  document.documentElement.innerHTML = readFileSync(resolve(root, 'index.html'), 'utf8');
  window.matchMedia = () => ({ matches: false, addEventListener() {} });
  window.Element.prototype.scrollIntoView = () => {};
  await import('../script.js');
  document.dispatchEvent(new window.Event('DOMContentLoaded'));
});

describe('botón "Mostrar más" de la colección', () => {
  const label = () => document.querySelector('#books-show-more span').textContent;
  const toggle = () => document.getElementById('books-show-more').click();
  const setLang = (lang) =>
    document.querySelector(`.lang-btn[data-lang="${lang}"]`).click();

  it('conserva su estado al cambiar de idioma', () => {
    setLang('es');
    expect(label()).toBe('Mostrar más');
    toggle();
    expect(label()).toBe('Mostrar menos');
    setLang('en');
    expect(label()).toBe('Show less');
    toggle();
    expect(label()).toBe('Show more');
    setLang('es');
    expect(label()).toBe('Mostrar más');
  });

  it('vuelve a "Mostrar más" al cambiar de pestaña', () => {
    setLang('es');
    toggle();
    document.querySelectorAll('.tab-btn')[1].click();
    expect(label()).toBe('Mostrar más');
    setLang('en');
    expect(label()).toBe('Show more');
  });
});
