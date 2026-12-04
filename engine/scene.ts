// Building blocks for a scene: materials, a mesh helper, and a lit world with a floor and a camera.
import { THREE, W, H, type Vec3 } from './core';
/** A matte material, lit by the scene. */
export const lam = (color: THREE.ColorRepresentation): THREE.MeshLambertMaterial => new THREE.MeshLambertMaterial({ color });
/** A flat material that ignores light: screens, LEDs, glows. */
export const basic = (color: THREE.ColorRepresentation): THREE.MeshBasicMaterial => new THREE.MeshBasicMaterial({ color });

/** A mesh that casts and takes shadows, added to parent at pos. */
export function mesh<G extends THREE.BufferGeometry, M extends THREE.Material>(geo: G, mat: M, parent: THREE.Object3D, pos: Vec3 = [0, 0, 0]): THREE.Mesh<G, M> {
  const m = new THREE.Mesh(geo, mat); m.position.set(...pos); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
}

export interface World { scene: THREE.Scene; cam: THREE.PerspectiveCamera; sun: THREE.DirectionalLight }

/** A scene with soft light, one shadow-casting sun, a floor that only shows shadows, and a camera.
    Layer 1 is the cast pass (drawn above pinned screens), so the lights light both. */
export function world(): World {
  const scene = new THREE.Scene();
  const hemi = new THREE.HemisphereLight(0xffffff, 0xb9c4b3, 2.1);
  const sun = new THREE.DirectionalLight(0xffffff, 2.6);
  sun.position.set(-4, 9, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 34 });
  for (const l of [hemi, sun]) { l.layers.enable(1); scene.add(l); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.32 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const cam = new THREE.PerspectiveCamera(26, W / H, 0.1, 100);
  return { scene, cam, sun };
}
