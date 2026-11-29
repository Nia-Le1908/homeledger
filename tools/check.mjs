// Dev check: verifies the seeded data reconciles (not part of app/).
// Run: node tools/check.mjs
import { CATEGORIES, TRANSACTIONS, GOALS, INCOME, MONTHS } from '../app/data.js';

const fmt = (n) => '₫' + n.toLocaleString('en-US');
let fail = 0;
const check = (name, cond, extra = '') => {
  console.log(`${cond ? 'PASS' : 'FAIL'}  ${name}${extra ? ' — ' + extra : ''}`);
  if (!cond) fail++;
};

const monthOf = (d) => d.slice(0, 7);
const inMonth = (m) => TRANSACTIONS.filter((t) => monthOf(t.d) === m);
const catSpent = (m, c) => inMonth(m).filter((t) => t.c === c).reduce((s, t) => s + t.a, 0);
const rangeTotal = (m, d1, d2) =>
  TRANSACTIONS.filter((t) => monthOf(t.d) === m && t.d.slice(8) >= d1 && t.d.slice(8) <= d2)
    .reduce((s, t) => s + t.a, 0);

check('99 transactions', TRANSACTIONS.length === 99, `got ${TRANSACTIONS.length}`);
for (const m of MONTHS) check(`33 tx in ${m}`, inMonth(m).length === 33, `got ${inMonth(m).length}`);

const totals = Object.fromEntries(MONTHS.map((m) => [m, inMonth(m).reduce((s, t) => s + t.a, 0)]));
check('Sep total 34,580,000', totals['2026-09'] === 34580000, fmt(totals['2026-09']));
check('Oct total 36,460,000', totals['2026-10'] === 36460000, fmt(totals['2026-10']));
check('Nov total 35,190,000', totals['2026-11'] === 35190000, fmt(totals['2026-11']));
check('Grand total 106,230,000', totals['2026-09'] + totals['2026-10'] + totals['2026-11'] === 106230000);

const limitsTotal = CATEGORIES.reduce((s, c) => s + c.limit, 0);
check('Limits total 37,200,000', limitsTotal === 37200000, fmt(limitsTotal));
check('Nov net remaining 2,010,000', limitsTotal - totals['2026-11'] === 2010000);

// November per-category status
const NEAR_AT = 0.9;
const statusOf = (spent, limit, id) => {
  if (id === 'savings') return spent >= limit ? 'met' : spent / limit >= NEAR_AT ? 'near' : 'within';
  if (spent > limit) return 'over';
  if (spent / limit >= NEAR_AT) return 'near';
  return 'within';
};
const counts = { within: 0, near: 0, over: 0, met: 0 };
for (const c of CATEGORIES) {
  const s = catSpent('2026-11', c.id);
  const st = statusOf(s, c.limit, c.id);
  counts[st === 'met' ? 'within' : st]++;
  console.log(`  Nov ${c.name.padEnd(16)} spent ${fmt(s).padEnd(13)} limit ${fmt(c.limit).padEnd(13)} ${(100 * s / c.limit).toFixed(1)}%  ${st}${st === 'over' ? ` (+${fmt(s - c.limit)})` : st === 'near' ? ` (${fmt(c.limit - s)} left)` : ''}`);
}
check('Counts 5 within / 3 near / 1 over', counts.within === 5 && counts.near === 3 && counts.over === 1, JSON.stringify(counts));

// Featured category = largest adverse variance in November
let worst = null;
for (const c of CATEGORIES) {
  if (c.id === 'savings') continue;
  const v = catSpent('2026-11', c.id) - c.limit;
  if (!worst || v > worst.v) worst = { c, v, spent: catSpent('2026-11', c.id) };
}
check('Featured category is Health', worst.c.id === 'health', `${worst.c.name} over by ${fmt(worst.v)}`);
check('Health Nov: 5 tx, 2,180,000', inMonth('2026-11').filter((t) => t.c === 'health').length === 5 && worst.spent === 2180000);
check('Health over by 680,000', worst.v === 680000);
check('Dining over in Oct by 240,000', catSpent('2026-10', 'dining') - 2000000 === 240000);

