// Build the garden hedge from six drawn bushes. Both sheets wrap without a seam:
// hedge.png (144 × 192) repeats in every direction, hedge-edge.png (72 × 192)
// repeats downwards and overlaps the meadow so nothing beneath looks cut, and
// hedge-row.png (144 × 48) repeats sideways.
import { PNG } from 'pngjs';
import { readFileSync, writeFileSync } from 'node:fs';
const source = PNG.sync.read(readFileSync('scripts/sprites/art/bushes.png'));
const bushes = [0, 1, 2, 3, 4, 5].map((n) => {
  const left = (n % 3) * 43,
    top = n < 3 ? 0 : 48;
  const pixels = [];
  for (let y = 0; y < 48; y++)
    for (let x = 0; x < 42; x++) {
      const i = ((top + y) * source.width + left + x) * 4;
      const [r, g, b] = source.data.subarray(i, i + 3);
      if (!(r > g + 18 && b > g + 18 && Math.abs(r - b) < 45)) pixels.push([x - 21, y - 24, r, g, b]);
    }
  return pixels;
});
const HEIGHT = 192;
const sheet = (width) => ({ png: new PNG({ width, height: HEIGHT }) });
function rows(count, pitch, paint) {
  for (let row = 0; row < count; row++) paint(row, row * pitch);
}
const kinds = [0, 2, 1, 0, 3, 2, 1, 0, 2, 4, 1, 0, 2, 1, 5, 0, 1, 2, 0];
const wall = sheet(144);
const edge = sheet(72);
// Periodic painting: draw three periods on a tall strip and keep the middle one.
function periodic(target, draw) {
  const width = target.png.width;
  const tall = new PNG({ width, height: HEIGHT * 3 });
  const plant = (kind, cx, cy, light, wrap) => {
    for (const [dx, dy, r, g, b] of bushes[kind]) {
      const x = wrap ? (cx + dx + width) % width : cx + dx;
      const y = cy + dy;
      if (x < 0 || x >= width || y < 0 || y >= HEIGHT * 3) continue;
      tall.data.set([r * light, g * light, b * (light + (1 - light) * 0.35), 255], (y * width + x) * 4);
    }
  };
  for (let period = 0; period < 3; period++) draw(plant, period * HEIGHT);
  tall.data.copy(target.png.data, 0, HEIGHT * width * 4, HEIGHT * 2 * width * 4);
}
periodic(wall, (plant, top) =>
  rows(12, 16, (row, y) => {
    for (let col = 0; col < 6; col++)
      plant(kinds[(row * 7 + col * 3) % kinds.length], col * 24 + (row % 2) * 12, top + y, 0.66, true);
  }),
);
periodic(edge, (plant, top) =>
  rows(6, 32, (row, y) => {
    plant(kinds[(row * 5 + 2) % kinds.length], 12, top + y - 16, 0.8);
    plant(kinds[(row * 3 + 1) % kinds.length], 16, top + y, 0.8);
    plant(kinds[(row * 4 + 4) % kinds.length], 36 + [0, 7, 2, 8, 4, -2][row], top + y, 1);
  }),
);
writeFileSync('public/assets/pages/hedge.png', PNG.sync.write(wall.png));
writeFileSync('public/assets/pages/hedge-edge.png', PNG.sync.write(edge.png));

// One row of bushes, wrapping left to right, for the garden gate.
const row = new PNG({ width: 144, height: 48 });
for (let pass = 0; pass < 2; pass++)
  for (let i = pass; i < 6; i += 2)
    for (const [dx, dy, r, g, b] of bushes[[0, 3, 2, 1, 4, 0][i]]) {
      const x = (i * 24 + 12 + dx + 144) % 144;
      const y = 22 + pass * 4 + dy;
      if (y >= 0 && y < 48) row.data.set([r, g, b, 255], (y * 144 + x) * 4);
    }
writeFileSync('public/assets/pages/hedge-row.png', PNG.sync.write(row));
