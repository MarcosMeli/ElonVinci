// Lists text that a language file lacks (the page shows it in English) and text it has that English no longer does.
// It cannot see an English text that changed after it was translated. Run with: npm run check-i18n
import { readFileSync } from 'node:fs';
const read = f => JSON.parse(readFileSync(new URL(`../${f}`, import.meta.url)));
const SHARED = read('shared/i18n/en.json'), EN = read('src/i18n/en.json'), DATA = read('src/milestones.json'), LEO = read('src/leonardo.json');
const FIELDS = ['name', 'dateMeaning', 'dateText', 'summary', 'what', 'statusLabel', 'status', 'benefit', 'next', 'caveat'];
const SAME = ['elon', 'leo']; // names, which only some languages change
let bad = 0;
for (const lang of ['es', 'de', 'fr']) {
  const say = m => { bad++; console.log(`${lang}: ${m}`); };
  const keys = (name, want, have) => { want.filter(k => !have.includes(k)).forEach(k => say(`missing ${name} ${k}`)); have.filter(k => !want.includes(k)).forEach(k => say(`unused ${name} ${k}`)); };
  const words = (name, en, tr) => { keys(name, Object.keys(en).filter(k => !SAME.includes(k)), Object.keys(tr).filter(k => !SAME.includes(k))); for (const k in tr) { const v = s => (s?.match(/\{\w+\}/g) || []).sort().join(); if (en[k] && v(en[k]) !== v(tr[k])) say(`${name} ${k} has other placeholders`); } };
  words('shared', SHARED, read(`shared/i18n/${lang}.json`));
  const tr = read(`src/i18n/${lang}.json`); words('ui', EN.ui, tr.ui);
  keys('area', [...new Set(DATA.map(m => m.area))], Object.keys(tr.areas)); keys('quote', Object.keys(EN.quotes), Object.keys(tr.quotes)); keys('comparison', LEO.map(p => p.id), Object.keys(tr.leonardo));
  if (tr.beats.length !== EN.beats.length) say('beats differ in number');
  keys('entry', DATA.map(m => m.id), Object.keys(tr.entries));
  for (const m of DATA) { const e = tr.entries[m.id]; if (!e) continue; keys(`${m.id}`, FIELDS.filter(f => m[f]), Object.keys(e).filter(f => f !== 'keyDates')); if ((m.keyDates || []).length !== (e.keyDates || []).length) say(`${m.id} key dates differ in number`); }
}
console.log(bad ? `${bad} to fix` : 'All languages complete'); process.exitCode = bad ? 1 : 0;
