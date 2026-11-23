import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const portalDist = path.join(root, 'apps', 'portal', 'dist');
const orreryDist = path.join(root, 'apps', 'orrery', 'dist');
const target = path.join(portalDist, 'orrery');

if (!fs.existsSync(orreryDist)) {
  console.error(`Missing Orrery build output at ${orreryDist}`);
  process.exit(1);
}

fs.rmSync(target, { recursive: true, force: true });
fs.cpSync(orreryDist, target, { recursive: true });
console.log(`Assembled Orrery into ${path.relative(root, target)}`);
