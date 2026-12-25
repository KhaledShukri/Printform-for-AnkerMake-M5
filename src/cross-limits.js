// Cross-field limits of the description-only shapes. The builders used to shrink an oversized hole or wall silently
// (Math.min); now the request is refused with the largest value that really fits, so the model always has the size that was asked for.
// Each entry returns [field, largest allowed value] pairs, using the same formulas the builders use.
const limits = {
  tube: v => [['wall', v.diameter / 2 - 1]],
  washer: v => [['hole', v.diameter - 4]],
  nut: v => [['hole', v.diameter * .62]],
  candle: v => [['hole', v.diameter - 6]],
  torus: v => [['thickness', v.diameter * .45]],
  bracket: v => [['thickness', Math.min(v.height - 1, v.depth - 1)]],
  squaretube: v => [['wall', v.side / 2 - 2]],
  uchannel: v => [['thickness', Math.min(v.width / 2 - 1, v.height - 1)]],
  funnel: v => [['hole', v.diameter - 8]],
  knob: v => [['hole', v.diameter - 6]],
  mountplate: v => [['hole', Math.min(v.width / 4, v.depth / 4)]],
  cap: v => [['wall', v.diameter / 2 - 2]],
  toothholder: v => [['hole', v.diameter / 2 * .62]],
  bead: v => [['hole', v.diameter * .6]],
  wheel: v => [['hole', v.diameter / 2 * .4]],
  frame: v => [['wall', Math.min(v.width / 2 - 3, v.depth / 2 - 3)]],
  openbox: v => [['wall', Math.min(v.width / 3, v.depth / 3, v.height / 2)]],
  ibeam: v => [['thickness', Math.min(v.width / 2 - .5, v.height / 2 - .5)]],
  desktray: v => [['wall', Math.min(v.width / 12, v.depth / 12, v.height / 3)]],
  traycup: v => [['wall', Math.min(v.width / 8, v.depth / 8, v.height / 5)]],
  soapdish: v => [['wall', Math.min(v.width / 4, v.depth / 4)]],
  bookshelf: v => [['thickness', Math.min(v.width / 4, v.height / 6)]],
};

// Returns the first field whose value is above what the other measurements allow, or null.
export function crossLimitIssue(kind, values) {
  for (const [field, max] of limits[kind]?.(values) ?? []) {
    if (values[field] > max + 1e-9) return { error: 'range', field, value: values[field], max: Math.floor(max * 100) / 100 };
  }
  return null;
}
