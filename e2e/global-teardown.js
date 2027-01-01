import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export default function globalTeardown() {
  const dataDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../data');
  let entries = [];
  try {
    entries = fs.readdirSync(dataDir);
  } catch {
    return;
  }
  for (const entry of entries) {
    if (!/^e2e-.*\.db(-wal|-shm)?$/.test(entry)) continue;
    try {
      fs.rmSync(path.join(dataDir, entry), { force: true });
    } catch {
      // The server may still hold the file briefly on Windows; leftovers are gitignored.
    }
  }
}
