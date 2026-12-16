import { renderKerrImage, type KerrImage, type KerrImageParams } from '@usac/sim-core';

export interface KerrImageRequest extends Omit<KerrImageParams, 'width' | 'height' | 'firstRow' | 'rowStep'> {
  /** Pixel widths of the successive passes, coarse to fine; height = width × aspect. */
  passes: number[];
  aspect: number;
  /** This worker's share: rows part, part + parts, part + 2·parts… */
  part: number;
  parts: number;
}
export interface KerrImageResponse { pass: number; part: number; image: KerrImage }

self.onmessage = (e: MessageEvent<KerrImageRequest>) => {
  const { passes, aspect, part, parts, ...p } = e.data;
  passes.forEach((width, pass) => {
    const image = renderKerrImage({ ...p, width, height: Math.round(width * aspect), firstRow: part, rowStep: parts });
    const msg: KerrImageResponse = { pass, part, image };
    self.postMessage(msg, { transfer: [image.g.buffer, image.intensity.buffer] });
  });
};
