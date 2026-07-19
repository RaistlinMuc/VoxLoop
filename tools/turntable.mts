// Turntable: renders N rotating frames and assembles an animated GIF (pure JS).
// Usage: npm run turntable [-- <modelname>]
import { mkdir, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import puppeteer from 'puppeteer-core';
import { EXAMPLES } from '../examples/index.js';
import { repoRoot, startStaticServer, writeModelJson, prepareModel } from './common.mjs';
import { encodeGif } from './gif.mjs';

const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = 5187;
const FRAMES = 24;

const onlyModel = process.argv[2];
const names = Object.keys(EXAMPLES).filter((n) => !onlyModel || n === onlyModel);

// Validate + write JSON
for (const name of names) {
  const entry = EXAMPLES[name];
  const { model, problems } = prepareModel(name, entry.build, entry.meta);
  if (problems.length > 0) {
    console.error(`[validator] ${name} failed:`);
    for (const p of problems) console.error(`  - ${p}`);
    process.exit(1);
  }
  await writeModelJson(name, model, entry.meta, problems);
}

const server = startStaticServer(PORT);
try {
  await wait(500);
  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: true,
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 640, height: 480, deviceScaleFactor: 1 });

  for (const name of names) {
    const dir = resolve(repoRoot, 'tools/.tmp/frames', name);
    await mkdir(dir, { recursive: true });
    for (let i = 0; i < FRAMES; i++) {
      const az = (360 / FRAMES) * i;
      const url = `http://localhost:${PORT}/tools/viewer.html?data=${name}&az=${az}&el=15&bg=light&water=0`;
      await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
      await page.waitForFunction('window.__vpReady === true', { timeout: 15000 });
      await wait(60);
      const frame = resolve(dir, `frame_${String(i).padStart(2, '0')}.png`);
      await page.screenshot({ path: frame });
    }
    const framePaths: string[] = [];
    for (let i = 0; i < FRAMES; i++) {
      framePaths.push(resolve(dir, `frame_${String(i).padStart(2, '0')}.png`));
    }
    const out = resolve(repoRoot, 'docs/gallery', `${name}.gif`);
    await mkdir(resolve(repoRoot, 'docs/gallery'), { recursive: true });
    await encodeGif(framePaths, out, 12);
    await rm(dir, { recursive: true, force: true });
    console.log(`[turntable] ${name} -> ${out}`);
  }
  await browser.close();
} finally {
  server.close();
}
console.log('\nDone. GIFs at docs/gallery/');
