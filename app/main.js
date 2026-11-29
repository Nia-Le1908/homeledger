// HomeLedger — router and wiring. One job: turn the hash into a view, and turn
// clicks and form submits into store changes. The views render; this file only
// connects them. `window.__shotReady` is false while a render is in flight and
// true once the new view is on screen, so a screenshot never catches a half
// render.

import { loadState, resetState, addTransaction, updateTransaction, deleteTransaction, setLimit, addToGoal, saveState } from './store.js';
import { renderDashboard, renderTransactions, renderBudgets, renderGoals, renderReports } from './views.js';
import { CATEGORIES, CATEGORY_MAP } from './data.js';

let state = loadState();
const view = document.getElementById('view');
const navLinks = [...document.querySelectorAll('[data-route]')];

let filters = { month: '2026-11', category: 'all', type: 'all', search: '' };
let ui = { editingTx: null, editingLimit: null, deleteArmed: null, focusCat: null };
let reportMonth = '2026-11';
let lastFocus = null;
let searchTimer = null;

window.__shotReady = false;

function parseHash() {
  const raw = location.hash.replace(/^#/, '') || '/';
  const [path, query] = raw.split('?');
  return { path, params: new URLSearchParams(query || '') };
}

function routeOf(path) {
  if (path === '/' || path === '') return 'dashboard';
  return path.replace(/^\//, '');
}

function buildTxHash() {
  const q = new URLSearchParams();
  if (filters.month !== 'all') q.set('month', filters.month);
  if (filters.category !== 'all') q.set('category', filters.category);
  if (filters.type !== 'all') q.set('type', filters.type);
  if (filters.search) q.set('search', filters.search);
  const qs = q.toString();
  return '#/transactions' + (qs ? '?' + qs : '');
}

function render() {
  window.__shotReady = false;
  const { path, params } = parseHash();
  const route = routeOf(path);
  const titles = {
    dashboard: 'HomeLedger — November plan',
    transactions: 'HomeLedger — Transactions',
    budgets: 'HomeLedger — Category budgets',
    goals: 'HomeLedger — Goals',
    reports: 'HomeLedger — Reports',
  };
  document.title = titles[route] || 'HomeLedger';

  for (const a of navLinks) a.setAttribute('aria-current', a.dataset.route === route ? 'page' : 'false');

  if (route === 'transactions') {
    const m = params.get('month');
    const c = params.get('category');
    const ty = params.get('type');
    const s = params.get('search');
    if (m !== null) filters.month = ['all', '2026-09', '2026-10', '2026-11'].includes(m) ? m : '2026-11';
    if (c !== null) filters.category = c === 'all' || CATEGORY_MAP[c] ? c : 'all';
    if (ty !== null) filters.type = ['all', 'expense', 'savings'].includes(ty) ? ty : 'all';
    if (s !== null) filters.search = s;
    view.innerHTML = renderTransactions(state, filters, ui);
  } else if (route === 'budgets') {
    const focus = params.get('focus');
    if (focus && CATEGORY_MAP[focus]) {
      ui.focusCat = focus;
      ui.editingLimit = focus;
    }
    view.innerHTML = renderBudgets(state, ui);
  } else if (route === 'goals') {
    view.innerHTML = renderGoals(state);
  } else if (route === 'reports') {
    view.innerHTML = renderReports(state, reportMonth);
  } else {
    view.innerHTML = renderDashboard(state);
  }

  // Restore focus where the user was typing, and open a focused budget editor.
  if (lastFocus) {
    const el = document.getElementById(lastFocus);
    if (el) {
      el.focus();
      if (el.setSelectionRange && el.type === 'search') el.setSelectionRange(el.value.length, el.value.length);
    }
    lastFocus = null;
  }
  if (route === 'budgets' && ui.focusCat) {
    const row = document.getElementById(`budget-${ui.focusCat}`);
    if (row) row.scrollIntoView({ block: 'center' });
    const input = document.getElementById(`edit-limit-${ui.focusCat}`);
    if (input) input.focus();
  }

  requestAnimationFrame(() => {
    window.__shotReady = true;
  });
}

function rerender(keepFocusId) {
  lastFocus = keepFocusId || null;
  render();
}

function validAmount(v) {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 1000 ? n : null;
}

function validDate(v) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v || '')) return null;
  if (v < '2026-09-01' || v > '2026-11-26') return null;
  return v;
}

// ---- clicks (delegated) ----------------------------------------------------

