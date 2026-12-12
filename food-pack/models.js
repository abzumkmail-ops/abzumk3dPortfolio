// Food Pack: 20 stud-style food props. Front = +Z, Y up, rests on Y = 0. Real metres (chunky game size), scale 1.
export const PACK = { title: 'Food Pack', slug: 'food' };

const SQ = Math.SQRT2;
function stack(T, par, name, key, x, y, z, layers) {
  for (const [w, h, d, dx = 0, dz = 0, k] of layers) { T.b(par, name, k || key, w, h, d, x + dx, y + h / 2, z + dz); y += h; }
  return y;
}
// round slab (2 crossed boxes) lying flat, bottom at y
function disc(T, par, name, key, x, y, z, R, h, r = .72) {
  T.b(par, name, key, R, h, R * r, x, y + h / 2, z); T.b(par, name, key, R * r, h, R, x, y + h / 2, z); return y + h;
}
// rounded lump (3 crossed boxes) centred at (x, y, z)
function blob(T, par, name, key, x, y, z, W, H, D) {
  T.b(par, name, key, W * .8, H, D * .8, x, y, z); T.b(par, name, key, W, H * .62, D * .6, x, y, z); T.b(par, name, key, W * .6, H * .54, D, x, y, z);
}
// small flat bits scattered on a horizontal surface at height y (sprinkles, seeds, chips)
function bits(T, keys, cx, cz, rx, rz, y, n, s = .06, h = .03, avoid = 0) {
  for (let i = 0; i < n; i++) {
    let x, z; do { x = (T.r() - .5) * 2 * rx; z = (T.r() - .5) * 2 * rz; } while (Math.hypot(x / rx, z / rz) < avoid);
    T.b(null, 'bit', keys[i % keys.length], s, h, s * (.6 + T.r() * .6), cx + x, y + h / 2 - .01, cz + z, 0, T.r() * 1.5, 0);
  }
}

const D = (id, group, name, pal, build, more = {}) => ({ id, slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '_'), name, group, scale: 1, merge: true, pal, build, ...more });

