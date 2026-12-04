// The contract between the engine and a slide.
import type { THREE } from './core';
import type { DeckMeta, ImageRef, SlideEntry } from './content';

/** The pointer over the stage. x and y run -1 to 1 and ease towards tx and ty. */
export interface Pointer { x: number; y: number; tx: number; ty: number; inside: boolean }

/** What a slide's update() gets each frame. */
export interface Frame {
  /** The playhead, in seconds from the slide's start. Everything that tells the story is worked out from this. */
  t: number;
  /** Seconds since the last frame. */
  dt: number;
  /** The wall clock, in seconds. It keeps going while the playhead holds: use it for idle life (breathing, a race that keeps running). */
  clock: number;
  ptr: Pointer;
  /** A hop height, when someone clicks something pickable. */
  hopClick: number;
  /** True for a moment after a click: a character can wink. */
  wink: boolean;
}

/** Raycast the pointer event into a list of objects in the current slide's scene. */
export type PickFn = (e: PointerEvent, list: readonly THREE.Object3D[]) => THREE.Intersection | undefined;

/** A slide, as its factory returns it. */
export interface Slide {
  scene: THREE.Scene;
  cam: THREE.PerspectiveCamera;
  /** The slide's timings. The engine only reads end; the rest are the slide's own. */
  T: { readonly end: number };
  /** Times the playhead stops for the speaker to talk; → carries on. One per [Press →] in the words. */
  holds: readonly number[];
  /** Times → and ← step between. Include 0, every hold and T.end. */
  beats: readonly number[];
  /** Run the text pass, for words painted on faces with faceText(). */
  text?: boolean;
  /** Objects that answer a click with a hop and a wink. */
  pickable?(): THREE.Object3D[];
  /** Called when the playhead jumps, so characters snap their paws rather than glide. */
  jump?(): void;
  /** Called as the pointer moves; return true to show a pointer cursor. */
  hover?(e: PointerEvent, pick: PickFn): boolean;
  leave?(): void;
  /** Pose the scene for this frame. */
  update(f: Frame): void;
  /** After the render: pin HTML onto the scene and place labels. */
  pin(): void;
}

/** What a slide's factory gets. Copy is the slide's own copy, already checked against its schema. */
export interface SlideContext<Copy> {
  copy: Copy;
  /** The slide's entry in content.json: id, title, words and images. */
  entry: SlideEntry;
  deck: DeckMeta;
  /** Words over everything: headlines, figures, cards. */
  copyLayer: HTMLDivElement;
  /** HTML pinned to the scene, drawn under the cast: screens, labels, panels. */
  sceneLayer: HTMLDivElement;
  /** One of the slide's images, with src resolved to a URL. */
  img(key: string): ImageRef;
}
