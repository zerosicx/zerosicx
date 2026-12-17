// Trace the approved art in its original 576 × 432 coordinate system. The
// untouched room stays underneath, so an empty layer is a pixel-perfect no-op.
import { PNG } from 'pngjs';
import { readFileSync, writeFileSync } from 'node:fs';
const dir = 'public/assets/pages/';
const base = PNG.sync.read(readFileSync(dir + 'room.png'));
const shapes = {
  bed: [
    [39, 349],
    [45, 349],
    [45, 341],
    [53, 341],
    [53, 349],
    [76, 345],
    [103, 345],
    [127, 350],
    [127, 341],
    [135, 341],
    [140, 346],
    [140, 385],
    [131, 385],
    [131, 377],
    [51, 377],
    [51, 386],
    [42, 386],
  ],
  blanket: [
    [41, 306],
    [53, 300],
    [90, 297],
    [129, 302],
    [141, 308],
    [141, 363],
    [39, 363],
  ],
  head: [
    [42, 251],
    [51, 247],
    [54, 256],
    [78, 249],
    [96, 247],
    [125, 255],
    [129, 247],
    [139, 249],
    [139, 342],
    [41, 342],
  ],
  tea: [
    [398, 294],
    [405, 292],
    [429, 292],
    [438, 288],
    [453, 288],
    [459, 293],
    [466, 294],
    [466, 336],
    [463, 337],
    [463, 351],
    [456, 351],
    [456, 337],
    [408, 337],
    [408, 351],
    [400, 351],
    [400, 336],
    [398, 335],
  ],
  chair: [
    [456, 174],
    [461, 166],
    [485, 165],
    [496, 172],
    [496, 229],
    [492, 232],
    [488, 212],
    [464, 212],
    [463, 232],
    [458, 232],
  ],
  // The backrest and its posts, drawn over whoever is sitting in the chair.
  'chair-back': [
    [464, 166],
    [489, 166],
    [489, 167],
    [491, 167],
    [491, 168],
    [493, 168],
    [493, 170],
    [494, 170],
    [494, 172],
    [495, 172],
    [495, 174],
    [496, 174],
    [496, 190],
    [495, 190],
    [495, 191],
    [494, 191],
    [494, 192],
    [493, 192],
    [493, 194],
    [492, 194],
    [492, 207],
    [487, 207],
    [487, 194],
    [466, 194],
    [466, 207],
    [461, 207],
    [461, 194],
    [460, 194],
    [460, 192],
    [459, 192],
    [459, 191],
    [458, 191],
    [458, 190],
    [457, 190],
    [457, 174],
    [458, 174],
    [458, 172],
    [459, 172],
    [459, 170],
    [460, 170],
    [460, 168],
    [462, 168],
    [462, 167],
    [464, 167],
  ],
  basket: [
    [144, 368],
    [152, 365],
    [181, 365],
    [191, 368],
    [188, 388],
    [180, 398],
    [154, 398],
    [145, 390],
  ],
  plant: [
    [31, 183],
    [42, 186],
    [51, 181],
    [61, 181],
    [53, 195],
    [63, 208],
    [59, 214],
    [54, 210],
    [55, 228],
    [51, 235],
    [39, 235],
    [35, 230],
    [36, 214],
    [30, 218],
    [30, 196],
    [35, 193],
  ],
  palm: [
    [483, 367],
    [492, 370],
    [496, 350],
    [503, 364],
    [511, 346],
    [517, 349],
    [513, 325],
    [526, 334],
    [534, 314],
    [540, 316],
    [536, 343],
    [546, 339],
    [542, 356],
    [546, 372],
    [540, 366],
    [539, 391],
    [532, 398],
    [518, 396],
    [513, 382],
    [507, 398],
    [494, 399],
    [489, 393],
  ],
  leaves: [
    [378, 166],
    [390, 159],
    [384, 146],
    [399, 152],
    [406, 143],
    [416, 145],
    [411, 160],
    [419, 165],
    [415, 182],
    [411, 180],
    [410, 192],
    [405, 197],
    [392, 196],
    [389, 189],
    [390, 175],
    [380, 176],
  ],
};
const yardShapes = {
  tree: [[440, 184], [550, 184], [572, 232], [572, 302], [522, 302], [520, 354], [464, 354], [474, 312], [468, 302], [416, 302], [412, 246]],
  swing: [[338, 168], [424, 190], [430, 246], [410, 272], [392, 272], [390, 254], [346, 240], [342, 250], [326, 250]],
  mailbox: [[56, 96], [88, 96], [88, 152], [56, 152]],
  'lantern-left': [[220, 344], [248, 344], [250, 398], [218, 398]],
  'lantern-right': [[328, 344], [356, 344], [358, 398], [326, 398]],
};
const lawn = (r, g, b) => g > r + 12 && g > b + 12 && g > 95;
function trace(base, shapes, prefix, dropLawn) {
  for (const [name, points] of Object.entries(shapes)) {
    const layer = new PNG({ width: base.width, height: base.height });
    for (let y = 0; y < base.height; y++) {
      const xs = [];
      points.forEach(([a, b], i) => {
        const [c, d] = points[(i + 1) % points.length];
        if (b > y !== d > y) xs.push(Math.round(a + ((y - b) * (c - a)) / (d - b)));
      });
      xs.sort((a, b) => a - b);
      for (let i = 0; i < xs.length; i += 2) {
        const start = (y * base.width + xs[i]) * 4;
        base.data.copy(layer.data, start, start, (y * base.width + xs[i + 1]) * 4);
      }
    }
    if (dropLawn) clearLawn(layer, name === 'swing');
    writeFileSync(dir + prefix + name + '.png', PNG.sync.write(layer));
  }
}
// Remove grass around an object, working inwards from its traced outline. The swing
// also shows grass through its frame, so there every green pixel goes.
function clearLawn({ data, width, height }, everywhere) {
  const green = (i) => data[i * 4 + 3] && lawn(data[i * 4], data[i * 4 + 1], data[i * 4 + 2]);
  const queue = [];
  for (let i = 0; i < width * height; i++) {
    if (!green(i)) continue;
    const edge = [i - 1, i + 1, i - width, i + width].some((n) => !data[n * 4 + 3]);
    if (everywhere || edge) queue.push(i);
  }
  while (queue.length) {
    const i = queue.pop();
    if (!green(i)) continue;
    data[i * 4 + 3] = 0;
    queue.push(i - 1, i + 1, i - width, i + width);
  }
  // Keep the object and drop loose petals, stones and leaves around it.
  const seen = new Uint8Array(width * height);
  const pieces = [];
  for (let i = 0; i < width * height; i++) {
    if (seen[i] || !data[i * 4 + 3]) continue;
    const piece = [i];
    seen[i] = 1;
    for (let k = 0; k < piece.length; k++)
      for (const n of [piece[k] - 1, piece[k] + 1, piece[k] - width, piece[k] + width])
        if (!seen[n] && data[n * 4 + 3]) {
          seen[n] = 1;
          piece.push(n);
        }
    pieces.push(piece);
  }
  pieces.sort((a, b) => b.length - a.length);
  for (const piece of pieces.slice(1)) for (const i of piece) data[i * 4 + 3] = 0;
}
trace(base, shapes, 'layer-', false);
const yard = PNG.sync.read(readFileSync(dir + 'yard.png'));
trace(yard, yardShapes, 'yard-', true);

