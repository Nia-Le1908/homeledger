// Dev screenshot script for the HomeLedger round-3 entry (not part of app/).
// Usage: node tools/shots.mjs
// Fresh browser profile every run (clean seeded storage, no test residue),
// 1280x800 desktop renders, JPEG quality 80 into screenshots/.
// Exits non-zero if any shot is missing, wrong-sized or over 256 KiB.
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync, statSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const CHROME = process.env.HOME + '/workspace/chromium-dl/chrome-linux/chrome';
const PORT = 8125;
const BASE = `http://127.0.0.1:${PORT}`;
const PROFILE = new URL('./.profile-shots', import.meta.url).pathname;
const OUT = new URL('../screenshots', import.meta.url).pathname;

const SHOTS = [
  { file: '1-dashboard.jpg', path: '#/' },
  { file: '2-transactions.jpg', path: '#/transactions?month=2026-11&category=health' },
  { file: '3-reports.jpg', path: '#/reports' },
  { file: '4-budgets.jpg', path: '#/budgets' },
];

const server = spawn('node', ['tools/serve.mjs', String(PORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 800));
rmSync(PROFILE, { recursive: true, force: true });
mkdirSync(PROFILE, { recursive: true });
mkdirSync(OUT, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-crash-reporter', '--no-crashpad'],
  userDataDir: PROFILE,
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.log('PAGEERROR', String(e)));

let fail = 0;
for (const shot of SHOTS) {
  await page.goto(BASE + '/index.html' + shot.path, { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__shotReady === true, { timeout: 10000 });
  await new Promise((r) => setTimeout(r, 400)); // let layout settle
  const png = await page.screenshot({ type: 'png' });
  const outPath = `${OUT}/${shot.file}`;
  await sharp(png).jpeg({ quality: 80 }).toFile(outPath);
  const { size } = statSync(outPath);
  const meta = await sharp(outPath).metadata();
  const ok = size <= 262144 && meta.width === 1280 && meta.height === 800;
  if (!ok) fail++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${shot.file}  ${meta.width}x${meta.height}  ${size} bytes (${(size / 1024).toFixed(1)} KiB)  ${shot.path}`);
}
await browser.close();
server.kill();
console.log(fail === 0 ? 'ALL SHOTS OK' : `${fail} SHOT(S) FAILED`);
process.exit(fail ? 1 : 0);
