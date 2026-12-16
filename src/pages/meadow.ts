const places = [
  [260, 286],
  [852, 608],
  [260, 899],
  [855, 1258],
  [252, 1549],
];
export function clearing(i: number) {
  const [x, y] = places[i % 5];
  return { x, y: y + 1920 * Math.floor(i / 5) };
}
export function lawnHeight(n: number) {
  if (!n) return 540;
  return n % 5 === 0 ? (n / 5) * 1920 : clearing(n - 1).y + 325;
}
// Centre of the stones every twelve art pixels, wrapping at row 576.
const stones = [
  216, 216, 216, 216, 216, 218, 225, 232, 235, 236, 235, 231, 225, 214, 202, 195, 191, 190, 192, 196, 203, 215,
  225, 230, 235, 236, 234, 230, 220, 210, 200, 195, 192, 191, 192, 197, 204, 216, 228, 232, 235, 235, 234, 229,
  222, 218, 216, 216,
];
export function pathX(y: number) {
  const row = (y % 1920) / 40,
    i = Math.floor(row);
  const x = stones[i] + (stones[(i + 1) % stones.length] - stones[i]) * (row - i);
  return Math.round(((x - 216) * 10) / 3);
}
