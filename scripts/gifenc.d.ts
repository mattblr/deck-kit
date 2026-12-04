// Types for gifenc 1.0, which ships none: only the parts scripts/capture.ts uses.
declare module 'gifenc' {
  /** Colours as [r, g, b], at most 256 of them. */
  export type Palette = [number, number, number][];
  export type Format = 'rgb565' | 'rgb444' | 'rgba4444';
  export interface FrameOptions {
    /** On the first frame it's the global palette; on any other it adds a local one. */
    palette?: Palette;
    /** In milliseconds. */
    delay?: number;
    transparent?: boolean;
    transparentIndex?: number;
    /** 0 loops forever, -1 plays once. */
    repeat?: number;
    /** 1 keeps the frame in place, so the next frame's transparent pixels show it. */
    dispose?: number;
  }
  export interface Encoder {
    writeFrame(index: Uint8Array, width: number, height: number, options?: FrameOptions): void;
    finish(): void;
    bytes(): Uint8Array;
  }
  // It's a CommonJS module, so in Node everything comes through the default export.
  const gifenc: {
    GIFEncoder(options?: { auto?: boolean; initialCapacity?: number }): Encoder;
    quantize(rgba: Uint8Array, maxColors: number, options?: { format?: Format }): Palette;
    applyPalette(rgba: Uint8Array, palette: Palette, format?: Format): Uint8Array;
  };
  export default gifenc;
}
