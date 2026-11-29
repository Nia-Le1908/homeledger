// HomeLedger — state, persistence and the numbers every view reads.
// The store owns the transaction list, the editable monthly limits and the goal
// balances. It seeds from data.js on first run and keeps every later edit in
// localStorage (this browser only). All derived figures — monthly totals,
// category variances, the featured "what to do next" category, the like-for-like
// comparison — are pure functions of this state, so every screen agrees.

import { CATEGORIES, CATEGORY_MAP, GOALS, TRANSACTIONS, MONTHS, CURRENT_MONTH } from './data.js';

export const STORAGE_KEY = 'homeledger-r3';
export const NEAR_LIMIT_AT = 0.9; // 90% used counts as "Near limit", never "On track"

// ---- formatting -----------------------------------------------------------

export const fmt = (n) => '₫' + Math.round(n).toLocaleString('en-US');
export const fmtCompact = (n) => {
  const abs = Math.abs(n);
  if (abs >= 1000000) return '₫' + (n / 1000000).toFixed(n % 1000000 === 0 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (abs >= 1000) return '₫' + Math.round(n / 1000) + 'k';
  return fmt(n);
};
export const fmtSigned = (n) => (n >= 0 ? '+' : '−') + fmt(Math.abs(n));
export const fmtDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number);
  return `${d} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${y}`;
};
export const pct1 = (n) => `${(n * 100).toFixed(1)}%`;

// ---- state ----------------------------------------------------------------

function seedState() {
  return {
    version: 3,
    transactions: TRANSACTIONS.map((t) => ({ ...t })),
    limits: Object.fromEntries(CATEGORIES.map((c) => [c.id, c.limit])),
    goals: GOALS.map((g) => ({ id: g.id, saved: g.saved })),
    nextId: 100,
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return seedState();
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 3 || !Array.isArray(parsed.transactions)) return seedState();
    return parsed;
  } catch {
    return seedState();
  }
}

export function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetState() {
  localStorage.removeItem(STORAGE_KEY);
  return seedState();
}

// ---- derived figures (pure functions of state) ----------------------------

export const monthOf = (iso) => iso.slice(0, 7);
export const dayOf = (iso) => iso.slice(8, 10);

export function txInMonth(state, month) {
  return state.transactions.filter((t) => monthOf(t.d) === month);
}

export function txInRange(state, month, dayFrom, dayTo) {
  return state.transactions.filter((t) => monthOf(t.d) === month && dayOf(t.d) >= dayFrom && dayOf(t.d) <= dayTo);
}

export function monthTotal(state, month) {
  return txInMonth(state, month).reduce((s, t) => s + t.a, 0);
}

export function rangeTotal(state, month, dayFrom, dayTo) {
  return txInRange(state, month, dayFrom, dayTo).reduce((s, t) => s + t.a, 0);
}

export function categorySpent(state, month, catId) {
  return txInMonth(state, month).filter((t) => t.c === catId).reduce((s, t) => s + t.a, 0);
}

export function categoryCount(state, month, catId) {
  return txInMonth(state, month).filter((t) => t.c === catId).length;
}

export function limitsTotal(state) {
  return CATEGORIES.reduce((s, c) => s + (state.limits[c.id] ?? c.limit), 0);
}

// Status of one category in one month. Savings is money set aside: meeting or
// passing its allocation is "Allocation met" / "Above plan", shown in green —
// never a red overspend, and never a suggestion to cut it.
export function categoryStatus(state, month, catId) {
  const cat = CATEGORY_MAP[catId];
  const limit = state.limits[catId] ?? cat.limit;
  const spent = categorySpent(state, month, catId);
  const ratio = limit > 0 ? spent / limit : 0;
  if (catId === 'savings') {
    if (spent > limit) return { key: 'above', label: 'Above plan', tone: 'good', spent, limit, ratio };
    if (spent === limit) return { key: 'met', label: 'Allocation met', tone: 'good', spent, limit, ratio };
    if (ratio >= NEAR_LIMIT_AT) return { key: 'near', label: 'Near limit', tone: 'warn', spent, limit, ratio };
    return { key: 'within', label: 'Within limit', tone: 'ok', spent, limit, ratio };
  }
  if (spent > limit) return { key: 'over', label: 'Over limit', tone: 'bad', spent, limit, ratio };
  if (ratio >= NEAR_LIMIT_AT) return { key: 'near', label: 'Near limit', tone: 'warn', spent, limit, ratio };
  return { key: 'within', label: 'Within limit', tone: 'ok', spent, limit, ratio };
}

