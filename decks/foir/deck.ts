// The Fóir example deck: eight slides, each a small scene that acts out one idea while the speaker talks.
import { startDeck, dither } from '@engine';
import { theme } from './theme';
import './deck.css';
import content from './content.json';
import GROUND from './assets/contour.txt?raw';
import title from './slides/01-title';
import labsRace from './slides/02-labs-race';
import leaks from './slides/03-leaks';
import runsIt from './slides/04-runs-it';
import company from './slides/05-company';
import alternatives from './slides/06-alternatives';
import business from './slides/07-business';
import whereWeAre from './slides/08-where-we-are';

startDeck({
  content,
  slides: [title, labsRace, leaks, runsIt, company, alternatives, business, whereWeAre],
  // Fóir's 14 colours, lightest to darkest. Every pixel of the 3D scene becomes one of them.
  look: dither({ palette: ['#f2f3ee', '#e8ebe3', '#d9eedf', '#cbddcf', '#c2cabb', '#a7e2b6', '#8a9488', '#5dc07d', '#00a152', '#5a6558', '#22583a', '#2a3d2f', '#18221b', '#0f1a13'] }),
  ground: GROUND,   // foir.io's contour lines
  theme,
  images: import.meta.glob<string>('./images/*', { eager: true, import: 'default' }),
});
