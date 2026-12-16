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

export const Fences = {
    sourceName: "Fences.png",
    columns: 4,
    tileSize: { w: 16, h: 16 },
    tiles: {
        fence_top_1: { col: 0, row: 0, x: 0, y: 0, w: 16, h: 16 },
        fence_top_left_2: { col: 1, row: 0, x: 16, y: 0, w: 16, h: 16 },
        fence_top_3: { col: 2, row: 0, x: 32, y: 0, w: 16, h: 16 },
        fence_top_right_2: { col: 3, row: 0, x: 48, y: 0, w: 16, h: 16 },
        fence_middle_1: { col: 0, row: 1, x: 0, y: 16, w: 16, h: 16 },
        fence_left_3: { col: 1, row: 1, x: 16, y: 16, w: 16, h: 16 },
        fence_middle_4: { col: 2, row: 1, x: 32, y: 16, w: 16, h: 16 },
        fence_right_3: { col: 3, row: 1, x: 48, y: 16, w: 16, h: 16 },
        fence_bottom_1: { col: 0, row: 2, x: 0, y: 32, w: 16, h: 16 },
        fence_bottom_left_2: { col: 1, row: 2, x: 16, y: 32, w: 16, h: 16 },
        fence_bottom_3: { col: 2, row: 2, x: 32, y: 32, w: 16, h: 16 },
        fence_bottom_right_2: { col: 3, row: 2, x: 48, y: 32, w: 16, h: 16 },
        post: { col: 0, row: 3, x: 0, y: 48, w: 16, h: 16 },
        fence_left_1_right: { col: 1, row: 3, x: 16, y: 48, w: 16, h: 16 },
        fence_middle_2: { col: 2, row: 3, x: 32, y: 48, w: 16, h: 16 },
        fence_right_1_left: { col: 3, row: 3, x: 48, y: 48, w: 16, h: 16 },
    }
} as const;

export const GrassBiomePlants = {
    sourceName: "GrassBiomeThings.png",
    columns: 9,
    tileSize: { w: 16, h: 16 },
    tiles: {
        small_tree_top: { col: 0, row: 0, x: 0, y: 0, w: 16, h: 16 },
        big_tree_top_left: { col: 1, row: 0, x: 16, y: 0, w: 16, h: 16 },
        big_tree_top_right: { col: 2, row: 0, x: 32, y: 0, w: 16, h: 16 },
        apple_tree_top_left: { col: 3, row: 0, x: 48, y: 0, w: 16, h: 16 },
        aple_tree_top_right: { col: 4, row: 0, x: 64, y: 0, w: 16, h: 16 },
        red_mushroom_cluster: { col: 5, row: 0, x: 80, y: 0, w: 16, h: 16 },
        red_mushroom: { col: 6, row: 0, x: 96, y: 0, w: 16, h: 16 },
        purple_mushroom: { col: 7, row: 0, x: 112, y: 0, w: 16, h: 16 },
        purple_mushroom_cluster: { col: 8, row: 0, x: 128, y: 0, w: 16, h: 16 },
        small_tree_bottom: { col: 0, row: 1, x: 0, y: 16, w: 16, h: 16 },
        big_tree_bottom_left: { col: 1, row: 1, x: 16, y: 16, w: 16, h: 16 },
        big_tree_bottom_right: { col: 2, row: 1, x: 32, y: 16, w: 16, h: 16 },
        apple_tree_bottom_left: { col: 3, row: 1, x: 48, y: 16, w: 16, h: 16 },
        apple_tree_bottom_right: { col: 4, row: 1, x: 64, y: 16, w: 16, h: 16 },
        sprout: { col: 5, row: 1, x: 80, y: 16, w: 16, h: 16 },
        sproutlings: { col: 6, row: 1, x: 96, y: 16, w: 16, h: 16 },
        small_rock_loose: { col: 7, row: 1, x: 112, y: 16, w: 16, h: 16 },
        boulder_loose: { col: 8, row: 1, x: 128, y: 16, w: 16, h: 16 },
        small_apple: { col: 0, row: 2, x: 0, y: 32, w: 16, h: 16 },
        apple: { col: 1, row: 2, x: 16, y: 32, w: 16, h: 16 },
        apple_item: { col: 2, row: 2, x: 32, y: 32, w: 16, h: 16 },
        thin_stump: { col: 3, row: 2, x: 48, y: 32, w: 16, h: 16 },
        large_stump: { col: 4, row: 2, x: 64, y: 32, w: 16, h: 16 },
        fallen_log: { col: 5, row: 2, x: 80, y: 32, w: 16, h: 16 },
        sunflower_bud: { col: 6, row: 2, x: 96, y: 32, w: 16, h: 16 },
        small_sunflower: { col: 7, row: 2, x: 112, y: 32, w: 16, h: 16 },
        big_sunflower_top: { col: 8, row: 2, x: 128, y: 32, w: 16, h: 16 },
        berry_bush_ready: { col: 0, row: 3, x: 0, y: 48, w: 16, h: 16 },
        berry_bush_empty: { col: 1, row: 3, x: 16, y: 48, w: 16, h: 16 },
        berry_sprout: { col: 2, row: 3, x: 32, y: 48, w: 16, h: 16 },
        berry_small: { col: 3, row: 3, x: 48, y: 48, w: 16, h: 16 },
        berries_item: { col: 4, row: 3, x: 64, y: 48, w: 16, h: 16 },
        blue_flower: { col: 5, row: 3, x: 80, y: 48, w: 16, h: 16 },
        pink_flower_bud: { col: 6, row: 3, x: 96, y: 48, w: 16, h: 16 },
        pink_flower: { col: 7, row: 3, x: 112, y: 48, w: 16, h: 16 },
        big_sunflower_bottom: { col: 8, row: 3, x: 128, y: 48, w: 16, h: 16 },
        fallen_small_tree_top: { col: 0, row: 4, x: 0, y: 64, w: 16, h: 16 },
        fallen_small_tree_trunk: { col: 1, row: 4, x: 16, y: 64, w: 16, h: 16 },
        fallen_large_tree_top: { col: 2, row: 4, x: 32, y: 64, w: 16, h: 16 },
        fallen_large_tree_middle: { col: 3, row: 4, x: 48, y: 64, w: 16, h: 16 },
        fallen_large_tree_trunk: { col: 4, row: 4, x: 64, y: 64, w: 16, h: 16 },
        boulder_grounded: { col: 5, row: 4, x: 80, y: 64, w: 16, h: 16 },
        rock: { col: 6, row: 4, x: 96, y: 64, w: 16, h: 16 },
        medium_lilypad: { col: 7, row: 4, x: 112, y: 64, w: 16, h: 16 },
        large_lilypad: { col: 8, row: 4, x: 128, y: 64, w: 16, h: 16 },
    }
} as const;
