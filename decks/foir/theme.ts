// The Fóir deck's look outside the 3D scene: its fonts and colours (theme.css), and Clash Display, whose
// licence doesn't allow shipping its files, so it comes from Fontshare's own service.
// The script page imports this too, so it should stay light: no slides, no three.js.
import type { Theme } from '@engine';
import './theme.css';

export const theme = {
  stylesheets: ['https://api.fontshare.com/v2/css?f[]=clash-display@1&display=swap'],
} as const satisfies Theme;
