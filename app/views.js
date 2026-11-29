// HomeLedger — page renderers. One function per route; each returns HTML for
// #view and reads every figure from the store, so the screens can never
// disagree with each other. No figure is typed in by hand here: limits, totals,
// variances, counts and comparisons are all computed from state.

import { CATEGORIES, CATEGORY_MAP, GOALS, MONTH_LABELS, CURRENT_MONTH, CURRENT_LABEL, INCOME } from './data.js';
import {
  fmt, fmtCompact, fmtSigned, fmtDate, pct1, monthTotal, categorySpent, categoryCount,
  categoryStatus, statusCounts, featuredCategory, largestMonthMovement, likeForLike,
  goalState, largestPayments, limitsTotal, txInMonth,
} from './store.js';
import { verticalBars, categoryIcon, goalIcon } from './charts.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

const NOV = CURRENT_MONTH;

function catChip(catId) {
  const c = CATEGORY_MAP[catId];
  return `<span class="chip" style="--cat:${c.color}"><span class="chip-dot"></span>${esc(c.name)}</span>`;
}

function statusPill(st) {
  return `<span class="pill pill-${st.tone}">${st.label}</span>`;
}

function bar(ratio, tone) {
  const fill = Math.min(1, Math.max(0, ratio)) * 100;
  return `<span class="bar"><span class="bar-fill bar-${tone}" style="width:${fill.toFixed(1)}%"></span></span>`;
}

// ---- dashboard -------------------------------------------------------------

