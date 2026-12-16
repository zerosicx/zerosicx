import { PNG } from 'pngjs';
import { readFileSync, writeFileSync } from 'node:fs';
const dir = 'public/assets/pages/';
const art = PNG.sync.read(readFileSync(dir + 'meadow.png'));
const hedge = new PNG({ width: 144, height: 576 });
// Vary the join across each row. Patches come from the dense bush near the
// top left, with the original outer pixels reflected at the garden edge.
for (let y = 0; y < 576; y++) {
  for (let x = 0; x < 144; x++) {
    const overlap = Math.round(6 + 4 * Math.sin(y / 6) + 2 * Math.sin(y / 2));
    const dx = x % 72;
    const sx = dx < overlap ? dx : 58 + ((dx + Math.floor(y / 12) * 9) % 69);
    const sy = dx < overlap ? y : 1 + ((y + Math.floor(x / 18) * 7) % 16);
    art.data.copy(hedge.data, (144 * y + x) * 4, (432 * sy + sx) * 4, (432 * sy + sx + 1) * 4);
  }
}
writeFileSync(dir + 'hedge.png', PNG.sync.write(hedge));
