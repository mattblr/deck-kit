// The colours the engine's own props and painted words use. A deck overrides any of them in its theme
// (see decks/<name>/deck.ts); slides are free to use their own colours as well.

/** A colour as a 24-bit number, as three.js takes it: 0xRRGGBB. */
export type Hex = number;

export interface Colors {
  ink: Hex;      // darkest: phone bodies, drive bays, painted words
  dark: Hex;     // screens that are off, robot faces and wheels
  deep: Hex;     // unlit LEDs, cables
  accent: Hex;   // the computer's case
  bright: Hex;   // lit LEDs, the robot's antenna, pulses
  mint: Hex;     // the robot's eyes
  soft: Hex;     // robot and monitor shells
  soft2: Hex;    // the back of the monitor
  line: Hex;     // stands
  stone: Hex;    // bezels and plates
  muted: Hex;    // a sad robot's antenna
  paper: Hex;    // a phone's screen
}

export const C: Colors = {
  ink: 0x0f1a13, dark: 0x18221b, deep: 0x2a3d2f, accent: 0x22583a, bright: 0x00a152, mint: 0xa7e2b6,
  soft: 0xe8ebe3, soft2: 0xdfe4d9, line: 0xd8ddd2, stone: 0xc2cabb, muted: 0x5a6558, paper: 0xffffff,
};

/** The CSS font stack for words painted onto 3D faces. Its first family is waited for before painting. */
export const FONT: { mono: string } = { mono: "'Intel One Mono', ui-monospace, Menlo, monospace" };

export const css = (hex: Hex): string => '#' + hex.toString(16).padStart(6, '0');

export interface Theme {
  colors?: Partial<Colors>;
  /** The font stack for painted words. */
  mono?: string;
  /** External stylesheets, such as a font service's CSS for a font whose licence doesn't allow shipping its files. */
  stylesheets?: readonly string[];
}

/** Add each stylesheet to the page once. The script page calls this too, so it has the deck's fonts. */
export function loadStylesheets(hrefs: readonly string[] = []): void {
  for (const href of hrefs) {
    if ([...document.querySelectorAll('link[rel="stylesheet"]')].some(l => l.getAttribute('href') === href)) continue;
    const link = document.createElement('link'); link.rel = 'stylesheet'; link.href = href; document.head.appendChild(link);
  }
}

export function setTheme({ colors = {}, mono, stylesheets }: Theme = {}): void {
  Object.assign(C, colors);
  if (mono) FONT.mono = mono;
  loadStylesheets(stylesheets);
}
