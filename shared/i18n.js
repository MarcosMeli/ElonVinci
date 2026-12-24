// Picks the language, fills in the fixed text of the page, and runs the language selector.
// The words of the shared controls are in shared/i18n/. A page that has languages adds its own words with speak().
import EN from './i18n/en.json';

const SHARED = { es: () => import('./i18n/es.json'), de: () => import('./i18n/de.json'), fr: () => import('./i18n/fr.json') };
const PICKED = 'elonvinci-lang', KEPT = 'elonvinci-place', stored = () => { try { return localStorage.getItem(PICKED); } catch { return null; } };
let ui = { ...EN };
export let lang = 'en';
export const t = (key, vars = {}) => ui[key].replace(/\{(\w+)\}/g, (_, k) => vars[k]);
export const count = (unit, n) => t(unit + (n === 1 ? '1' : 'N'), { n });

// en: the page's own English words. files: one import per other language, like { es: () => import('./i18n/es.json') }, each with its words under "ui".
// Gives back the whole file of the chosen language, or {} for English. Anything a language lacks stays in English.
// The language is the one picked in the selector, or else the first one in the browser's list that the page has. ?lang=es in the address overrides both.
export async function speak(en = {}, files = {}) {
  const wanted = [new URLSearchParams(location.search).get('lang'), stored(), ...(navigator.languages || [navigator.language])].map(l => String(l || '').toLowerCase().split('-')[0]);
  let file = {}, shared = {}; lang = wanted.find(l => l === 'en' || Object.hasOwn(files, l)) || 'en';
  if (lang !== 'en') try { [file, shared] = (await Promise.all([files[lang](), SHARED[lang]?.() ?? { default: {} }])).map(f => tidy(f.default)); } catch (e) { console.warn(e); lang = 'en'; file = {}; }
  ui = { ...EN, ...en, ...shared, ...file.ui }; fill(); return file;
}
// Keep numbers and French punctuation from breaking across lines
function tidy(v) {
  if (typeof v === 'string') { v = v.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0'); return lang === 'fr' ? v.replace(/ (?=[:;?!%$»])/g, '\u00a0').replace(/« /g, '«\u00a0') : v; }
  return Array.isArray(v) ? v.map(tidy) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tidy(x)])) : v;
}
// data-t puts words in an element, data-t-label names one for screen readers
function fill() {
  document.documentElement.lang = lang; if (ui.title) document.title = ui.title; if (ui.description) document.querySelector('meta[name=description]').content = ui.description;
  document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
  document.querySelectorAll('[data-t-label]').forEach(e => e.setAttribute('aria-label', t(e.dataset.tLabel)));
  document.documentElement.classList.remove('waiting'); if (menu) { menu.value = lang; box.querySelector('span').textContent = lang.toUpperCase(); }
}

const LOCALE = { en: 'en-GB' };
export const day = d => {
  const [y, m, n] = d.split('-').map(Number); if (!m) return String(y);
  const s = new Intl.DateTimeFormat(LOCALE[lang] || lang, { year: 'numeric', month: 'long', ...(n && { day: 'numeric' }), timeZone: 'UTC' }).format(Date.UTC(y, m - 1, n || 1));
  return lang === 'fr' && n === 1 ? s.replace(/^1 /, '1er ') : s;
};

// The selector. A page writes its text once, so a new language loads the page again; the page hands over where the visitor was.
const box = document.querySelector('#lang'), menu = box?.querySelector('select'); let keys = false;
menu?.addEventListener('pointerdown', () => { keys = false; }); menu?.addEventListener('keydown', () => { keys = true; });
export function onLanguage(place) {
  menu?.addEventListener('change', () => {
    const url = new URL(location.href); url.searchParams.delete('lang');
    try { localStorage.setItem(PICKED, menu.value); sessionStorage.setItem(KEPT, JSON.stringify({ ...place(), keys })); } catch { url.searchParams.set('lang', menu.value); }
    history.replaceState(null, '', url); location.reload();
  });
}
// Where the visitor was before the language changed, once
export function kept() { try { const p = JSON.parse(sessionStorage.getItem(KEPT)); sessionStorage.removeItem(KEPT); if (p?.keys) menu.focus(); return p; } catch { return null; } }
