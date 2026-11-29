// Dev CDP test suite for the HomeLedger round-3 entry (not part of app/).
// Usage: node tools/test.mjs
// Spawns the static server, drives the downloaded Chromium with puppeteer-core,
// and checks every route, every control, the computed figures and persistence.
// Exits non-zero if any check fails.
import { spawn } from 'node:child_process';
import { rmSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME = process.env.HOME + '/workspace/chromium-dl/chrome-linux/chrome';
const PORT = 8123;
const BASE = `http://127.0.0.1:${PORT}`;
const PROFILE = new URL('./.profile-test', import.meta.url).pathname;

let pass = 0;
let fail = 0;
const results = [];
function check(name, cond, extra = '') {
  if (cond) { pass++; results.push(`PASS  ${name}`); }
  else { fail++; results.push(`FAIL  ${name}${extra ? ' — ' + extra : ''}`); }
}
const text = async (page, sel) => page.$eval(sel, (el) => el.textContent).catch(() => null);
const bodyText = async (page) => page.evaluate(() => document.getElementById('view').innerText);
const has = async (page, needle) => (await bodyText(page)).includes(needle);
const goto = async (page, hash) => {
  // A same-hash goto is a same-document navigation in Chromium and would keep
  // in-memory state (e.g. the reports month switcher); force a real reload so
  // every goto is a fresh load of the app, as a cold viewer gets it.
  await page.goto(BASE + '/index.html' + hash, { waitUntil: 'domcontentloaded' });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__shotReady === true, { timeout: 10000 });
};

const server = spawn('node', ['tools/serve.mjs', String(PORT)], { cwd: new URL('..', import.meta.url).pathname, stdio: 'pipe' });
await new Promise((r) => setTimeout(r, 800));
rmSync(PROFILE, { recursive: true, force: true });
mkdirSync(PROFILE, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: CHROME,
  headless: 'new',
  args: ['--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage', '--disable-crash-reporter', '--no-crashpad'],
  userDataDir: PROFILE,
});
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
const consoleErrors = [];
const pageErrors = [];
const failedRequests = [];
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
page.on('pageerror', (e) => pageErrors.push(String(e)));
page.on('requestfailed', (r) => failedRequests.push(r.url()));
page.on('dialog', (d) => d.accept());