// The cottage doors, folded back to show the dark hall and a warm floor.
const open = new PNG({ width: yard.width, height: yard.height });
const [l, r, t, b] = [263, 314, 66, 135];
for (let y = t; y < b; y++)
  for (let x = l; x < r; x++) {
    const leaf = x < l + 8 ? l + (x - l) * 3 : x >= r - 8 ? r - 1 - (r - 1 - x) * 3 : -1;
    const at = (y * yard.width + x) * 4;
    if (leaf < 0) open.data.set(y > b - 14 ? [155, 106, 76, 255] : y > b - 18 ? [122, 78, 66, 255] : [59, 32, 54, 255], at);
    else yard.data.copy(open.data, at, (y * yard.width + leaf) * 4, (y * yard.width + leaf + 1) * 4);
  }
writeFileSync(dir + 'yard-door.png', PNG.sync.write(open));

// The room's own doors, ajar then folded back, with the garden step outside.
const frames = new PNG({ width: 116, height: 24 });
[18, 8].forEach((leaf, f) => {
  for (let y = 0; y < 24; y++)
    for (let x = 0; x < 58; x++) {
      const side = Math.min(x, 57 - x);
      const folded = Math.floor((side * 29) / leaf);
      const [from, sx, sy] =
        side < leaf ? [base, 259 + (x < 29 ? folded : 57 - folded), 408 + y] : [yard, 259 + x, 135 + y];
      const at = (sy * from.width + sx) * 4;
      from.data.copy(frames.data, (y * 116 + f * 58 + x) * 4, at, at + 4);
    }
});
writeFileSync(dir + 'room-door.png', PNG.sync.write(frames));
