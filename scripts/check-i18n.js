// Lists text that a language file lacks (the page shows it in English) and text it has that English no longer does.
// It cannot see an English text that changed after it was translated. Run with: npm run check-i18n
import { readFileSync } from 'node:fs';
const read = f => JSON.parse(readFileSync(new URL(`../src/${f}`, import.meta.url)));
const EN = read('i18n/en.json'), DATA = read('milestones.json'), LEO = read('leonardo.json');
const FIELDS = ['name', 'dateMeaning', 'dateText', 'summary', 'what', 'statusLabel', 'status', 'benefit', 'next', 'caveat'];
const SAME = ['elon', 'leo']; // names, which only some languages change
let bad = 0;
for (const lang of ['es', 'de', 'fr']) {
  const tr = read(`i18n/${lang}.json`), say = m => { bad++; console.log(`${lang}: ${m}`); };
  const keys = (name, want, have) => { want.filter(k => !have.includes(k)).forEach(k => say(`missing ${name} ${k}`)); have.filter(k => !want.includes(k)).forEach(k => say(`unused ${name} ${k}`)); };
  keys('ui', Object.keys(EN.ui).filter(k => !SAME.includes(k)), Object.keys(tr.ui).filter(k => !SAME.includes(k)));
  for (const k in tr.ui) { const v = s => (s?.match(/\{\w+\}/g) || []).sort().join(); if (EN.ui[k] && v(EN.ui[k]) !== v(tr.ui[k])) say(`ui ${k} has other placeholders`); }
  keys('area', [...new Set(DATA.map(m => m.area))], Object.keys(tr.areas)); keys('quote', Object.keys(EN.quotes), Object.keys(tr.quotes)); keys('comparison', LEO.map(p => p.id), Object.keys(tr.leonardo));
  if (tr.beats.length !== EN.beats.length) say('beats differ in number');
  keys('entry', DATA.map(m => m.id), Object.keys(tr.entries));
  for (const m of DATA) { const e = tr.entries[m.id]; if (!e) continue; keys(`${m.id}`, FIELDS.filter(f => m[f]), Object.keys(e).filter(f => f !== 'keyDates')); if ((m.keyDates || []).length !== (e.keyDates || []).length) say(`${m.id} key dates differ in number`); }
}
console.log(bad ? `${bad} to fix` : 'All languages complete'); process.exitCode = bad ? 1 : 0;
