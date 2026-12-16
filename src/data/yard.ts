import { spot, type Floor } from './room';

// The garden behind the cottage, in the same 1152 × 864 space as the bedroom.
// Boxes are what you see. Blockers and stand points are where feet go.
export const yard: Floor = {
  reach: 64,
  inside: (x, y) =>
    x >= 84 &&
    x <= 1066 &&
    y >= (x >= 520 && x <= 632 ? 268 : 306) &&
    y <= (x >= 506 && x <= 640 ? 864 : 776),
  blockers: [
    [118, 284, 176, 314],
    [104, 344, 446, 494],
    [768, 300, 1012, 358],
    [656, 450, 856, 540],
    [96, 534, 406, 656],
    [150, 656, 412, 772],
    [542, 550, 850, 678],
    [930, 656, 1038, 706],
    [440, 766, 496, 796],
    [656, 766, 712, 796],
  ],
};
export const yardLayers: Record<string, number> = {
  mailbox: 300,
  swing: 538,
  tree: 702,
  'lantern-left': 792,
  'lantern-right': 792,
};
export const yardObjects = [
  spot('house', 'My house', [508, 116, 138, 190], 576, 276),
  spot('roses', 'Climbing roses', [388, 106, 68, 196], 420, 318),
  spot('mailbox', 'Mailbox', [114, 194, 62, 106], 190, 318, 'left'),
  spot('patch', 'Veggie patch', [116, 328, 320, 164], 276, 506),
  spot('pots', 'Seedlings', [772, 236, 236, 122], 876, 372),
  spot('swing', 'Swing', [658, 344, 196, 194], 756, 546),
  spot('pond', 'Koi pond', [98, 534, 308, 234], 424, 690, 'left'),
  spot('tree', 'Cherry tree', [838, 374, 294, 330], 984, 716),
  spot('lantern', 'Lantern', [442, 692, 52, 102], 508, 786, 'left'),
  spot('village', 'To the village', [500, 786, 150, 78], 576, 862, 'down'),
];
/** Where the nth newest post grows in the flower bed, and where to stand to read it. */
export function bloomSpot(i: number) {
  const back = i >= 5;
  const x = 590 + (i % 5) * 50 + (back ? 25 : 0);
  return { x, y: back ? 612 : 660, stand: { x, y: 690 } };
}
