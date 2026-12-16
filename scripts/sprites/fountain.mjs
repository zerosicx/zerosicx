// Make four looping frames of moving water from the still fountain drawing.
import { PNG } from 'pngjs';
import { readFileSync, writeFileSync } from 'node:fs';
const art = PNG.sync.read(readFileSync('public/assets/pages/fountain.png'));
const [left, top, width, height] = [165, 64, 102, 108];
const sheet = new PNG({ width: width * 4, height });
for (let frame = 0; frame < 4; frame++)
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = ((top + y) * art.width + left + x) * 4;
      const [r, g, b] = art.data.subarray(i, i + 3);
      const falling = r > 168 && b > r + 8 && b >= g;
      const pool = !falling && b > r + 45 && b > 130;
      if (!falling && !pool) continue;
      let colour = [r, g, b];
      if (falling) colour = (y - frame * 2 + x * 3 + 800) % 8 < 4 ? [240, 252, 252] : [168, 220, 236];
      else if ((x + y * 2 + frame * 4) % 16 < 2 && (y * 7 + (x >> 3)) % 3 === 0) colour = [190, 232, 240];
      sheet.data.set([...colour, 255], (y * sheet.width + frame * width + x) * 4);
    }
writeFileSync('public/assets/pages/water.png', PNG.sync.write(sheet));
