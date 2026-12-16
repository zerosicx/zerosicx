import fs from 'node:fs';
import path from 'node:path';
import pngjs from 'pngjs';
import { PALETTE, type Colour } from './palette.ts';

const { PNG } = pngjs;

/** A palette-locked pixel canvas. `null` = transparent. */
export class Canvas {
  readonly w: number;
  readonly h: number;
  readonly px: (Colour | null)[];

  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.px = new Array(w * h).fill(null);
  }

  in(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }

  get(x: number, y: number): Colour | null {
    return this.in(x, y) ? this.px[y * this.w + x] : null;
  }

  set(x: number, y: number, c: Colour | null) {
    x = Math.round(x);
    y = Math.round(y);
    if (this.in(x, y)) this.px[y * this.w + x] = c;
  }

  each(fn: (x: number, y: number, c: Colour | null) => void) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) fn(x, y, this.get(x, y));
  }

  /**
   * Stamp a character grid. `key` maps characters to colours;
   * characters missing from the key (e.g. '.') are skipped.
   */
  grid(rows: string[], key: Record<string, Colour>, ox = 0, oy = 0) {
    rows.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (key[ch]) this.set(ox + x, oy + y, key[ch]);
      });
    });
    return this;
  }

  /** Copy another canvas on top of this one (transparent pixels skipped). */
  blit(src: Canvas, ox = 0, oy = 0) {
    src.each((x, y, c) => {
      if (c) this.set(ox + x, oy + y, c);
    });
    return this;
  }

  save(file: string) {
    const png = new PNG({ width: this.w, height: this.h });
    this.each((x, y, c) => {
      const i = (y * this.w + x) * 4;
      if (!c) return;
      const hex = PALETTE[c];
      png.data[i] = parseInt(hex.slice(1, 3), 16);
      png.data[i + 1] = parseInt(hex.slice(3, 5), 16);
      png.data[i + 2] = parseInt(hex.slice(5, 7), 16);
      png.data[i + 3] = 255;
    });
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, PNG.sync.write(png));
  }
}

// ─── Sheets ─────────────────────────────────────────────────────────────────

export type Frame = { name: string; canvas: Canvas };
export type TileEntry = { col: number; row: number; x: number; y: number; w: number; h: number };

/** Pack equal-size frames into a grid sheet; returns tilemaps.ts-style metadata. */
export function packSheet(frames: Frame[], columns: number) {
  const fw = frames[0].canvas.w;
  const fh = frames[0].canvas.h;
  const rows = Math.ceil(frames.length / columns);
  const sheet = new Canvas(fw * columns, fh * rows);
  const tiles: Record<string, TileEntry> = {};
  frames.forEach((f, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    sheet.blit(f.canvas, col * fw, row * fh);
    tiles[f.name] = { col, row, x: col * fw, y: row * fh, w: fw, h: fh };
  });
  return { sheet, meta: { columns, tileSize: { w: fw, h: fh }, tiles } };
}
