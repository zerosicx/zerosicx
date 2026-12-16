import { Canvas, type Frame } from './lib.ts';
import type { Colour } from './palette.ts';

// Petals, 5×5, as tumbling orientations — cycled as an animation they flutter.
const PETAL_KEY: Record<string, Colour> = { '1': 'pink1', '2': 'pink2', '3': 'pink3', '4': 'pink4', '5': 'pink5' };
const PETALS = [
  ['.....', '.45..', '4432.', '.322.', '.....'],
  ['.....', '..4..', '.432.', '.322.', '..2..'],
  ['.....', '.....', '4332.', '.....', '.....'],
  ['.....', '..54.', '.3442', '.221.', '.....'],
];

export function buildPetals(): Frame[] {
  return PETALS.map((rows, i) => ({ name: `petal_${i}`, canvas: new Canvas(5, 5).grid(rows, PETAL_KEY) }));
}