document.addEventListener('click', (ev) => {
  const el = ev.target.closest('[data-action]');
  if (!el) return;
  const action = el.dataset.action;

  if (action === 'clear-filters') {
    filters = { month: '2026-11', category: 'all', type: 'all', search: '' };
    ui.editingTx = null;
    ui.deleteArmed = null;
    location.hash = '#/transactions';
    // Re-render directly too: setting the hash fires no hashchange when the
    // hash is already '#/transactions' (e.g. after typing a search, which
    // lives in memory only), and then nothing would update.
    rerender();
    return;
  }
  if (action === 'edit-tx') {
    ui.editingTx = el.dataset.id;
    ui.deleteArmed = null;
    rerender();
    return;
  }
  if (action === 'cancel-edit') {
    ui.editingTx = null;
    rerender();
    return;
  }
  if (action === 'save-tx') {
    const id = el.dataset.id;
    const date = validDate(document.getElementById('edit-date')?.value);
    const desc = document.getElementById('edit-desc')?.value.trim();
    const cat = document.getElementById('edit-cat')?.value;
    const amount = validAmount(document.getElementById('edit-amount')?.value);
    if (!date || !desc || !CATEGORY_MAP[cat] || amount === null) {
      alert('Check the edited fields: a valid date in Sep–Nov 2026, a description, and an amount of at least ₫1,000.');
      return;
    }
    updateTransaction(state, id, { d: date, t: desc, c: cat, a: amount, k: cat === 'savings' ? 'savings' : 'expense' });
    ui.editingTx = null;
    rerender();
    return;
  }
  if (action === 'delete-tx') {
    ui.deleteArmed = el.dataset.id;
    rerender();
    return;
  }
  if (action === 'cancel-delete') {
    ui.deleteArmed = null;
    rerender();
    return;
  }
  if (action === 'confirm-delete') {
    deleteTransaction(state, el.dataset.id);
    ui.deleteArmed = null;
    rerender();
    return;
  }
  if (action === 'edit-limit') {
    ui.editingLimit = el.dataset.cat;
    ui.focusCat = el.dataset.cat;
    rerender();
    const input = document.getElementById(`edit-limit-${el.dataset.cat}`);
    if (input) input.focus();
    return;
  }
  if (action === 'cancel-limit') {
    ui.editingLimit = null;
    ui.focusCat = null;
    rerender();
    return;
  }
  if (action === 'save-limit') {
    const cat = el.dataset.cat;
    const amount = validAmount(document.getElementById(`edit-limit-${cat}`)?.value);
    if (amount === null) {
      alert('Enter a limit of at least ₫1,000.');
      return;
    }
    setLimit(state, cat, amount);
    ui.editingLimit = null;
    ui.focusCat = null;
    rerender();
    return;
  }
  if (action === 'report-month') {
    reportMonth = el.dataset.month;
    rerender();
    return;
  }
  if (action === 'reset-data') {
    if (confirm('Reset HomeLedger to the 99 seeded transactions? Your edits will be removed.')) {
      state = resetState();
      filters = { month: '2026-11', category: 'all', type: 'all', search: '' };
      ui = { editingTx: null, editingLimit: null, deleteArmed: null, focusCat: null };
      reportMonth = '2026-11';
      location.hash = '#/';
      render();
    }
    return;
  }
});

// ---- filters ----------------------------------------------------------------

document.addEventListener('change', (ev) => {
  const el = ev.target.closest('[data-filter]');
  if (!el) return;
  const key = el.dataset.filter;
  if (key === 'search') return; // search is handled on input
  filters[key] = el.value;
  ui.editingTx = null;
  ui.deleteArmed = null;
  location.hash = buildTxHash();
});

document.addEventListener('input', (ev) => {
  const el = ev.target.closest('[data-filter="search"]');
  if (!el) return;
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    filters.search = el.value.trim();
    ui.editingTx = null;
    ui.deleteArmed = null;
    rerender('search-input');
  }, 350);
});

// ---- forms ------------------------------------------------------------------

document.addEventListener('submit', (ev) => {
  const form = ev.target;
  ev.preventDefault();
  if (form.id === 'add-form') {
    const date = validDate(form.date.value);
    const desc = form.desc.value.trim();
    const cat = form.cat.value;
    const amount = validAmount(form.amount.value);
    const note = document.getElementById('add-note');
    if (!date || !desc || !CATEGORY_MAP[cat] || amount === null) {
      if (note) note.textContent = 'Could not add it — check the date (Sep–Nov 2026), description and amount (at least ₫1,000).';
      return;
    }
    addTransaction(state, { d: date, c: cat, t: desc, a: amount, k: cat === 'savings' ? 'savings' : 'expense' });
    if (note) note.textContent = `Added “${desc}” — ${new Intl.NumberFormat('en-US').format(amount)} ₫. Every total on the site now includes it.`;
    form.desc.value = '';
    form.amount.value = '';
    rerender();
    return;
  }
  if (form.classList.contains('goal-add')) {
    const goalId = form.dataset.goal;
    const amount = validAmount(form.amount.value);
    if (amount === null) {
      alert('Enter an amount of at least ₫1,000.');
      return;
    }
    addToGoal(state, goalId, amount);
    form.amount.value = '';
    rerender();
  }
});

window.addEventListener('hashchange', () => {
  if (routeOf(parseHash().path) !== 'budgets') {
    ui.focusCat = null;
    if (ui.editingLimit) ui.editingLimit = null;
  }
  render();
});

saveState(state);
render();
