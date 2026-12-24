// The pieces of HTML that pages share. vite.config.js puts them in: <!-- @zoom --> in a page's index.html becomes the zoom buttons,
// and <!-- @scene-view {"name":"Starship"} --> passes values. This runs while building, not in the browser.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { icon } from './icons.js';

const root = new URL('../', import.meta.url), EN = JSON.parse(readFileSync(new URL('shared/i18n/en.json', root)));
const say = (tag, key, attrs = '') => `<${tag}${attrs && ' ' + attrs} data-t="${key}">${EN[key]}</${tag}>`, label = key => `aria-label="${EN[key]}" data-t-label="${key}"`, tool = (id, key, name) => `<button id="${id}" class="tool" ${label(key)}>${icon(name)}</button>`;
const LANGUAGES = { en: 'English', es: 'Español', de: 'Deutsch', fr: 'Français' };

const PARTS = {
  // colours, icon and font. languages: the page has more than English, so hide the English text until i18n.js has put the visitor's language in
  head: ({ languages } = {}) => `${languages ? `<script>/* Hide the English text until i18n.js has put the visitor's language in */ let picked; try { picked = localStorage.getItem('elonvinci-lang'); } catch {} if (!/^en/i.test(picked || navigator.language) || /[?&]lang=/.test(location.search)) document.documentElement.classList.add('waiting')</script>\n` : ''}<meta name="color-scheme" content="dark light"><meta name="theme-color" content="#121212"><meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)">
<meta name="viewport" content="width=device-width,initial-scale=1"><link rel="icon" href="/favicon.svg">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@100..125,400..800&display=swap">`,
  // visitor counts, without cookies. It skips visits from localhost
  analytics: () => '<script data-goatcounter="https://marcosmeli.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>',
  zoom: () => tool('zoom-in', 'zoomIn', 'plus') + tool('zoom-out', 'zoomOut', 'minus') + say('button', 'reset', 'id="zoom-reset" class="tool"'),
  screen: () => `<button id="screen" ${label('screen')}>${icon('screen')}</button>`,
  language: () => `<div id="lang"><span aria-hidden="true">EN</span>${icon('open')}<select ${label('language')}>${Object.entries(LANGUAGES).map(([v, n]) => `<option value="${v}" lang="${v}">${n}</option>`).join('')}</select></div>`,

  // the pieces of a page made of scenes, for scene-page.js
  'scene-view': ({ name, line }) => `<canvas id="gl" aria-label="${line}"></canvas>${say('p', 'nogl3d', 'id="nogl" hidden')}
<div id="top"><button id="home">${name}</button>${say('button', 'tour', 'id="tour" class="solid"')}<div id="flt" role="group" ${label('show')}></div></div>
<div id="beat" hidden><b></b><span></span></div>`,
  'scene-controls': () => `<div id="ctl">${tool('play', 'play', 'play')}<label class="track"><input id="seek" type="range" min="0" max="1" step="0.01" value="0" ${label('seek')}></label>${say('button', 'slow', 'id="slow" class="tool" aria-pressed="false"')}${PARTS.zoom()}${say('p', 'hint', 'class="hint"')}</div>`,
  'scene-timeline': () => `<nav id="mini" ${label('timeline')}></nav>`,
  'scene-panel': () => '<section id="panel" aria-live="polite"></section>',
};

export const parts = () => ({ name: 'shared-parts', transformIndexHtml: { order: 'pre', handler: html => html.replace(/<!-- @([\w-]+)(?: (\{.*?\}))? -->/g, (_, name, values) => { if (!PARTS[name]) throw new Error(`No shared part called ${name}`); return PARTS[name](values && JSON.parse(values)); }) } });
// Every folder with an index.html is a page, and so is the root
export const pages = () => Object.fromEntries([['main', 'index.html'], ...readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory() && !['dist', 'node_modules', 'public'].includes(d.name) && existsSync(new URL(`${d.name}/index.html`, root))).map(d => [d.name.toLowerCase(), `${d.name}/index.html`])]);
