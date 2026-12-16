export type Point = { x: number; y: number };
export type Hotspot = {
  id: string;
  title: string;
  box: number[];
  x: number;
  y: number;
  face: 'up' | 'down' | 'left' | 'right';
};
export function spot(
  id: string,
  title: string,
  box: number[],
  x: number,
  y: number,
  face: Hotspot['face'] = 'up',
): Hotspot {
  return { id, title, box, x, y, face };
}
// Hotspots are drawn bounds. Targets and blockers are in foot coordinates.
export const objects = [
  spot('notes', 'Sticky notes', [991, 155, 96, 102], 1044, 486),
  spot('lamp', 'Lamp', [368, 218, 58, 86], 410, 420),
  spot('kettle', 'Kettle', [854, 568, 78, 61], 870, 570, 'down'),
  spot('books', 'Bookshelf', [88, 104, 178, 294], 180, 444),
  spot('dresser', 'Dresser', [282, 218, 156, 176], 338, 444),
  spot('window', 'Window', [438, 76, 276, 238], 576, 420),
  spot('clock', 'Clock', [744, 110, 66, 68], 750, 430),
  spot('computer', 'Computer', [842, 208, 226, 258], 866, 510),
  spot('bed', 'Bed', [76, 492, 212, 284], 334, 650, 'left'),
  spot('tea', 'Tea table', [792, 580, 144, 126], 774, 730, 'right'),
  spot('plant', 'Fern', [56, 350, 76, 124], 152, 470, 'left'),
  spot('palm', 'Palm', [964, 628, 134, 170], 950, 740, 'right'),
  spot('leaves', 'Plant', [750, 284, 92, 108], 814, 442),
  spot('basket', 'Basket', [284, 724, 104, 78], 426, 780, 'left'),
  spot('door', 'Garden', [488, 755, 180, 109], 576, 816, 'down'),
];
/** Scenery that gives way when something more useful is in reach. */
export const minor = ['plant', 'palm', 'leaves', 'basket'];
const blockers = [
  [84, 360, 270, 412],
  [270, 350, 446, 408],
  [754, 358, 838, 410],
  [828, 350, 1078, 438],
  [898, 403, 1008, 478],
  [44, 416, 128, 480],
  [66, 558, 294, 784],
  [280, 744, 396, 808],
  [780, 618, 948, 712],
  [962, 744, 1100, 808],
];
/** `reach` is how close feet must be to use something. */
export type Floor = { inside: (x: number, y: number) => boolean; blockers: number[][]; reach: number };
export const room: Floor = {
  inside: (x, y) => x >= 72 && x <= 1080 && y >= 366 && y <= (x >= 522 && x <= 630 ? 822 : 798),
  blockers,
  reach: 74,
};
export function clear(x: number, y: number, floor = room) {
  return floor.inside(x, y) && !floor.blockers.some(([l, t, r, b]) => x >= l && x <= r && y >= t && y <= b);
}

// Breadth-first search over six-pixel steps. A click in scenery resolves to
// the nearest accessible floor point. Merge straight runs before animating.
export function route(start: Point, goal: Point, floor = room): Point[] {
  const step = 6;
  const id = (x: number, y: number) => y * 1200 + x;
  const origin = { x: Math.round(start.x / step) * step, y: Math.round(start.y / step) * step };
  if (!clear(origin.x, origin.y, floor)) {
    const choices = [-step, 0, step].flatMap((dx) =>
      [-step, 0, step].map((dy) => ({ x: origin.x + dx, y: origin.y + dy })),
    );
    const first = choices
      .filter((p) => clear(p.x, p.y, floor))
      .sort((a, b) => distance(a, start) - distance(b, start))[0];
    if (!first) return [];
    Object.assign(origin, first);
  }
  const queue = [origin];
  const previous = new Map<number, Point>();
  previous.set(id(origin.x, origin.y), origin);
  let best = origin;
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    if (distance(current, goal) < distance(best, goal)) best = current;
    if (distance(best, goal) <= 4.25) break;
    for (const [dx, dy] of [
      [0, -step],
      [step, 0],
      [0, step],
      [-step, 0],
    ]) {
      const x = current.x + dx,
        y = current.y + dy;
      if (!clear(x, y, floor) || previous.has(id(x, y))) continue;
      queue.push({ x, y });
      previous.set(id(x, y), current);
    }
  }
  const path = [best];
  while (best !== origin) {
    const prev = previous.get(id(best.x, best.y))!;
    const end = path[path.length - 2];
    if (end && (end.x === prev.x || end.y === prev.y)) path.pop();
    path.push(prev);
    best = prev;
  }
  return path.reverse();
}
/** A route for a sprite whose feet are `offset` below its centre. */
export const walkPath = (who: Point, offset: number, goal: Point, floor = room) =>
  route({ x: who.x, y: who.y + offset }, goal, floor).map((p) => ({ x: p.x, y: p.y - offset }));
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
