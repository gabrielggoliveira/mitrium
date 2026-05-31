/** Palette used to color graph lanes; indexed by lane color modulo length. */
export const LANE_COLORS: readonly string[] = [
  '#3b82f6', // blue
  '#22c55e', // green
  '#a855f7', // purple
  '#f59e0b', // amber
  '#ef4444', // red
  '#06b6d4', // cyan
  '#ec4899', // pink
  '#84cc16', // lime
];

/** Return the color for a given lane color index. */
export function laneColor(index: number): string {
  const palette = LANE_COLORS;
  return palette[index % palette.length] ?? palette[0]!;
}

/** Geometry constants shared by the graph renderer. */
export const ROW_HEIGHT = 34;
export const LANE_WIDTH = 16;
export const NODE_RADIUS = 5;
export const GRAPH_PADDING = 10;

/** Horizontal center of a lane column in pixels. */
export function laneX(column: number): number {
  return GRAPH_PADDING + column * LANE_WIDTH + LANE_WIDTH / 2;
}

/** Vertical center of a row in pixels. */
export function rowY(row: number): number {
  return row * ROW_HEIGHT + ROW_HEIGHT / 2;
}
