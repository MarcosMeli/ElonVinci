// Hands this page its text in the chosen language. English lives in milestones.json, leonardo.json and i18n/en.json;
// each other language is one file with the same ids. shared/i18n.js picks the language and holds the words of the shared controls.
import { speak, t, count, day, lang, onLanguage, kept } from '../shared/i18n.js';
import ENTRIES from './milestones.json';
import LEONARDO from './leonardo.json';
import EN from './i18n/en.json';
export { t, count, day, onLanguage, kept };

const file = await speak(EN.ui, { es: () => import('./i18n/es.json'), de: () => import('./i18n/de.json'), fr: () => import('./i18n/fr.json') });

export const DATA = ENTRIES.map(m => { const tr = file.entries?.[m.id]; return !tr ? m : { ...m, ...tr, area: file.areas[m.area] || m.area, ...(m.keyDates && { keyDates: m.keyDates.map(([d, text], i) => [d, tr.keyDates?.[i] || text]) }) }; });
export const PAIRS = LEONARDO.map(p => { const tr = file.leonardo?.[p.id]; if (!tr) return p; const [ly, , , ls, lu] = p.leo, [ey, , , ...rest] = p.elon; return { ...p, tab: tr.tab, leo: [ly, ...tr.leo, ls, lu], elon: [/^\d/.test(ey) ? ey : t('today'), ...tr.elon, ...rest] }; });
export const BEATS = file.beats || EN.beats;
// text, who, where, and who again as a key
export const QUOTES = Object.fromEntries(Object.entries(EN.quotes).map(([id, [text, where, who]]) => { const tr = file.quotes?.[id]; return [id, [tr?.[0] || text, t(who), (tr?.[1] || where) + (tr ? t('translated') : ''), who]]; }));

// For a label that continues a sentence. Names keep their capital, and so do German nouns: German lowers only these first words.
const KEEP = /^(Musk|Tesla|SpaceX|Starship|Falcon)\b/, GERMAN = /^(Erster?|Der|Die|Das|Neue|Beide|Zum|Frühe[rs]?|In|Nur|Läuft|Wird|Einmal|Eingebaut|Eingestellt) /;
export const lower = s => (lang === 'de' ? GERMAN.test(s + ' ') : !KEEP.test(s)) ? s[0].toLowerCase() + s.slice(1) : s;
