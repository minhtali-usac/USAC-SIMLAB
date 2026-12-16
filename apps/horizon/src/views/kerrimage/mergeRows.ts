import type { KerrImage } from '@usac/sim-core';

/** Put the rows traced by each worker together. */
export function mergeRows(parts: KerrImage[]): KerrImage {
  const [first] = parts, { width, height } = first;
  for (let j = 0; j < height; j++) {
    const src = parts[j % parts.length];
    if (src === first) continue;
    first.g.set(src.g.subarray(j * width, (j + 1) * width), j * width);
    first.intensity.set(src.intensity.subarray(j * width, (j + 1) * width), j * width);
  }
  return first;
}
