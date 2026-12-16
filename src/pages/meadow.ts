const places = [
  [260, 286],
  [852, 608],
  [260, 899],
  [855, 1258],
  [252, 1549],
];
// The meadow grows upwards from the fountain: the oldest letter keeps the clearing
// nearest the water and each new one lands above, closest to the header.
function fromFountain(age: number) {
  const [x, y] = places[4 - (age % 5)];
  return { x, up: 1920 * (Math.floor(age / 5) + 1) - y };
}
export function clearing(i: number, count: number) {
  const { x, up } = fromFountain(count - 1 - i);
  return { x, y: lawnHeight(count) - up };
}
export function lawnHeight(n: number) {
  return n ? fromFountain(n - 1).up + 230 : 540;
}
// Centre of the stones every twelve art pixels, wrapping at row 576.
const stones = [
  216, 216, 216, 216, 216, 218, 225, 232, 235, 236, 235, 231, 225, 214, 202, 195, 191, 190, 192, 196, 203, 215,
  225, 230, 235, 236, 234, 230, 220, 210, 200, 195, 192, 191, 192, 197, 204, 216, 228, 232, 235, 235, 234, 229,
  222, 218, 216, 216,
];
// `height` is the lawn's, because the art is pinned to its bottom edge.
export function pathX(y: number, height = 0) {
  const row = ((((y - height) % 1920) + 1920) % 1920) / 40,
    i = Math.floor(row);
  const x = stones[i] + (stones[(i + 1) % stones.length] - stones[i]) * (row - i);
  return Math.round(((x - 216) * 10) / 3);
}
