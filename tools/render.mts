// Render loop: validates models + renders views to docs/gallery/<name>/.
// Usage: npm run render [-- <modelname>]
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import puppeteer from 'puppeteer-core';
import { EXAMPLES } from '../examples/index.js';
import { repoRoot, startStaticServer, writeModelJson, prepareModel } from './common.mjs';

const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 5188;

const SHOTS = [
  { az: 30, el: 18, label: '1-bow-quarter' },
  { az: 90, el: 18, label: '2-port' },
  { az: 150, el: 18, label: '3-stern-quarter' },
  { az: 270, el: 18, label: '4-starboard' },
  { az: 0, el: 65, label: '5-top' },
  { az: 60, el: 8, label: '6-close' },
  { az: 90, el: 12, label: '7-waterline' },
  { az: 45, el: 10, label: '8-bilgelight', extra: '&dark=1' },
];

const onlyModel = process.argv[2];
const names = Object.keys(EXAMPLES).filter((n) => !onlyModel || n === onlyModel);
if (names.length === 0) {
  console.error(`unknown model '${onlyModel}'. registry: ${Object.keys(EXAMPLES).join(', ')}`);
  process.exit(1);
}

// 1) Validate + write JSON
let invalid = 0;
for (const name of names) {
  const entry = EXAMPLES[name];
  const { model, problems } = prepareModel(name, entry.build, entry.meta);
  await writeModelJson(name, model, entry.meta, problems);
  if (problems.length > 0) {
    invalid++;
    console.error(`[validator] ${name}:`);
    for (const p of problems) console.error(`  - ${p}`);
  } else {
    console.log(`[validator] ${name}: OK`);
  }
}
if (invalid > 0) {
  console.error('\nValidator failed — fix the problems first.');
  process.exit(1);
}

// 2) Render
const server = startStaticServer(PORT);
try {
  await wait(500);
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 900, height: 650, deviceScaleFactor: 1 });

  for (const name of names) {
    const dir = resolve(repoRoot, 'docs/gallery', name);
    await mkdir(dir, { recursive: true });
    for (const shot of SHOTS) {
      const url = `http://localhost:${PORT}/tools/viewer.html?data=${name}&az=${shot.az}&el=${shot.el}${shot.extra ?? ''}`;
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      await page.waitForFunction('window.__vpReady === true', { timeout: 15000 });
      await wait(120);
      await page.screenshot({ path: resolve(dir, `${shot.label}.png`) });
    }
    console.log(`[render] ${name}: ${SHOTS.length} views -> ${dir}`);
  }
  await browser.close();
} finally {
  server.close();
}
console.log('\nDone. Gallery at docs/gallery/');
