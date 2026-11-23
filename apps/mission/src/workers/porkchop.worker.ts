import { computePorkchopGrid, type PorkchopParams, type PorkchopGrid } from '@usac/sim-core';

export interface PorkchopWorkerRequest extends PorkchopParams {
  requestId: number;
}

export interface PorkchopWorkerResponse {
  requestId: number;
  grid: PorkchopGrid;
  elapsedMs: number;
}

self.onmessage = (event: MessageEvent<PorkchopWorkerRequest>) => {
  const { requestId, ...params } = event.data;
  const t0 = performance.now();
  const grid = computePorkchopGrid(params);
  const elapsedMs = performance.now() - t0;

  const response: PorkchopWorkerResponse = { requestId, grid, elapsedMs };
  // Transfer underlying ArrayBuffers with zero-copy back to the UI thread
  const transferables: Transferable[] = [
    grid.c3.buffer,
    grid.vInfDep.buffer,
    grid.vInfArr.buffer,
    grid.vInfTotal.buffer,
  ];
  self.postMessage(response, transferables);
};
