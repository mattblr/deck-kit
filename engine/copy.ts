// Helpers for a slide's copy layer: the words over the stage.
import { esc } from './core';
import type { Headline } from './content';

/** A two-line headline: the first line in ink, the second in the accent colour.
    cls adds classes (wide, out, or a slide's own size); id names it for the slide's code. */
export const headline = ([ink, accent]: Headline, { cls = '', id = '' }: { cls?: string; id?: string } = {}): string =>
  `<h1 class="hl${cls ? ' ' + cls : ''}"${id ? ` id="${id}"` : ''}><span>${esc(ink)}</span><span class="ac">${esc(accent)}</span></h1>`;
