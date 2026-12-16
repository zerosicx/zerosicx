import { Canvas, type Frame } from './lib.ts';
import type { Colour } from './palette.ts';

const T = 16;

const rect = (c: Canvas, x: number, y: number, w: number, h: number, col: Colour) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) c.set(i, j, col);
};

/**
 * Two-panel sliding shoji door, 32×16. The panels part from the middle and
 * slide behind the wall; `behind` is what shows through the opening.
 */
function door(open: number, behind: Colour) {
  const c = new Canvas(32, T);
  rect(c, 0, 0, 32, T, behind);
  const panel = (x0: number) => {
    rect(c, x0, 0, 16, T, 'wood1');
    rect(c, x0 + 2, 2, 12, 11, 'cream2');
    rect(c, x0 + 2, 2, 12, 1, 'cream0');
    rect(c, x0 + 2, 7, 12, 1, 'wood2'); // kumiko lattice
    rect(c, x0 + 7, 2, 1, 11, 'wood2');
  };
  panel(-open);
  panel(16 + open);
  if (open < 14) {
    c.set(13 - open, 8, 'pink2'); // finger pulls
    c.set(18 + open, 8, 'pink2');
  }
  rect(c, 0, 0, 32, 1, 'wood0'); // lintel
  rect(c, 0, 14, 32, 2, 'wood0'); // sill track
  return c;
}

export function doorFrames(behind: Colour): Frame[] {
  return [
    { name: 'door_closed', canvas: door(0, behind) },
    { name: 'door_half_open', canvas: door(6, behind) },
    { name: 'door_open', canvas: door(13, behind) },
  ];
}