// Sep -> Oct largest movement
let biggest = null;
for (const c of CATEGORIES) {
  const d = catSpent('2026-10', c.id) - catSpent('2026-09', c.id);
  if (!biggest || Math.abs(d) > Math.abs(biggest.d)) biggest = { c, d };
}
check('Largest Sep->Oct move is Dining +460,000', biggest.c.id === 'dining' && biggest.d === 460000, `${biggest.c.name} ${fmt(biggest.d)} (+${(100 * biggest.d / catSpent('2026-09', 'dining')).toFixed(1)}%)`);

// Like-for-like Oct 1-26 vs Nov 1-26
const oct26 = rangeTotal('2026-10', '01', '26');
const nov26 = rangeTotal('2026-11', '01', '26');
check('Oct 1-26 total 35,079,000', oct26 === 35079000, fmt(oct26));
check('Nov 1-26 total 35,190,000', nov26 === 35190000, fmt(nov26));
check('Like-for-like diff +111,000 (+0.3%)', nov26 - oct26 === 111000, fmt(nov26 - oct26));
let biggestLfl = null;
for (const c of CATEGORIES) {
  const d = rangeTotal('2026-11', '01', '26') * 0; // placeholder, computed below
  const o = TRANSACTIONS.filter((t) => monthOf(t.d) === '2026-10' && t.d.slice(8) <= '26' && t.c === c.id).reduce((s, t) => s + t.a, 0);
  const n = TRANSACTIONS.filter((t) => monthOf(t.d) === '2026-11' && t.d.slice(8) <= '26' && t.c === c.id).reduce((s, t) => s + t.a, 0);
  const dd = n - o;
  if (!biggestLfl || Math.abs(dd) > Math.abs(biggestLfl.d)) biggestLfl = { c, d: dd };
  void d;
}
check('Largest like-for-like move is Health +800,000', biggestLfl.c.id === 'health' && biggestLfl.d === 800000, `${biggestLfl.c.name} ${fmt(biggestLfl.d)}`);

// Largest category in November
let largestCat = null;
for (const c of CATEGORIES) {
  const s = catSpent('2026-11', c.id);
  if (!largestCat || s > largestCat.s) largestCat = { c, s };
}
check('Largest Nov category is Rent 12,750,000 (36.2%)', largestCat.c.id === 'rent' && largestCat.s === 12750000, `${(100 * largestCat.s / totals['2026-11']).toFixed(1)}%`);

// Goals
const goalChecks = [['emergency', 62000000, 100000000, 38000000, 62], ['dalat', 14500000, 25000000, 10500000, 58], ['washer', 8400000, 12000000, 3600000, 70]];
for (const [id, saved, target, togo, pct] of goalChecks) {
  const g = GOALS.find((x) => x.id === id);
  check(`Goal ${id}: ${pct}% · ${fmt(togo)} to go`, g.saved === saved && g.target === target && target - saved === togo && Math.round(100 * saved / target) === pct);
}
check('Income total 48,000,000', INCOME.total === 48000000);
check('Income - Nov outgoings = 12,810,000 unspent', INCOME.total - totals['2026-11'] === 12810000);

// No duplicate ids, valid dates, positive amounts, known categories
const ids = new Set(TRANSACTIONS.map((t) => t.id));
check('Unique ids', ids.size === 99);
check('All amounts positive integers', TRANSACTIONS.every((t) => Number.isInteger(t.a) && t.a > 0));
check('All categories known', TRANSACTIONS.every((t) => CATEGORIES.some((c) => c.id === t.c)));
check('All dates in Sep-Nov 2026', TRANSACTIONS.every((t) => t.d >= '2026-09-01' && t.d <= '2026-11-26'));

console.log(fail === 0 ? '\nALL DATA CHECKS PASS' : `\n${fail} CHECK(S) FAILED`);
process.exit(fail ? 1 : 0);
