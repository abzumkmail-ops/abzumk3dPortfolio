// Texture loader for the original block.png (stand-in for the pack's golem-build.js exports).
// block.png is a transparent shading overlay (alpha only). For the three.js preview and icons it is
// composited over white, so material colour x texture gives the tinted stud look. The FBX exports
// embed the untouched file (in Roblox the part colour shows through the transparent areas).
import * as THREE from 'three';

let _tex = null, _p = null;
export function textureReady() {
  if (!_p) _p = new Promise((done) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const g = c.getContext('2d'); g.fillStyle = '#ffffff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0);
      const t = new THREE.CanvasTexture(c);
      t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; _tex = t; done(t);
    };
    img.onerror = () => done(null);
    img.src = './textures/block.png';
  });
  return _p;
}
export const blockTex = () => _tex;