export function statusCounts(state, month) {
  const counts = { within: 0, near: 0, over: 0 };
  for (const c of CATEGORIES) {
    const st = categoryStatus(state, month, c.id);
    if (st.key === 'over') counts.over++;
    else if (st.key === 'near') counts.near++;
    else counts.within++; // 'within', 'met' and 'above' all count as within the plan
  }
  return counts;
}

// The featured category: the largest adverse variance (spent over limit) in the
// month, ignoring Savings. If nothing is over, the category closest to its limit.
export function featuredCategory(state, month) {
  let best = null;
  for (const c of CATEGORIES) {
    if (c.id === 'savings') continue;
    const st = categoryStatus(state, month, c.id);
    const variance = st.spent - st.limit;
    if (!best || variance > best.variance) {
      best = { cat: c, spent: st.spent, limit: st.limit, variance, count: categoryCount(state, month, c.id) };
    }
  }
  return best;
}

// Largest signed movement of one category between two full months.
export function largestMonthMovement(state, monthA, monthB) {
  let best = null;
  for (const c of CATEGORIES) {
    const a = categorySpent(state, monthA, c.id);
    const b = categorySpent(state, monthB, c.id);
    const diff = b - a;
    if (!best || Math.abs(diff) > Math.abs(best.diff)) {
      best = { cat: c, from: a, to: b, diff, pct: a > 0 ? diff / a : 0 };
    }
  }
  return best;
}

// Like-for-like: matching days 1–26 of October vs November, same inclusion rule.
export function likeForLike(state) {
  const oct = rangeTotal(state, '2026-10', '01', '26');
  const nov = rangeTotal(state, '2026-11', '01', '26');
  let biggest = null;
  for (const c of CATEGORIES) {
    const a = txInRange(state, '2026-10', '01', '26').filter((t) => t.c === c.id).reduce((s, t) => s + t.a, 0);
    const b = txInRange(state, '2026-11', '01', '26').filter((t) => t.c === c.id).reduce((s, t) => s + t.a, 0);
    const diff = b - a;
    if (!biggest || Math.abs(diff) > Math.abs(biggest.diff)) biggest = { cat: c, from: a, to: b, diff };
  }
  const diff = nov - oct;
  return { oct, nov, diff, pct: oct > 0 ? diff / oct : 0, biggest };
}

export function goalState(state, goalDef) {
  const saved = state.goals.find((g) => g.id === goalDef.id)?.saved ?? goalDef.saved;
  return { ...goalDef, saved, remaining: goalDef.target - saved, pct: saved / goalDef.target };
}

export function largestPayments(state, month, n = 5) {
  return [...txInMonth(state, month)].sort((a, b) => b.a - a.a).slice(0, n);
}

// ---- mutations -------------------------------------------------------------

export function addTransaction(state, tx) {
  const id = `u${state.nextId++}`;
  state.transactions.push({ id, ...tx });
  saveState(state);
  return id;
}

export function updateTransaction(state, id, patch) {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) return false;
  Object.assign(tx, patch);
  saveState(state);
  return true;
}

export function deleteTransaction(state, id) {
  const i = state.transactions.findIndex((t) => t.id === id);
  if (i === -1) return false;
  state.transactions.splice(i, 1);
  saveState(state);
  return true;
}

export function setLimit(state, catId, limit) {
  state.limits[catId] = limit;
  saveState(state);
}

export function addToGoal(state, goalId, amount) {
  const g = state.goals.find((x) => x.id === goalId);
  if (!g) return false;
  g.saved += amount;
  saveState(state);
  return true;
}

export { MONTHS, CURRENT_MONTH };
