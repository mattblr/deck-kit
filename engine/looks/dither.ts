// The dithered look: the scene renders small (one pixel per px stage pixels), then every pixel goes to
// the nearest colour in the palette through a 4x4 ordered (Bayer) threshold. Shadows are dithered too.
import { THREE, V3 } from '../core';
import type { Look, Pass } from './types';

const FRAG = (n: number): string => `
  uniform sampler2D tex; uniform vec3 pal[${n}]; uniform vec3 shadowCol; uniform float spread; varying vec2 vUv;
  float b2(vec2 a){ a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
  float b4(vec2 a){ return b2(0.5 * a) * 0.25 + b2(a); }
  void main(){
    vec4 c = texture2D(tex, vUv);
    float b = b4(gl_FragCoord.xy);
    if (c.a < 0.99) { gl_FragColor = (c.a > 0.03 + b * 0.5) ? vec4(shadowCol, 1.0) : vec4(0.0); return; }
    vec3 s = pow(max(c.rgb, 0.0), vec3(1.0 / 2.2)) + (b - 0.5) * spread;
    vec3 best = pal[0]; float bd = 1e9;
    for (int i = 0; i < ${n}; i++) {
      vec3 d = s - pal[i]; float r = 0.5 * (s.r + pal[i].r);
      float dist = (2.0 + r) * d.r * d.r + 4.0 * d.g * d.g + (3.0 - r) * d.b * d.b;
      if (dist < bd) { bd = dist; best = pal[i]; }
    }
    gl_FragColor = vec4(best, 1.0);
  }`;

export interface DitherOptions {
  /** CSS hex colours, such as '#f2f3ee'. Every pixel of the scene becomes one of them. */
  palette: readonly string[];
  /** Stage pixels per dither pixel. */
  px?: number;
  /** The colour dithered shadows take, as 0 to 1 RGB. */
  shadow?: readonly [number, number, number];
  /** How far the threshold pushes a pixel before it snaps: higher mixes neighbouring colours more. */
  spread?: number;
}

export function dither({ palette, px = 3, shadow = [0.80, 0.83, 0.78], spread = 0.11 }: DitherOptions): Look {
  if (palette.length === 0) throw new Error('dither() needs at least one colour.');
  const pal = palette.map(h => new V3().fromArray(new THREE.Color(h).convertLinearToSRGB().toArray()));
  const postCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    px, smooth: false,
    // A small render target, then the palette shader onto the canvas.
    pass(rw: number, rh: number): Pass {
      const rt = new THREE.WebGLRenderTarget(rw, rh, { magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter });
      const m = new THREE.ShaderMaterial({ uniforms: { tex: { value: rt.texture }, pal: { value: pal }, shadowCol: { value: new V3(...shadow) }, spread: { value: spread } },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: FRAG(pal.length), depthTest: false, depthWrite: false });
      const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m));
      return (r, scene, cam) => { r.setRenderTarget(rt); r.render(scene, cam); r.setRenderTarget(null); r.render(s, postCam); };
    },
  };
}
