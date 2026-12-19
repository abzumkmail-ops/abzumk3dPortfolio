// Naive surface nets: turns any signed-distance function into a closed triangle mesh.
// f(x,y,z) < 0 inside. Samples a grid from (x0,y0,z0) with step v and size nx*ny*nz cells.
export function surfaceNets(f, x0, y0, z0, nx, ny, nz, v) {
  const sx = nx + 1, sy = ny + 1, sz = nz + 1, val = new Float32Array(sx * sy * sz);
  const I = (i, j, k) => i + sx * (j + sy * k);
  for (let k = 0; k < sz; k++) for (let j = 0; j < sy; j++) for (let i = 0; i < sx; i++)
    val[I(i, j, k)] = f(x0 + i * v, y0 + j * v, z0 + k * v);
  const cellV = new Int32Array(nx * ny * nz).fill(-1), C = (i, j, k) => i + nx * (j + ny * k);
  const pos = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  const cv = new Float32Array(8);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    let m = 0;
    for (let c = 0; c < 8; c++) { cv[c] = val[I(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2 & 1))]; if (cv[c] < 0) m |= 1 << c; }
    if (m === 0 || m === 255) continue;
    let px = 0, py = 0, pz = 0, n = 0;
    for (const [a, b] of E) {
      if ((cv[a] < 0) === (cv[b] < 0)) continue;
      const t = cv[a] / (cv[a] - cv[b]);
      px += (a & 1) + ((b & 1) - (a & 1)) * t; py += (a >> 1 & 1) + ((b >> 1 & 1) - (a >> 1 & 1)) * t; pz += (a >> 2 & 1) + ((b >> 2 & 1) - (a >> 2 & 1)) * t; n++;
    }
    cellV[C(i, j, k)] = pos.length / 3;
    pos.push(x0 + (i + px / n) * v, y0 + (j + py / n) * v, z0 + (k + pz / n) * v);
  }
  const idx = [];
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (flip) idx.push(a, c, b, a, d, c); else idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 0; i < nx; i++) { // x edges
    const a = val[I(i, j, k)] < 0, b = val[I(i + 1, j, k)] < 0; if (a === b) continue;
    quad(cellV[C(i, j - 1, k - 1)], cellV[C(i, j, k - 1)], cellV[C(i, j, k)], cellV[C(i, j - 1, k)], !a);
  }
  for (let k = 1; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 1; i < nx; i++) { // y edges
    const a = val[I(i, j, k)] < 0, b = val[I(i, j + 1, k)] < 0; if (a === b) continue;
    quad(cellV[C(i - 1, j, k - 1)], cellV[C(i - 1, j, k)], cellV[C(i, j, k)], cellV[C(i, j, k - 1)], !a);
  }
  for (let k = 0; k < nz; k++) for (let j = 1; j < ny; j++) for (let i = 1; i < nx; i++) { // z edges
    const a = val[I(i, j, k)] < 0, b = val[I(i, j, k + 1)] < 0; if (a === b) continue;
    quad(cellV[C(i - 1, j - 1, k)], cellV[C(i, j - 1, k)], cellV[C(i, j, k)], cellV[C(i - 1, j, k)], !a);
  }
  return { pos: new Float32Array(pos), idx };
}

// Normals from the SDF gradient + fix triangle winding so faces point outward.
export function finishMesh(f, mesh, v) {
  const { pos, idx } = mesh, n = new Float32Array(pos.length), e = v * .5;
  for (let q = 0; q < pos.length; q += 3) {
    const x = pos[q], y = pos[q + 1], z = pos[q + 2];
    let gx = f(x + e, y, z) - f(x - e, y, z), gy = f(x, y + e, z) - f(x, y - e, z), gz = f(x, y, z + e) - f(x, y, z - e);
    const l = Math.hypot(gx, gy, gz) || 1; n[q] = gx / l; n[q + 1] = gy / l; n[q + 2] = gz / l;
  }
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
    const wx = pos[c] - pos[a], wy = pos[c + 1] - pos[a + 1], wz = pos[c + 2] - pos[a + 2];
    const cx = uy * wz - uz * wy, cy = uz * wx - ux * wz, cz = ux * wy - uy * wx;
    if (cx * (n[a] + n[b] + n[c]) + cy * (n[a + 1] + n[b + 1] + n[c + 1]) + cz * (n[a + 2] + n[b + 2] + n[c + 2]) < 0) { const s = idx[t + 1]; idx[t + 1] = idx[t + 2]; idx[t + 2] = s; }
  }
  mesh.nrm = n; return mesh;
}
