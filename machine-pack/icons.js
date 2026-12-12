// Two transparent 512x512 icon renders per model: icon_1 hero 3/4, icon_2 side profile.
import * as THREE from 'three';

export function makeIconRenderer() {
  const S = 900; // render big, then crop down
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.setSize(S, S, false);
  r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  r.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x4a5a80, 2.0));
  const key = new THREE.DirectionalLight(0xffffff, 2.4); key.position.set(3, 6, 5); scene.add(key);
  const fill = new THREE.DirectionalLight(0xbfe0ff, 1.0); fill.position.set(-5, 2, 3); scene.add(fill);
  const cam = new THREE.PerspectiveCamera(24, 1, .1, 200);

  return {
    async render(root, def, out = 512) {
      const views = [{ yaw: 1.05, pitch: .22, ...(def.view || {}) }, { yaw: Math.PI / 2, pitch: .04, ...(def.view2 || {}) }];
      const parent = root.parent; scene.add(root);
      const res = [];
      for (const v of views) {
        root.rotation.y = v.yaw; root.updateMatrixWorld(true);
        const sph = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere());
        const d = sph.radius / Math.sin(cam.fov * Math.PI / 360) * 1.02;
        cam.position.set(sph.center.x, sph.center.y + Math.sin(v.pitch) * d, sph.center.z + Math.cos(v.pitch) * d);
        cam.lookAt(sph.center);
        r.render(scene, cam);
        const c = document.createElement('canvas'); c.width = c.height = S;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(r.domElement, 0, 0);
        const px = g.getImageData(0, 0, S, S).data;
        let x0 = S, y0 = S, x1 = 0, y1 = 0;
        for (let y = 0; y < S; y += 2) for (let x = 0; x < S; x += 2) if (px[(y * S + x) * 4 + 3] > 8) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
        const side = Math.max(x1 - x0, y1 - y0) * 1.08 + 4, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
        const o = document.createElement('canvas'); o.width = o.height = out;
        o.getContext('2d').drawImage(c, cx - side / 2, cy - side / 2, side, side, 0, 0, out, out);
        const blob = await new Promise((ok) => o.toBlob(ok, 'image/png'));
        res.push(new Uint8Array(await blob.arrayBuffer()));
      }
      root.rotation.y = 0; root.updateMatrixWorld(true);
      scene.remove(root); if (parent) parent.add(root);
      return res;
    },
    dispose() { r.dispose(); r.forceContextLoss(); },
  };
}
