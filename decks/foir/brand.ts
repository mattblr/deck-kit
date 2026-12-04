// The Fóir example deck's brand: its logos, its cast (the Ormitars), its wordmark and its clover.
import { z } from 'zod';
import type { CastMember } from '@engine';
import LOGOS from './assets/logos.json';
import CAST_JSON from './assets/cast.json';
export { default as WORDMARK } from './assets/wordmark.svg?raw';

/** The Ormitars, checked against the engine's character shape when this compiles. */
export const CAST = CAST_JSON satisfies Record<string, CastMember>;

/** A logo in assets/logos.json, by name. */
export type LogoName = keyof typeof LOGOS;
const isLogoName = (v: unknown): v is LogoName => typeof v === 'string' && Object.hasOwn(LOGOS, v);
/** For copy schemas: a string that must name a logo in assets/logos.json. */
export const LogoName = z.custom<LogoName>(isLogoName, { message: 'Not a logo in assets/logos.json.' });

/** A real logo as SVG markup, its internal ids made unique, so a copy on a hidden slide never blanks another. */
let n = 0;
export function logo(k: LogoName): string {
  const i = ++n;
  return LOGOS[k].replace(/id="([^"]+)"/g, `id="$1-${i}"`).replace(/url\(#([^)]+)\)/g, `url(#$1-${i})`).replace(/href="#([^"]+)"/g, `href="#$1-${i}"`);
}

/** Fóir's clover, in the 100 by 100 box shapeFromPath reads. */
export const CLOVER = 'M50 15C34 -2 6 9 6 31C6 39 10 46 15 50C-2 66 9 94 31 94C39 94 46 90 50 85C66 102 94 91 94 69C94 61 90 54 85 50C102 34 91 6 69 6C61 6 54 10 50 15Z';