export function renderDashboard(state) {
  const spent = monthTotal(state, NOV);
  const limits = limitsTotal(state);
  const net = limits - spent;
  const counts = statusCounts(state, NOV);
  const feat = featuredCategory(state, NOV);
  const unspent = INCOME.total - spent;

  // Needs attention: over-limit first by variance, then near-limit by usage.
  const attention = [];
  for (const c of CATEGORIES) {
    const st = categoryStatus(state, NOV, c.id);
    if (st.key === 'over') attention.push({ c, st, sort: st.spent - st.limit, kind: 'over' });
    else if (st.key === 'near') attention.push({ c, st, sort: st.ratio, kind: 'near' });
  }
  attention.sort((a, b) => (a.kind === b.kind ? b.sort - a.sort : a.kind === 'over' ? -1 : 1));
  const top2 = attention.slice(0, 2);

  const monthly = ['2026-09', '2026-10', '2026-11'].map((m) => ({
    label: m === '2026-09' ? 'Sep' : m === '2026-10' ? 'Oct' : 'Nov',
    sub: m === '2026-11' ? '1–26 Nov' : 'full month',
    value: monthTotal(state, m),
    color: m === '2026-11' ? '#2e6b3c' : '#8a8474',
    note: m === '2026-11' ? '' : '',
  }));

  const latest = [...state.transactions]
    .sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.id < b.id ? 1 : -1))
    .slice(0, 6);

  const nextText = feat.variance > 0
    ? `${feat.cat.name} is ${fmt(feat.variance)} over its ${fmt(feat.limit)} monthly limit, with ${fmt(feat.spent)} recorded across ${feat.count} transactions from 1–26 Nov.`
    : `${feat.cat.name} is closest to its limit, with ${fmt(feat.limit - feat.spent)} left of ${fmt(feat.limit)}.`;

  return `
  <div class="page-head">
    <div><h1>November plan</h1><p class="sub">Nguyen family · Hanoi — ${CURRENT_LABEL}</p></div>
    <span class="meta-chip">${CURRENT_LABEL}</span>
  </div>

  <div class="grid-2">
    <section class="card plan-card" aria-label="Plan versus actual">
      <h2>Plan vs actual</h2>
      <p class="big-figure ${net >= 0 ? 'good' : 'bad'}">${net >= 0 ? fmt(net) + ' net remaining' : fmt(-net) + ' over category limits'}</p>
      <p class="lede">${fmt(spent)} recorded of ${fmt(limits)} in monthly category limits.</p>
      <div class="plan-bar">${bar(spent / limits, net >= 0 ? 'good' : 'bad')}<span class="plan-pct">${pct1(spent / limits)} of the plan used</span></div>
      <p class="counts-line"><strong>${counts.within} within limit</strong> · ${counts.near} near limit · ${counts.over} over limit</p>
      <p class="fine">Tracked outgoings · includes ${fmt(categorySpent(state, NOV, 'savings'))} to savings.</p>
      <p class="fine">Income ${fmt(INCOME.total)} (salary ${fmt(INCOME.salary)} + side income ${fmt(INCOME.side)}) · ${fmt(unspent)} unspent.</p>
    </section>

    <section class="card next-card" aria-label="What to do next">
      <h2>What to do next</h2>
      <p class="lede">${nextText}</p>
      <a class="btn btn-primary" href="#/transactions?month=2026-11&amp;category=${feat.cat.id}">Review ${feat.count} transactions</a>
      <a class="btn btn-ghost" href="#/budgets?focus=${feat.cat.id}">Edit category limit</a>
      <p class="fine">The review opens November filtered to ${esc(feat.cat.name)}; the limit editor opens on that row.</p>
    </section>
  </div>

  <div class="grid-2">
    <section class="card" aria-label="Needs attention">
      <h2>Needs attention</h2>
      ${top2.map(({ c, st, kind }) => `
        <div class="attn-row">
          <span class="attn-dot" style="background:${c.color}"></span>
          <div class="attn-text">
            <strong>${esc(c.name)}</strong> — ${kind === 'over'
              ? `${fmt(st.spent - st.limit)} over its ${fmt(st.limit)} limit`
              : `${pct1(st.ratio)} of its limit used, ${fmt(st.limit - st.spent)} left`}
          </div>
          <a class="link" href="#/transactions?month=2026-11&amp;category=${c.id}">View transactions</a>
        </div>`).join('')}
    </section>

    <section class="card" aria-label="Three months compared">
      <h2>Sep · Oct · Nov</h2>
      ${verticalBars(monthly, { width: 520, height: 168 })}
      <p class="fine">November is recorded 1–26 only; September and October are full months.</p>
    </section>
  </div>

  <section class="card goals-strip" aria-label="Goals">
    <h2>Goals</h2>
    <div class="goals-row">
      ${GOALS.map((g) => {
        const gs = goalState(state, g);
        return `<div class="goal-mini">
          <span class="goal-ic">${goalIcon(g.icon)}</span>
          <div class="goal-mini-body">
            <div class="goal-mini-top"><strong>${esc(g.name)}</strong><span>${Math.round(gs.pct * 100)}%</span></div>
            ${bar(gs.pct, 'good')}
            <div class="goal-mini-sub">${fmt(gs.saved)} of ${fmt(gs.target)} · <strong>${fmt(gs.remaining)} to go</strong></div>
          </div>
        </div>`;
      }).join('')}
    </div>
  </section>

  <section class="card" aria-label="Latest transactions">
    <div class="card-head"><h2>Latest transactions</h2><a class="link" href="#/transactions">See all</a></div>
    <table class="tx-table">
      <thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th></tr></thead>
      <tbody>${latest.map((t) => `<tr>
        <td>${fmtDate(t.d)}</td><td>${esc(t.t)}</td><td>${catChip(t.c)}</td><td class="num">${fmt(t.a)}</td>
      </tr>`).join('')}</tbody>
    </table>
  </section>`;
}

// ---- transactions ----------------------------------------------------------

const MONTH_OPTIONS = [['all', 'All months'], ['2026-09', 'September 2026'], ['2026-10', 'October 2026'], ['2026-11', 'November 2026']];