export const DEFS = [
  // ===== Fast food =====
  D(1, 'Fast Food', 'Burger', { bun: '#e8a24a', bun2: '#d98a2e', patty: '#6b3a1e', cheese: '#ffcb1f', lettuce: '#5fd65a', tomato: '#ff3b3f', seed: '#fff4e0' }, (T) => {
    let y = disc(T, null, 'bun_bottom', 'bun2', 0, 0, 0, .9, .14);
    y = disc(T, null, 'lettuce', 'lettuce', 0, y, 0, 1.0, .05, .8);
    y = disc(T, null, 'patty', 'patty', 0, y, 0, .96, .14);
    T.b(null, 'cheese', 'cheese', .78, .04, .78, 0, y + .02, 0, 0, Math.PI / 4, 0); y += .04;
    y = disc(T, null, 'tomato', 'tomato', 0, y, 0, .86, .05);
    y = disc(T, null, 'bun_top', 'bun', 0, y, 0, .92, .14);
    y = disc(T, null, 'bun_top', 'bun', 0, y, 0, .78, .1);
    y = disc(T, null, 'bun_top', 'bun', 0, y, 0, .5, .06);
    for (const [x, z] of [[.2, .1], [-.15, .2], [.05, -.2], [-.25, -.08], [.28, -.18]]) T.b(null, 'seed', 'seed', .06, .03, .04, x, y - .07, z);
    for (const [x, z] of [[.18, .3], [-.25, .28], [.31, -.05]]) T.b(null, 'seed', 'seed', .06, .03, .04, x, y - .13, z);
  }),
  D(2, 'Fast Food', 'Pizza Slice', { crust: '#e09a4a', cheese: '#ffd23a', sauce: '#e8452c', pep: '#c81e2a', leaf: '#3aa84a' }, (T) => {
    // wedge pointing +Z: rows get narrower toward the tip
    for (let i = 0; i < 6; i++) {
      const w = 1.0 - i * .16, z = -.4 + i * .17;
      T.b(null, 'slice', 'sauce', w, .08, .17, 0, .04, z);
      T.b(null, 'cheese', 'cheese', w - .08, .05, .17, 0, .1, z + .005);
    }
    T.b(null, 'crust', 'crust', 1.1, .18, .2, 0, .09, -.55);
    for (const [x, z] of [[-.25, -.25], [.22, -.18], [0, .05], [-.08, .35]]) T.b(null, 'pepperoni', 'pep', .16, .04, .16, x, .135, z);
    T.b(null, 'basil', 'leaf', .1, .03, .06, .2, .13, .15, 0, .6, 0);
  }, { view: { yaw: .8, pitch: .45 } }),
  D(3, 'Fast Food', 'Hot Dog', { bun: '#e8a24a', bun2: '#d98a2e', dog: '#c8503a', mustard: '#ffd21f', ketchup: '#e8302c' }, (T) => {
    for (const s of T.LR) { T.b(null, 'bun', 'bun', 1.0, .24, .2, 0, .14, s * .14); T.b(null, 'bun', 'bun2', .94, .12, .14, 0, .3, s * .17); }
    T.b(null, 'bun_base', 'bun2', .96, .08, .3, 0, .04, 0);
    T.b(null, 'sausage', 'dog', 1.16, .18, .18, 0, .27, 0);
    for (const s of T.LR) T.b(null, 'sausage_end', 'dog', .06, .12, .12, s * .61, .27, 0);
    for (let i = 0; i < 5; i++) T.b(null, 'mustard', 'mustard', .14, .03, .06, -.36 + i * .18, .375, (i % 2 ? .04 : -.04), 0, i % 2 ? .5 : -.5, 0);
  }, { view2: { yaw: .1, pitch: .2 }, view: { yaw: .6, pitch: .4 } }),
  D(4, 'Fast Food', 'French Fries', { box: '#e8302c', box2: '#ffffff', fry: '#ffd23a', fry2: '#f0b82a' }, (T) => {
    const top = stack(T, null, 'carton', 'box', 0, 0, 0, [[.46, .2, .3], [.52, .2, .34], [.58, .2, .38]]);
    T.b(null, 'carton_band', 'box2', .5, .06, .04, 0, .3, .16);
    for (let i = 0; i < 11; i++) {
      const x = -.22 + (i % 6) * .088, z = i < 6 ? -.06 : .06, h = .3 + T.r() * .22;
      T.b(null, 'fry', i % 3 ? 'fry' : 'fry2', .07, h, .07, x + (i < 6 ? 0 : .04), top - .15 + h / 2, z, (T.r() - .5) * .2, 0, (T.r() - .5) * .3);
    }
  }),
  D(5, 'Fast Food', 'Taco', { shell: '#ffcb3a', shell2: '#e8a62a', meat: '#7a3f1e', lettuce: '#5fd65a', cheese: '#ffe680', tomato: '#ff3b3f' }, (T) => {
    // U-shaped shell standing upright, open to the top
    T.b(null, 'shell', 'shell2', 1.0, .14, .22, 0, .07, 0);
    for (const s of T.LR) { const g = T.g(null, 'shell_side', 0, .08, s * .08, s * .35, 0, 0); T.b(g, 'shell', 'shell', 1.0, .5, .08, 0, .25, 0); T.b(g, 'shell', 'shell2', .8, .06, .09, 0, .5, 0); }
    T.b(null, 'meat', 'meat', .9, .2, .24, 0, .24, 0);
    for (let i = 0; i < 6; i++) T.b(null, 'lettuce', 'lettuce', .14, .1, .14, -.38 + i * .15, .38, (i % 2 ? .06 : -.06), 0, .4 * i, 0);
    for (const [x, z] of [[-.25, 0], [.05, .05], [.3, -.03]]) T.b(null, 'tomato', 'tomato', .1, .08, .1, x, .46, z);
    for (const [x, z] of [[-.1, -.05], [.2, .06], [-.35, .06]]) T.b(null, 'cheese', 'cheese', .14, .03, .05, x, .44, z, 0, .7, 0);
  }, { view: { yaw: .55, pitch: .3 } }),
  D(6, 'Fast Food', 'Chicken Drumstick', { meat: '#c8742e', meat2: '#a85a22', bone: '#fff4e0' }, (T) => {
    blob(T, null, 'meat', 'meat', -.12, .24, 0, .66, .48, .5);
    T.b(null, 'meat', 'meat2', .34, .3, .32, .26, .2, 0);
    T.b(null, 'bone', 'bone', .38, .12, .12, .55, .2, 0);
    for (const s of T.LR) T.b(null, 'bone_knob', 'bone', .1, .12, .1, .76, .2, s * .07);
    for (const [x, z] of [[-.2, .22], [.05, .2], [-.35, -.1]]) T.b(null, 'crisp', 'meat2', .12, .06, .06, x, .48, z);
  }, { view2: { yaw: .1, pitch: .15 } }),
  D(7, 'Fast Food', 'Soda Cup', { cup: '#e8302c', cup2: '#ffffff', lid: '#ffffff', straw: '#ffd21f', straw2: '#e8302c' }, (T) => {
    let y = 0;
    [[.42, .2], [.46, .2, 'cup2'], [.5, .2], [.54, .2]].forEach(([w, h, k]) => { disc(T, null, 'cup', k || 'cup', 0, y, 0, w, h, .78); y += h; });
    y = disc(T, null, 'lid', 'lid', 0, y, 0, .6, .06, .78);
    y = disc(T, null, 'lid', 'lid', 0, y, 0, .4, .04, .78);
    const g = T.g(null, 'straw', .06, y - .04, 0, 0, 0, -.25);
    for (let i = 0; i < 4; i++) T.b(g, 'straw', i % 2 ? 'straw2' : 'straw', .08, .1, .08, 0, .05 + i * .1, 0);
  }),

  // ===== Sweets =====
  D(8, 'Sweets', 'Donut', { dough: '#e8a24a', icing: '#ff6fb0', s1: '#ffffff', s2: '#3fa9ff', s3: '#ffd23a', s4: '#5fd65a', hole: '#e8a24a' }, (T) => {
    const R = .9, t = .28, h = .2;
    for (const s of T.LR) { T.b(null, 'donut', 'dough', R, h, t, 0, h / 2, s * (R - t) / 2); T.b(null, 'donut', 'dough', t, h, R - 2 * t, s * (R - t) / 2, h / 2, 0); }
    for (const s of T.LR) { T.b(null, 'donut_round', 'dough', R - .16, h * .8, t, 0, h / 2, s * (R - t + .14) / 2 + s * .02); T.b(null, 'donut_round', 'dough', t, h * .8, R - .16, s * (R - t + .16) / 2, h / 2, 0); }
    const iy = h + .03;
    for (const s of T.LR) { T.b(null, 'icing', 'icing', R - .06, .06, t - .02, 0, iy, s * (R - t) / 2); T.b(null, 'icing', 'icing', t - .02, .06, R - 2 * t + .04, s * (R - t) / 2, iy, 0); }
    bits(T, ['s1', 's2', 's3', 's4'], 0, 0, .4, .4, iy + .03, 16, .07, .03, .55);
  }, { view: { yaw: .8, pitch: .5 } }),
  D(9, 'Sweets', 'Ice Cream Cone', { cone: '#e8a24a', cone2: '#c9822e', scoop1: '#ff9ac8', scoop2: '#8ff0c8', cherry: '#e8202c', stem: '#3aa84a', s1: '#ffffff', s2: '#ffd23a' }, (T) => {
    T.spike(null, 'cone', 'cone', .3, .75, 0, .75, 0, [0, -1, 0]);
    T.b(null, 'cone_rim', 'cone2', .46, .08, .46, 0, .78, 0);
    blob(T, null, 'scoop', 'scoop2', 0, .98, 0, .56, .34, .56);
    blob(T, null, 'scoop', 'scoop1', 0, 1.28, 0, .5, .32, .5);
    T.b(null, 'cherry', 'cherry', .14, .14, .14, 0, 1.51, 0); T.b(null, 'cherry_stem', 'stem', .03, .12, .03, .02, 1.62, 0, 0, 0, -.3);
    bits(T, ['s1', 's2'], 0, 0, .18, .18, 1.44, 6, .05, .03);
  }),
  D(10, 'Sweets', 'Cupcake', { wrap: '#3fa9ff', wrap2: '#7fd4ff', cake: '#c98f4f', frost: '#ff8ad0', frost2: '#ffc2e6', cherry: '#e8202c', s1: '#ffd23a', s2: '#5fd65a' }, (T) => {
    let y = 0;
    [[.48, .12], [.54, .12], [.6, .12]].forEach(([w, h], i) => { disc(T, null, 'wrapper', i % 2 ? 'wrap2' : 'wrap', 0, y, 0, w, h); y += h; });
    y = disc(T, null, 'cake', 'cake', 0, y, 0, .66, .06);
    for (const [w, h, k] of [[.68, .12, 'frost'], [.54, .12, 'frost2'], [.38, .12, 'frost'], [.2, .1, 'frost2']]) y = disc(T, null, 'frosting', k, 0, y, 0, w, h);
    T.b(null, 'cherry', 'cherry', .14, .14, .14, 0, y + .07, 0);
    bits(T, ['s1', 's2'], 0, 0, .25, .25, .6, 8, .05, .03, .7);
  }),
  D(11, 'Sweets', 'Cake Slice', { sponge: '#ffe0a6', cream: '#ffffff', jam: '#ff4a6a', frost: '#ff8ad0', berry: '#e8202c', leaf: '#3aa84a' }, (T) => {
    // wedge pointing +Z, layered sponge / jam / sponge / frosting
    const layers = [['sponge', .16], ['jam', .05], ['sponge', .16], ['cream', .05], ['sponge', .14], ['frost', .07]];
    for (let i = 0; i < 5; i++) {
      const w = .8 - i * .15, z = -.36 + i * .18; let y = 0;
      for (const [k, h] of layers) { T.b(null, 'cake', k, w, h, .18, 0, y + h / 2, z); y += h; }
    }
    T.b(null, 'back_frost', 'frost', .84, .66, .06, 0, .32, -.46);
    T.b(null, 'strawberry', 'berry', .16, .16, .16, 0, .71, -.3); T.b(null, 'leaf', 'leaf', .1, .04, .1, 0, .81, -.3, 0, .7, 0);
  }, { view: { yaw: .8, pitch: .3 } }),
  D(12, 'Sweets', 'Cookie', { dough: '#d9a05a', dough2: '#c98a44', chip: '#4a2a18' }, (T) => {
    disc(T, null, 'cookie', 'dough', 0, 0, 0, 1.0, .14);
    disc(T, null, 'cookie', 'dough2', 0, .14, 0, .84, .04);
    for (const [x, z] of [[.2, .15], [-.22, .2], [.05, -.25], [-.3, -.15], [.32, -.1], [0, .02], [.15, .38], [-.12, -.4]]) T.b(null, 'chip', 'chip', .1, .07, .1, x, .19, z);
    for (const [x, z] of [[.5, .05], [-.12, .5]]) T.b(null, 'chip', 'chip', .08, .07, .08, x, .08, z);
  }, { view: { yaw: .8, pitch: .5 } }),
  D(13, 'Sweets', 'Pancake Stack', { plate: '#ffffff', cake: '#e8a24a', cake2: '#d98a2e', butter: '#ffe680', syrup: '#8a4a1e' }, (T) => {
    let y = disc(T, null, 'plate', 'plate', 0, 0, 0, 1.1, .05);
    for (let i = 0; i < 4; i++) y = disc(T, null, 'pancake', i % 2 ? 'cake2' : 'cake', (i % 2 ? .02 : -.02), y, (i % 2 ? -.02 : .02), .8, .1);
    T.b(null, 'syrup', 'syrup', .6, .03, .6, 0, y + .01, 0, 0, .3, 0);
    for (const [x, z, h] of [[.3, .2, .2], [-.28, .25, .14], [.05, -.38, .24]]) T.b(null, 'syrup_drip', 'syrup', .08, h, .05, x, y - h / 2, z);
    T.b(null, 'butter', 'butter', .18, .1, .18, 0, y + .07, 0);
  }, { view: { yaw: .8, pitch: .35 } }),
  D(14, 'Sweets', 'Popsicle', { pop: '#ff4a6a', pop2: '#ffd23a', stick: '#e8c48a' }, (T) => {
    T.b(null, 'stick', 'stick', .1, .4, .05, 0, .2, 0);
    stack(T, null, 'popsicle', 'pop2', 0, .3, 0, [[.4, .3, .16], [.4, .3, .16, 0, 0, 'pop'], [.32, .1, .16, 0, 0, 'pop']]);
    T.b(null, 'bite', 'pop', .1, .1, .17, .2, .95, 0);
  }, { view2: { yaw: 0, pitch: .05 }, view: { yaw: .5, pitch: .15 } }),

  // ===== Fruit & veg =====
  D(15, 'Fruit', 'Apple', { apple: '#ff3b3f', apple2: '#e8252c', stem: '#6b4225', leaf: '#4fc24a', shine: '#ffffff' }, (T) => {
    blob(T, null, 'apple', 'apple', 0, .32, 0, .7, .56, .7);
    T.b(null, 'apple_bottom', 'apple2', .36, .06, .36, 0, .03, 0);
    T.b(null, 'stem', 'stem', .05, .18, .05, 0, .66, 0, 0, 0, .2);
    T.b(null, 'leaf', 'leaf', .2, .04, .1, .1, .7, 0, 0, 0, -.4);
  }),
  D(16, 'Fruit', 'Banana', { peel: '#ffd23a', peel2: '#f0b82a', tip: '#6b4225' }, (T) => {
    // stepped curve along X
    const seg = [[-.48, .22, .12], [-.32, .12, .16], [-.16, .06, .18], [0, .04, .18], [.16, .06, .18], [.32, .12, .16], [.48, .22, .12]];
    seg.forEach(([x, y, w], i) => T.b(null, 'banana', i % 2 ? 'peel2' : 'peel', .17, w, w, x, y + w / 2, 0));
    T.b(null, 'banana_tip', 'tip', .06, .06, .06, -.58, .32, 0); T.b(null, 'banana_stem', 'peel2', .06, .1, .08, .58, .36, 0);
  }, { view2: { yaw: .05, pitch: .1 }, view: { yaw: .4, pitch: .25 } }),
  D(17, 'Fruit', 'Watermelon Slice', { rind: '#2fa84a', rind2: '#5fd65a', white: '#f4ffe0', flesh: '#ff4a5a', seed: '#2b1d22' }, (T) => {
    // half-disc standing up, facing +Z
    const cols = [.18, .3, .38, .42, .38, .3, .18];
    cols.forEach((h, i) => {
      const x = (i - 3) * .15;
      T.b(null, 'rind', 'rind', .15, .07, .18, x, .035, 0);
      T.b(null, 'rind', 'white', .15, .04, .17, x, .09, 0);
      T.b(null, 'flesh', 'flesh', .15, h, .16, x, .11 + h / 2, 0);
    });
    for (const s of T.LR) { T.b(null, 'rind_side', 'rind2', .06, .16, .17, s * .55, .12, 0); }
    for (const [x, y] of [[-.3, .2], [-.15, .33], [0, .26], [.15, .34], [.3, .2], [0, .42]]) T.b(null, 'seed', 'seed', .05, .07, .03, x, y, .085);
  }, { view2: { yaw: 0, pitch: .05 }, view: { yaw: .45, pitch: .15 } }),
  D(18, 'Fruit', 'Carrot', { carrot: '#ff8a1f', carrot2: '#e8701a', leaf: '#4fc24a', leaf2: '#3aa84a' }, (T) => {
    const segs = [[.26, .22], [.22, .2], [.18, .18], [.13, .16], [.08, .14]];
    let x = -.4;
    segs.forEach(([w, l], i) => { T.b(null, 'carrot', i % 2 ? 'carrot2' : 'carrot', l, w, w, x + l / 2, .15, 0); x += l; });
    for (const [ry, rz, k] of [[0, .5, 'leaf'], [.6, .3, 'leaf2'], [-.6, .3, 'leaf2']]) { const g = T.g(null, 'leaves', -.4, .15, 0, 0, ry, rz + .5); T.b(g, 'leaf', k, .06, .4, .1, 0, .2, 0); }
  }, { view2: { yaw: .1, pitch: .15 }, view: { yaw: .6, pitch: .3 } }),
  D(19, 'Fruit', 'Cheese Wedge', { cheese: '#ffcb1f', cheese2: '#ffe066', hole: '#e0a010', rind: '#f0b020' }, (T) => {
    for (let i = 0; i < 5; i++) { const w = .9 - i * .17; T.b(null, 'cheese', 'cheese', w, .42, .18, 0, .21, -.36 + i * .18); }
    T.b(null, 'cheese_top', 'cheese2', .86, .04, .3, 0, .43, -.3);
    T.b(null, 'rind', 'rind', .94, .44, .06, 0, .22, -.46);
    for (const [x, y, z] of [[.36, .25, -.3], [.27, .12, -.05], [-.36, .28, -.18], [-.22, .12, .1]]) T.b(null, 'hole', 'hole', .04, .1, .1, Math.sign(x) * (Math.abs(x) + .02), y, z);
    for (const [x, z] of [[-.15, -.32], [.2, -.4]]) T.b(null, 'hole', 'hole', .12, .03, .1, x, .44, z);
  }, { view: { yaw: .8, pitch: .3 } }),
  D(20, 'Fast Food', 'Sushi Platter', { board: '#c98f4f', board2: '#8a5a34', nori: '#1f3a2a', rice: '#ffffff', salmon: '#ff8a5a', salmon2: '#ffc2a6', cucumber: '#5fd65a', stick: '#e8c48a' }, (T) => {
    T.b(null, 'board', 'board', 1.3, .08, .7, 0, .1, 0);
    for (const s of T.LR) T.b(null, 'board_foot', 'board2', .14, .06, .6, s * .5, .03, 0);
    // two maki rolls
    for (const [x, k] of [[-.4, 'salmon'], [-.08, 'cucumber']]) {
      disc(T, null, 'maki', 'nori', x, .14, 0, .3, .24);
      disc(T, null, 'maki_rice', 'rice', x, .38, 0, .24, .03);
      T.b(null, 'maki_fill', k, .1, .04, .1, x, .415, 0);
    }
    // nigiri
    T.b(null, 'nigiri_rice', 'rice', .38, .14, .2, .35, .21, .05);
    T.b(null, 'nigiri_fish', 'salmon', .44, .07, .24, .35, .31, .05);
    for (const x of [.22, .35, .48]) T.b(null, 'fish_stripe', 'salmon2', .03, .02, .25, x, .35, .05);
    // chopsticks
    for (const s of T.LR) T.b(null, 'chopstick', 'stick', 1.1, .04, .04, 0, .16, -.28 + s * .04, 0, .1, 0);
  }, { view2: { yaw: .05, pitch: .25 }, view: { yaw: .7, pitch: .4 } }),
];
