// Picks the language and hands the page its text. English lives in milestones.json, leonardo.json and i18n/en.json;
// each other language is one file with the same ids. Anything a language file lacks stays in English.
import ENTRIES from './milestones.json';
import LEONARDO from './leonardo.json';
import EN from './i18n/en.json';

const FILES = { es: () => import('./i18n/es.json'), de: () => import('./i18n/de.json'), fr: () => import('./i18n/fr.json') };
// The language picked in the selector, or else the first one in the browser's list that the page has. ?lang=es in the address overrides both.
const PICKED = 'elonvinci-lang', stored = () => { try { return localStorage.getItem(PICKED); } catch { return null; } };
const wanted = [new URLSearchParams(location.search).get('lang'), stored(), ...(navigator.languages || [navigator.language])].map(l => String(l || '').toLowerCase().split('-')[0]);
let lang = wanted.find(l => l === 'en' || Object.hasOwn(FILES, l)) || 'en', file = {};
if (lang !== 'en') try { file = tidy((await FILES[lang]()).default); } catch (e) { console.warn(e); lang = 'en'; }

// Keep numbers and French punctuation from breaking across lines
function tidy(v) {
  if (typeof v === 'string') { v = v.replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0'); return lang === 'fr' ? v.replace(/ (?=[:;?!%$»])/g, '\u00a0').replace(/« /g, '«\u00a0') : v; }
  return Array.isArray(v) ? v.map(tidy) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, tidy(x)])) : v;
}

const UI = { ...EN.ui, ...file.ui };
export const t = (key, vars = {}) => UI[key].replace(/\{(\w+)\}/g, (_, k) => vars[k]);
export const count = (unit, n) => t(unit + (n === 1 ? '1' : 'N'), { n });
export { lang };

export const DATA = ENTRIES.map(m => { const tr = file.entries?.[m.id]; return !tr ? m : { ...m, ...tr, area: file.areas[m.area] || m.area, ...(m.keyDates && { keyDates: m.keyDates.map(([d, text], i) => [d, tr.keyDates?.[i] || text]) }) }; });
export const PAIRS = LEONARDO.map(p => { const tr = file.leonardo?.[p.id]; if (!tr) return p; const [ly, , , ls, lu] = p.leo, [ey, , , ...rest] = p.elon; return { ...p, tab: tr.tab, leo: [ly, ...tr.leo, ls, lu], elon: [/^\d/.test(ey) ? ey : t('today'), ...tr.elon, ...rest] }; });
export const BEATS = file.beats || EN.beats;
// text, who, where, and who again as a key
export const QUOTES = Object.fromEntries(Object.entries(EN.quotes).map(([id, [text, where, who]]) => { const tr = file.quotes?.[id]; return [id, [tr?.[0] || text, t(who), (tr?.[1] || where) + (tr ? t('translated') : ''), who]]; }));

const LOCALE = { en: 'en-GB', es: 'es', de: 'de', fr: 'fr' }[lang];
export const day = d => {
  const [y, m, n] = d.split('-').map(Number); if (!m) return String(y);
  const s = new Intl.DateTimeFormat(LOCALE, { year: 'numeric', month: 'long', ...(n && { day: 'numeric' }), timeZone: 'UTC' }).format(Date.UTC(y, m - 1, n || 1));
  return lang === 'fr' && n === 1 ? s.replace(/^1 /, '1er ') : s;
};
// For a label that continues a sentence. Names keep their capital, and so do German nouns: German lowers only these first words.
const KEEP = /^(Musk|Tesla|SpaceX|Starship|Falcon)\b/, GERMAN = /^(Erster?|Der|Die|Das|Neue|Beide|Zum|Frühe[rs]?|In|Nur|Läuft|Wird|Einmal|Eingebaut|Eingestellt) /;
export const lower = s => (lang === 'de' ? GERMAN.test(s + ' ') : !KEEP.test(s)) ? s[0].toLowerCase() + s.slice(1) : s;

// The fixed text in index.html
document.documentElement.lang = lang; document.title = t('title'); document.querySelector('meta[name=description]').content = t('description');
document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });
document.querySelectorAll('[data-t-label]').forEach(e => e.setAttribute('aria-label', t(e.dataset.tLabel)));
document.documentElement.classList.remove('waiting');

// The selector. The text is built once, so a new language loads the page again; main.js hands over where the visitor was.
const box = document.querySelector('#lang'), menu = box.querySelector('select'), KEPT = 'elonvinci-place'; let keys = false;
menu.value = lang; box.querySelector('span').textContent = lang.toUpperCase();
menu.addEventListener('pointerdown', () => { keys = false; }); menu.addEventListener('keydown', () => { keys = true; });
export function onLanguage(place) {
  menu.addEventListener('change', () => {
    const url = new URL(location.href); url.searchParams.delete('lang');
    try { localStorage.setItem(PICKED, menu.value); sessionStorage.setItem(KEPT, JSON.stringify({ ...place(), keys })); } catch { url.searchParams.set('lang', menu.value); }
    history.replaceState(null, '', url); location.reload();
  });
}
// Where the visitor was before the language changed, once
export function kept() { try { const p = JSON.parse(sessionStorage.getItem(KEPT)); sessionStorage.removeItem(KEPT); if (p?.keys) menu.focus(); return p; } catch { return null; } }