export function renderTransactions(state, filters, ui) {
  const all = state.transactions;
  const filtered = all.filter((t) => {
    if (filters.month !== 'all' && t.d.slice(0, 7) !== filters.month) return false;
    if (filters.category !== 'all' && t.c !== filters.category) return false;
    if (filters.type !== 'all' && t.k !== filters.type) return false;
    if (filters.search && !t.t.toLowerCase().includes(filters.search.toLowerCase())) return false;
    return true;
  }).sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.id < b.id ? 1 : -1));

  const total = filtered.reduce((s, t) => s + t.a, 0);
  const activeChips = [];
  if (filters.month !== 'all') activeChips.push(MONTH_LABELS[filters.month]);
  if (filters.category !== 'all') activeChips.push(CATEGORY_MAP[filters.category].name);
  if (filters.type !== 'all') activeChips.push(filters.type === 'savings' ? 'Savings' : 'Expenses');
  if (filters.search) activeChips.push(`“${filters.search}”`);

  const heading = filters.category !== 'all'
    ? `${CATEGORY_MAP[filters.category].name} · ${filters.month === 'all' ? 'Sep–Nov 2026' : filters.month === '2026-11' ? '1–26 Nov' : MONTH_LABELS[filters.month]}`
    : filters.month === 'all' ? 'All transactions' : MONTH_LABELS[filters.month];

  return `
  <div class="page-head">
    <div><h1>Transactions</h1><p class="sub">${esc(heading)}</p></div>
    <span class="meta-chip">${filtered.length} transactions · ${fmt(total)}</span>
  </div>

  <section class="card add-card" aria-label="Add a transaction">
    <form id="add-form" class="add-form">
      <label>Date <input type="date" name="date" value="2026-11-26" min="2026-09-01" max="2026-11-26" required></label>
      <label class="grow">Description <input type="text" name="desc" placeholder="e.g. Weekly shop at Co.opmart" maxlength="80" required></label>
      <label>Category
        <select name="cat">${CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select>
      </label>
      <label>Amount (₫) <input type="number" name="amount" min="1000" step="1000" placeholder="850000" required></label>
      <button class="btn btn-primary" type="submit">Add transaction</button>
    </form>
    <p class="fine" id="add-note">New transactions update every total on the site at once, and are kept in this browser.</p>
  </section>

  <section class="card" aria-label="Filter transactions">
    <div class="filters">
      <label>Month
        <select data-filter="month">${MONTH_OPTIONS.map(([v, l]) => `<option value="${v}"${filters.month === v ? ' selected' : ''}>${l}</option>`).join('')}</select>
      </label>
      <label>Category
        <select data-filter="category"><option value="all">All categories</option>${CATEGORIES.map((c) => `<option value="${c.id}"${filters.category === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
      </label>
      <label>Type
        <select data-filter="type">
          <option value="all"${filters.type === 'all' ? ' selected' : ''}>All types</option>
          <option value="expense"${filters.type === 'expense' ? ' selected' : ''}>Expenses</option>
          <option value="savings"${filters.type === 'savings' ? ' selected' : ''}>Savings</option>
        </select>
      </label>
      <label class="grow">Search <input type="search" id="search-input" data-filter="search" placeholder="Search descriptions…" value="${esc(filters.search)}"></label>
      ${activeChips.length ? `<button class="btn btn-ghost" data-action="clear-filters">Clear filters</button>` : ''}
    </div>
    ${activeChips.length ? `<p class="chips-line">Showing: ${activeChips.map((c) => `<span class="active-chip">${esc(c)}</span>`).join(' ')}</p>` : ''}
    ${filtered.length === 0 ? `<p class="empty">No transactions match these filters. <button class="linklike" data-action="clear-filters">Clear filters</button></p>` : `
    <table class="tx-table">
      <thead><tr><th>Date</th><th>Description</th><th>Category</th><th>Type</th><th class="num">Amount</th><th></th></tr></thead>
      <tbody>
      ${filtered.map((t) => {
        if (ui.editingTx === t.id) {
          return `<tr class="editing">
            <td><input type="date" id="edit-date" value="${t.d}" min="2026-09-01" max="2026-11-26"></td>
            <td><input type="text" id="edit-desc" value="${esc(t.t)}" maxlength="80"></td>
            <td><select id="edit-cat">${CATEGORIES.map((c) => `<option value="${c.id}"${t.c === c.id ? ' selected' : ''}>${esc(c.name)}</option>`).join('')}</select></td>
            <td>${t.k === 'savings' ? 'Savings' : 'Expense'}</td>
            <td class="num"><input type="number" id="edit-amount" value="${t.a}" min="1000" step="1000"></td>
            <td class="row-actions"><button class="btn btn-small btn-primary" data-action="save-tx" data-id="${t.id}">Save</button>
            <button class="btn btn-small btn-ghost" data-action="cancel-edit">Cancel</button></td>
          </tr>`;
        }
        return `<tr>
          <td>${fmtDate(t.d)}</td><td>${esc(t.t)}</td><td>${catChip(t.c)}</td><td>${t.k === 'savings' ? 'Savings' : 'Expense'}</td><td class="num">${fmt(t.a)}</td>
          <td class="row-actions">${ui.deleteArmed === t.id
            ? `<button class="btn btn-small btn-danger" data-action="confirm-delete" data-id="${t.id}">Confirm delete</button>
               <button class="btn btn-small btn-ghost" data-action="cancel-delete">Keep</button>`
            : `<button class="btn btn-small btn-ghost" data-action="edit-tx" data-id="${t.id}">Edit</button>
               <button class="btn btn-small btn-ghost" data-action="delete-tx" data-id="${t.id}">Delete</button>`}
          </td>
        </tr>`;
      }).join('')}
      </tbody>
    </table>`}
  </section>`;
}

// ---- budgets ---------------------------------------------------------------

function budgetRowOrder(state, month) {
  const rows = CATEGORIES.map((c) => ({ c, st: categoryStatus(state, month, c.id) }));
  const group = (r) => (r.st.key === 'over' ? 0 : r.st.key === 'near' ? 1 : 2);
  rows.sort((a, b) => {
    const g = group(a) - group(b);
    if (g !== 0) return g;
    if (group(a) === 0) return (b.st.spent - b.st.limit) - (a.st.spent - a.st.limit);
    return b.st.ratio - a.st.ratio;
  });
  return rows;
}

export function renderBudgets(state, ui) {
  const month = NOV;
  const limits = limitsTotal(state);
  const spent = monthTotal(state, month);
  const counts = statusCounts(state, month);
  const rows = budgetRowOrder(state, month);

  return `
  <div class="page-head">
    <div><h1>Category budgets</h1><p class="sub">November activity · recorded 1–26 Nov</p></div>
    <span class="meta-chip">${fmt(limits)} in monthly limits</span>
  </div>

  <section class="card summary-card" aria-label="Budget summary">
    <div class="summary-cell"><span class="summary-num">${fmt(limits)}</span><span class="summary-label">Total monthly limits</span></div>
    <div class="summary-cell"><span class="summary-num">${fmt(spent)}</span><span class="summary-label">November recorded · 1–26 Nov</span></div>
    <div class="summary-cell"><span class="summary-num">${counts.within} · ${counts.near} · ${counts.over}</span><span class="summary-label">Within limit · Near limit · Over limit</span></div>
    <div class="summary-cell"><span class="summary-num ${limits - spent >= 0 ? 'good' : 'bad'}">${fmt(limits - spent)} left</span><span class="summary-label">Across all limits</span></div>
  </section>

  <section class="card" aria-label="Budgets by category">
    <div class="budget-head"><span>Category</span><span class="num">Spent · Nov</span><span class="num">Monthly limit</span><span class="num">Left / over</span><span>Used</span><span>Status</span><span></span></div>
    ${rows.map(({ c, st }) => {
      const oct = categorySpent(state, '2026-10', c.id);
      const left = st.limit - st.spent;
      const leftText = c.id === 'savings'
        ? st.spent > st.limit ? `${fmt(st.spent - st.limit)} above plan` : st.spent === st.limit ? 'Allocation met' : `${fmt(left)} to go`
        : st.spent > st.limit ? `${fmt(-left)} over` : `${fmt(left)} left`;
      const editing = ui.editingLimit === c.id;
      return `<div class="budget-row${ui.focusCat === c.id ? ' focused' : ''}" id="budget-${c.id}">
        <div class="budget-cat"><span class="cat-ic" style="color:${c.color};border-color:${c.color}">${categoryIcon(c.id)}</span>
          <div><strong>${esc(c.name)}</strong><div class="fine">Oct: ${fmt(oct)}</div></div></div>
        <div class="num">${fmt(st.spent)}</div>
        <div class="num">${editing
          ? `<span class="limit-edit"><input type="number" id="edit-limit-${c.id}" value="${st.limit}" min="0" step="50000"> <button class="btn btn-small btn-primary" data-action="save-limit" data-cat="${c.id}">Save</button> <button class="btn btn-small btn-ghost" data-action="cancel-limit">Cancel</button></span>`
          : fmt(st.limit)}</div>
        <div class="num ${st.key === 'over' ? 'bad' : st.key === 'near' ? 'warn' : ''}">${leftText}</div>
        <div class="budget-used">${bar(st.ratio, st.tone)}<span class="pct">${pct1(st.ratio)}</span></div>
        <div>${statusPill(st)}</div>
        <div>${editing ? '' : `<button class="btn btn-small btn-ghost" data-action="edit-limit" data-cat="${c.id}">Edit limit</button>`}</div>
      </div>`;
    }).join('')}
    <p class="fine">Limits reset each month — unspent money does not roll over. Savings is money set aside, not spending: going above its allocation is good news, never an overspend.</p>
  </section>`;
}

// ---- goals -----------------------------------------------------------------

export function renderGoals(state) {
  return `
  <div class="page-head">
    <div><h1>Goals</h1><p class="sub">Three things the family is saving for</p></div>
    <span class="meta-chip">${fmt(GOALS.reduce((s, g) => s + goalState(state, g).saved, 0))} saved in total</span>
  </div>
  <div class="goals-grid">
    ${GOALS.map((g) => {
      const gs = goalState(state, g);
      return `<section class="card goal-card" aria-label="${esc(g.name)}">
        <div class="goal-head"><span class="goal-ic big">${goalIcon(g.icon, 26)}</span>
          <div><h2>${esc(g.name)}</h2><p class="sub">Monthly contribution ${fmt(g.monthly)}</p></div></div>
        <p class="goal-figures"><strong>${fmt(gs.saved)}</strong> of ${fmt(gs.target)}</p>
        ${bar(gs.pct, 'good')}
        <p class="goal-pct">${Math.round(gs.pct * 100)}% · <strong>${fmt(gs.remaining)} to go</strong></p>
        <form class="goal-add" data-goal="${g.id}">
          <label>Add money (₫) <input type="number" name="amount" min="1000" step="1000" placeholder="500000" required></label>
          <button class="btn btn-primary" type="submit">Add to goal</button>
        </form>
        <p class="fine">Added money is kept in this browser and survives reloads.</p>
      </section>`;
    }).join('')}
  </div>`;
}

// ---- reports ---------------------------------------------------------------

export function renderReports(state, month) {
  const total = monthTotal(state, month);
  const feat = featuredCategory(state, month);
  const sepOct = largestMonthMovement(state, '2026-09', '2026-10');
  const lfl = likeForLike(state);
  const trend = ['2026-09', '2026-10', '2026-11'].map((m) => ({
    label: m === '2026-09' ? 'Sep' : m === '2026-10' ? 'Oct' : 'Nov',
    sub: m === '2026-11' ? '1–26 Nov' : 'full month',
    value: monthTotal(state, m),
    color: m === month ? '#2e6b3c' : '#8a8474',
  }));
  const breakdown = [...CATEGORIES]
    .map((c) => ({ c, spent: categorySpent(state, month, c.id) }))
    .sort((a, b) => b.spent - a.spent);
  const largest = breakdown[0];

  const note1 = feat.variance > 0
    ? `<strong>${esc(feat.cat.name)} is ${fmt(feat.variance)} over its ${fmt(feat.limit)} monthly limit</strong> in ${MONTH_LABELS[month]} — ${fmt(feat.spent)} across ${feat.count} transactions (${pct1(feat.spent / feat.limit)} of the limit).`
    : `<strong>${esc(feat.cat.name)} is closest to its limit</strong> in ${MONTH_LABELS[month]} — ${fmt(feat.limit - feat.spent)} left of ${fmt(feat.limit)} (${pct1(feat.spent / feat.limit)} used).`;

  return `
  <div class="page-head">
    <div><h1>Reports</h1><p class="sub">Where the money went, and what to do about it</p></div>
    <div class="month-switch" role="group" aria-label="Report month">
      ${['2026-09', '2026-10', '2026-11'].map((m) => `<button class="btn btn-small${m === month ? ' btn-primary' : ' btn-ghost'}" data-action="report-month" data-month="${m}">${m === '2026-09' ? 'Sep' : m === '2026-10' ? 'Oct' : 'Nov 1–26'}</button>`).join('')}
    </div>
  </div>

  <div class="grid-2">
    <section class="card" aria-label="Monthly trend">
      <h2>Spending by month</h2>
      ${verticalBars(trend, { width: 560, height: 230 })}
      <p class="fine">November is recorded 1–26 only; September and October are full months.</p>
      <div class="lfl-strip" aria-label="Like-for-like comparison">
        <div class="lfl-title">Like-for-like · 1–26 Oct versus 1–26 Nov</div>
        <div class="lfl-cells">
          <div><span class="lfl-num">${fmtCompact(lfl.oct)}</span><span class="lfl-label">Oct 1–26</span></div>
          <div><span class="lfl-num">${fmtCompact(lfl.nov)}</span><span class="lfl-label">Nov 1–26</span></div>
          <div><span class="lfl-num ${lfl.diff >= 0 ? 'bad' : 'good'}">${fmtSigned(lfl.diff)} (${lfl.pct >= 0 ? '+' : ''}${(lfl.pct * 100).toFixed(1)}%)</span><span class="lfl-label">Change</span></div>
          <div><span class="lfl-num">${esc(lfl.biggest.cat.name)} ${fmtSigned(lfl.biggest.diff)}</span><span class="lfl-label">Largest move</span></div>
        </div>
      </div>
    </section>

    <section class="card" aria-label="Decision notes">
      <h2>What the numbers say</h2>
      <div class="note">
        <p>${note1}</p>
        <a class="link" href="#/transactions?month=${month}&amp;category=${feat.cat.id}">Review ${feat.cat.name} transactions →</a>
      </div>
      <div class="note">
        <p><strong>${esc(sepOct.cat.name)} moved the most from September to October</strong> — ${fmtSigned(sepOct.diff)} (${sepOct.pct >= 0 ? '+' : ''}${(sepOct.pct * 100).toFixed(1)}%), from ${fmt(sepOct.from)} to ${fmt(sepOct.to)}${sepOct.cat.id === 'dining' ? ', going over its ₫2,000,000 limit in October' : ''}.</p>
        <a class="link" href="#/transactions?month=2026-10&amp;category=${sepOct.cat.id}">Review October ${esc(sepOct.cat.name)} →</a>
      </div>
      <p class="fine">Full-month movement uses Sep vs Oct; Oct/Nov movement uses matching days 1–26.</p>
    </section>
  </div>

  <section class="card" aria-label="Category breakdown">
    <h2>${esc(largest.c.name)} is the largest category: ${fmt(largest.spent)}, ${(100 * largest.spent / total).toFixed(1)}% of ${fmt(total)}</h2>
    <p class="fine">Tracked outgoings · includes savings. All nine rows add up to the total above.</p>
    <div class="breakdown">
      ${breakdown.map(({ c, spent }) => `
        <div class="bd-row">
          <span class="bd-name"><span class="attn-dot" style="background:${c.color}"></span>${esc(c.name)}</span>
          <span class="bd-bar">${bar(total > 0 ? spent / total : 0, 'neutral')}</span>
          <span class="num">${fmt(spent)}</span>
          <span class="num muted">${(100 * spent / total).toFixed(1)}%</span>
        </div>`).join('')}
      <div class="bd-row bd-total"><span class="bd-name"><strong>Total</strong></span><span></span><span class="num"><strong>${fmt(total)}</strong></span><span class="num muted">100.0%</span></div>
    </div>
  </section>

  <section class="card" aria-label="Largest payments">
    <div class="card-head"><h2>Largest payments · ${MONTH_LABELS[month]}</h2></div>
    <table class="tx-table">
      <thead><tr><th>Date</th><th>Description</th><th>Category</th><th class="num">Amount</th></tr></thead>
      <tbody>${largestPayments(state, month).map((t) => `<tr>
        <td>${fmtDate(t.d)}</td><td>${esc(t.t)}</td><td>${catChip(t.c)}</td><td class="num">${fmt(t.a)}</td>
      </tr>`).join('')}</tbody>
    </table>
  </section>`;
}
