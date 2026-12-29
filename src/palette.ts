/**
 * Hands out colours for new groups, skipping those kept groups already wear
 * (TIDY-19). Once every colour is in use, the palette repeats in order.
 */
export const createPalette = (
  colors: readonly [string, ...string[]],
  inUse: Iterable<string>,
): (() => string) => {
  const used = new Set(inUse);
  const free = colors.filter((color) => !used.has(color));
  let repeats = 0;
  return () => free.shift() ?? colors[repeats++ % colors.length] ?? colors[0];
};
