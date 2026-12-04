// The shape of a deck's content.json, checked when the deck loads. Each slide checks its own copy with
// the schema it passes to defineSlide(), so a missing or misspelt field fails loudly, naming the slide.
import { z } from 'zod';
import type { Slide, SlideContext } from './types';

export const ImageRef = z.object({
  /** A file in the deck's images/ folder, or a full URL. */
  src: z.string().min(1),
  alt: z.string(),
  w: z.number().positive(),
  h: z.number().positive(),
});
export type ImageRef = z.infer<typeof ImageRef>;

export const DeckMeta = z.object({
  /** Short and unique: it names the channel the two windows talk over. */
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  /** The time you have, in seconds. The speaker's clock turns red past it. */
  target: z.number().int().positive(),
  /** One more line for the speaker's controls note, such as what clicking does. */
  hint: z.string().optional(),
});
export type DeckMeta = z.infer<typeof DeckMeta>;

export const SlideEntry = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** The slide's tab. */
  title: z.string().min(1),
  /** About how long the words take to say, in seconds. */
  secs: z.number().positive(),
  /** The slide's own words on screen. Its schema is in its slide file. */
  copy: z.unknown(),
  images: z.record(z.string(), ImageRef).optional(),
  /** What to say. [Press → here.] marks each hold; [Press → to start.] at the front means it waits to begin. */
  say: z.string(),
  /** What the scene shows, for screen readers. */
  label: z.string(),
});
export type SlideEntry = z.infer<typeof SlideEntry>;

export const DeckContent = z.object({ deck: DeckMeta, slides: z.array(SlideEntry).min(1) });
export type DeckContent = z.infer<typeof DeckContent>;

/** A headline: the first line in ink, the second in the accent colour. */
export const Headline = z.tuple([z.string(), z.string()]);
export type Headline = z.infer<typeof Headline>;

/** A slide, ready for the deck: its copy schema and its factory, typed together. */
export interface SlideDef {
  /** Check the copy and build the slide. */
  create(ctx: SlideContext<unknown>): Slide;
}

/** Pair a slide's copy schema with its factory. The factory gets copy already checked and typed. */
export function defineSlide<S extends z.ZodType>(schema: S, make: (ctx: SlideContext<z.output<S>>) => Slide): SlideDef {
  return {
    create(ctx) {
      const r = schema.safeParse(ctx.copy);
      if (!r.success) throw new Error(`content.json: slide "${ctx.entry.id}" copy doesn't match its schema.\n${z.prettifyError(r.error)}`);
      return make({ ...ctx, copy: r.data });
    },
  };
}

/** Check a whole content.json. */
export function parseContent(raw: unknown): DeckContent {
  const r = DeckContent.safeParse(raw);
  if (!r.success) throw new Error(`content.json doesn't match the deck schema.\n${z.prettifyError(r.error)}`);
  return r.data;
}