try {
  // ---- dashboard ----
  await goto(page, '#/');
  check('dashboard title', (await text(page, 'h1')) === 'November plan');
  check('dashboard net remaining', await has(page, '₫2,010,000 net remaining'));
  check('dashboard recorded line', await has(page, '₫35,190,000 recorded of ₫37,200,000'));
  check('dashboard counts', await has(page, '5 within limit · 3 near limit · 1 over limit'));
  check('dashboard next-action names Health', await has(page, 'Health is ₫680,000 over its ₫1,500,000 monthly limit'));
  check('dashboard next-action count', await has(page, '5 transactions from 1–26 Nov'));
  check('dashboard goals strip', (await has(page, '₫38,000,000 to go')) && (await has(page, '₫10,500,000 to go')) && (await has(page, '₫3,600,000 to go')));
  check('dashboard needs attention has 2 items', (await page.$$eval('.attn-row', (els) => els.length)) === 2);
  check('dashboard latest transactions shown', (await page.$$eval('.tx-table tbody tr', (els) => els.length)) === 6);
  check('dashboard income line', await has(page, 'Income ₫48,000,000'));
  check('dashboard plan usage pct', await has(page, '94.6% of the plan used'));
  check('dashboard Rent near pct', await has(page, '98.1% of its limit used'));

  // ---- dashboard -> filtered transactions link ----
  await page.click('a[href="#/transactions?month=2026-11&category=health"]');
  await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Transactions' && document.getElementById('view').innerText.includes('Health · 1–26 Nov'), { timeout: 10000 });
  check('review link lands on Health filter', await has(page, 'Health · 1–26 Nov'));
  check('filtered count + total', await has(page, '5 transactions · ₫2,180,000'));
  check('filtered table has 5 rows', (await page.$$eval('.tx-table tbody tr', (els) => els.length)) === 5);
  check('active chip shown', await has(page, 'Health'));
  check('clear filters button present', (await page.$('[data-action="clear-filters"]')) !== null);

  // ---- dashboard -> budgets focus link ----
  await goto(page, '#/');
  await page.click('a[href="#/budgets?focus=health"]');
  await page.waitForFunction(() => document.querySelector('h1')?.textContent === 'Category budgets', { timeout: 10000 });
  check('edit-limit link lands on budgets', (await text(page, 'h1')) === 'Category budgets');
  check('health editor open on focus', (await page.$('#edit-limit-health')) !== null);
  check('health row focused', (await page.$eval('#budget-health', (el) => el.className.includes('focused'))));

  // ---- budgets ----
  check('budgets summary counts', await has(page, '5 · 3 · 1'));
  check('budgets 9 rows', (await page.$$eval('.budget-row', (els) => els.length)) === 9);
  check('budgets first row is Health over', (await page.$eval('.budget-row', (el) => el.innerText)).includes('Health') && (await page.$eval('.budget-row', (el) => el.innerText)).includes('Over limit'));
  check('budgets Health left/over text', await has(page, '₫680,000 over'));
  check('budgets Health pct 145.3%', (await page.$eval('#budget-health', (el) => el.innerText)).includes('145.3%'));
  check('budgets Rent pct 98.1%', (await page.$eval('#budget-rent', (el) => el.innerText)).includes('98.1%'));
  check('budgets Rent near text', await has(page, '₫250,000 left'));
  check('budgets Savings met', await has(page, 'Allocation met'));
  check('budgets rollover note', await has(page, 'Limits reset each month'));

  // edit Health limit 1,500,000 -> 2,500,000: Health becomes within, counts 6/3/0
  await page.$eval('#edit-limit-health', (el) => { el.value = '2500000'; });
  await page.click('[data-action="save-limit"][data-cat="health"]');
  await page.waitForFunction(() => window.__shotReady === true);
  check('budget edit changes status', await has(page, '6 · 3 · 0'));
  check('budget edit updates Health pill', (await page.$eval('#budget-health', (el) => el.innerText)).includes('Within limit'));

  // ---- reset to clean seed ----
  await page.click('[data-action="reset-data"]');
  await page.waitForFunction(() => location.hash === '#/' && window.__shotReady === true);
  await goto(page, '#/budgets');
  check('reset restores counts 5/3/1', await has(page, '5 · 3 · 1'));

  // ---- transactions: add / edit / delete ----
  await goto(page, '#/transactions');
  const before = await text(page, '.meta-chip');
  await page.type('#add-form input[name="desc"]', 'Test lunch at Bún Bò Nam Bộ');
  await page.$eval('#add-form input[name="amount"]', (el) => { el.value = '120000'; });
  await page.click('#add-form button[type="submit"]');
  await page.waitForFunction(() => window.__shotReady === true);
  check('add transaction updates chip', (await text(page, '.meta-chip')) !== before && (await has(page, 'Test lunch at Bún Bò Nam Bộ')));
  // the new tx is in November, so the Nov chip total grows by 120,000
  check('add transaction total grows', await has(page, '₫35,310,000'));
  // edit it: find its row's Edit button (first row, newest date 2026-11-26)
  await page.click('.tx-table tbody tr [data-action="edit-tx"]');
  await page.waitForFunction(() => window.__shotReady === true);
  await page.$eval('#edit-amount', (el) => { el.value = '200000'; });
  await page.click('[data-action="save-tx"]');
  await page.waitForFunction(() => window.__shotReady === true);
  check('edit transaction updates total', await has(page, '₫35,390,000'));
  // delete it (two-step)
  await page.click('.tx-table tbody tr [data-action="delete-tx"]');
  await page.waitForFunction(() => window.__shotReady === true);
  check('delete asks for confirmation', (await page.$('[data-action="confirm-delete"]')) !== null);
  await page.click('[data-action="confirm-delete"]');
  await page.waitForFunction(() => window.__shotReady === true);
  check('delete restores total', await has(page, '₫35,190,000'));

  // filters (wait for the DOM state itself, not just __shotReady — the
  // hashchange render starts asynchronously after a select)
  await page.select('[data-filter="month"]', '2026-10');
  await page.waitForFunction(() => document.querySelectorAll('.tx-table tbody tr').length === 33);
  check('month filter Oct: 33 rows', true);
  await page.select('[data-filter="month"]', 'all');
  await page.waitForFunction(() => document.querySelectorAll('.tx-table tbody tr').length === 99);
  check('month filter all: 99 rows', true);
  await page.select('[data-filter="type"]', 'savings');
  await page.waitForFunction(() => document.querySelectorAll('.tx-table tbody tr').length === 6);
  check('type filter savings: 6 rows', true);
  await page.select('[data-filter="type"]', 'all');
  await page.waitForFunction(() => document.querySelectorAll('.tx-table tbody tr').length === 99);
  await page.type('#search-input', 'EVN');
  await page.waitForFunction(() => document.querySelectorAll('.tx-table tbody tr').length === 3, { timeout: 5000 });
  check('search EVN: 3 rows', true);
  await page.$eval('#search-input', (el) => { el.value = ''; });
  await page.type('#search-input', 'zzz-no-match');
  await page.waitForFunction(() => document.getElementById('view').innerText.includes('No transactions match these filters'), { timeout: 5000 });
  check('empty state shows', true);
  await page.click('[data-action="clear-filters"]');
  await page.waitForFunction(() => document.querySelectorAll('.tx-table tbody tr').length === 33, { timeout: 10000 });

  // persistence: add, reload, still there
  await page.type('#add-form input[name="desc"]', 'Persist check pho');
  await page.$eval('#add-form input[name="amount"]', (el) => { el.value = '50000'; });
  await page.click('#add-form button[type="submit"]');
  await page.waitForFunction(() => window.__shotReady === true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__shotReady === true);
  check('added transaction survives reload', await has(page, 'Persist check pho'));
  // clean it up via reset
  await page.click('[data-action="reset-data"]');
  await page.waitForFunction(() => location.hash === '#/' && window.__shotReady === true);

  // ---- goals ----
  await goto(page, '#/goals');
  check('goals show seed figures', (await has(page, '₫62,000,000 of ₫100,000,000')) && (await has(page, '₫14,500,000 of ₫25,000,000')) && (await has(page, '₫8,400,000 of ₫12,000,000')));
  await page.type('form[data-goal="emergency"] input[name="amount"]', '500000');
  await page.click('form[data-goal="emergency"] button[type="submit"]');
  await page.waitForFunction(() => window.__shotReady === true);
  check('add to goal updates saved', await has(page, '₫62,500,000 of ₫100,000,000'));
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__shotReady === true);
  check('goal contribution survives reload', await has(page, '₫62,500,000 of ₫100,000,000'));
  await page.click('[data-action="reset-data"]');
  await page.waitForFunction(() => location.hash === '#/' && window.__shotReady === true);
  await goto(page, '#/goals');
  check('clean state: goals back to seed', (await has(page, '₫62,000,000 of ₫100,000,000')) && (await has(page, '₫14,500,000 of ₫25,000,000')) && (await has(page, '₫8,400,000 of ₫12,000,000')));

  // ---- reports ----
  await goto(page, '#/reports');
  check('reports trend chart renders', (await page.$('svg')) !== null);
  check('reports like-for-like Oct', await has(page, '₫35.1M'));
  check('reports like-for-like Nov', await has(page, '₫35.2M'));
  check('reports like-for-like diff', await has(page, '+₫111,000 (+0.3%)'));
  check('reports like-for-like largest move', await has(page, 'Health +₫800,000'));
  check('reports note 1 Health over', await has(page, 'Health is ₫680,000 over its ₫1,500,000 monthly limit'));
  check('reports note 1 pct 145.3%', await has(page, '145.3% of the limit'));
  check('reports note 2 Dining move', await has(page, 'Dining out moved the most from September to October') && await has(page, '+₫460,000 (+25.8%)'));
  check('reports breakdown heading', await has(page, 'Rent & utilities is the largest category: ₫12,750,000, 36.2% of ₫35,190,000'));
  check('reports breakdown 9 rows + total', (await page.$$eval('.bd-row', (els) => els.length)) === 10);
  check('reports methodology note', await has(page, 'Full-month movement uses Sep vs Oct; Oct/Nov movement uses matching days 1–26.'));
  // month switcher: October
  await page.click('[data-action="report-month"][data-month="2026-10"]');
  await page.waitForFunction(() => window.__shotReady === true);
  check('reports Oct breakdown heading', await has(page, 'Rent & utilities is the largest category: ₫12,800,000, 35.1% of ₫36,460,000'));
  check('reports Oct note 1 Dining over', await has(page, 'Dining out is ₫240,000 over its ₫2,000,000 monthly limit'));

  // ---- reconciliation via DOM ----
  await goto(page, '#/budgets');
  const budgetSpent = await page.$$eval('.budget-row', (rows) =>
    rows.map((r) => Number(r.children[1].textContent.replace(/[₫,]/g, ''))));
  const budgetSum = budgetSpent.reduce((a, b) => a + b, 0);
  check('budgets spent sums to Nov total 35,190,000', budgetSum === 35190000, `got ${budgetSum}`);
  await goto(page, '#/reports');
  const bdSpent = await page.$$eval('.bd-row:not(.bd-total)', (rows) =>
    rows.map((r) => Number(r.children[2].textContent.replace(/[₫,]/g, ''))));
  const bdSum = bdSpent.reduce((a, b) => a + b, 0);
  check('reports breakdown sums to Nov total 35,190,000', bdSum === 35190000, `got ${bdSum}`);

  // ---- console / network hygiene ----
  check('zero console errors', consoleErrors.length === 0, consoleErrors.join(' | ').slice(0, 300));
  check('zero page errors', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 300));
  check('zero failed requests', failedRequests.length === 0, failedRequests.join(' | ').slice(0, 300));
} finally {
  await browser.close();
  server.kill();
}

console.log(results.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
