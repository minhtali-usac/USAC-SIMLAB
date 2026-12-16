/**
 * Where the shared images and textures live. They exist once, in apps/portal/public (img/, tex/): the portal finds them
 * next to its own page, a lab one folder up (the labs are published in sub-folders of the portal).
 * Each app calls setAssetBase() in main.tsx, before the first render.
 */
let base = './';
export const setAssetBase = (url: string) => { base = url; };
export const assetUrl = (path: string) => `${base}${path}`;
