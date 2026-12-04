// The script page: the deck's SCRIPT.md, with a list of its sections down the side.
import { marked } from 'marked';
import { loadStylesheets } from '../engine/theme';
import { theme } from '@deck/theme';
import SCRIPT from '@deck/SCRIPT.md?raw';
import './script.css';

loadStylesheets(theme.stylesheets);

const slug = (text: string): string => text.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const used = new Set<string>();
const toc: string[] = [];
const body = marked.parse(SCRIPT, { gfm: true, async: false }).replace(/<h([23])>(.*?)<\/h\1>/g, (_, level: string, text: string) => {
  let id = slug(text) || 'section';
  while (used.has(id)) id += '-2';
  used.add(id);
  if (level === '2') toc.push(`<a href="#${id}">${text.replace(/<[^>]+>/g, '')}</a>`);
  return `<h${level} id="${id}">${text}</h${level}>`;
});

const main = document.getElementById('script'), nav = document.getElementById('toc');
if (!main || !nav) throw new Error('script/index.html is missing #script or #toc.');
main.innerHTML = body;
nav.insertAdjacentHTML('beforeend', toc.join(''));
const h1 = main.querySelector('h1');
if (h1?.textContent) document.title = h1.textContent;
if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
