// Interactive viewer: serves a model with auto-spin for humans.
// Usage: npm run viewer -- <modelname>
import { setTimeout as wait } from 'node:timers/promises';
import { exec } from 'node:child_process';
import { EXAMPLES } from '../examples/index.js';
import { startStaticServer, writeModelJson, prepareModel } from './common.mjs';

const name = process.argv[2] ?? 'ship_sloop';
const entry = EXAMPLES[name];
if (!entry) {
  console.error('unknown:', name, '-> registry:', Object.keys(EXAMPLES).join(', '));
  process.exit(1);
}
const { model, problems } = prepareModel(name, entry.build, entry.meta);
await writeModelJson(name, model, entry.meta, problems);
if (problems.length) {
  console.error('[validator] problems:');
  for (const p of problems) console.error('  -', p);
}

const PORT = 5186;
const server = startStaticServer(PORT);
await wait(400);
const url = `http://localhost:${PORT}/tools/viewer.html?data=${name}&spin=1`;
console.log(`Viewer for '${name}' running at:\n  ${url}\n(Ctrl+C to stop)`);
exec(`open "${url}"`);
process.on('SIGINT', () => { server.close(); process.exit(0); });
