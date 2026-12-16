type TileEntry = { col: number; row: number; x: number; y: number; w: number; h: number };

export function toFrameMap<T extends Record<string, TileEntry>>(
  tilemap: { columns: number; tiles: T },
): { [K in keyof T]: number } {
  const result = {} as { [K in keyof T]: number };
  for (const [name, tile] of Object.entries(tilemap.tiles) as [keyof T & string, TileEntry][]) {
    result[name] = tile.row * tilemap.columns + tile.col;
  }
  return result;
}
