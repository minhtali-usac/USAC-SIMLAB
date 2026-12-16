import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const portalDist = path.join(root, 'apps', 'portal', 'dist');

const labs = [
  { name: 'Orrery', src: path.join(root, 'apps', 'orrery', 'dist'), dst: path.join(portalDist, 'orrery') },
  { name: 'Mission', src: path.join(root, 'apps', 'mission', 'dist'), dst: path.join(portalDist, 'mission') },
  { name: 'Horizon', src: path.join(root, 'apps', 'horizon', 'dist'), dst: path.join(portalDist, 'horizon') },
];

for (const lab of labs) {
  if (!fs.existsSync(lab.src)) {
    console.error(`Missing ${lab.name} build output at ${lab.src}`);
    process.exit(1);
  }
  fs.rmSync(lab.dst, { recursive: true, force: true });
  fs.cpSync(lab.src, lab.dst, { recursive: true });
  console.log(`Assembled ${lab.name} into ${path.relative(root, lab.dst)}`);
}
