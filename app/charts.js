// HomeLedger — SVG charts and the small inline symbols used across views.
// One job: draw the bars and icons. Every number comes from the caller, which
// reads it from the store, so a chart can never disagree with a table.

import { fmtCompact } from './store.js';

// A vertical bar chart: three monthly totals with a value label on each bar.
// `bars` is [{ label, sub, value, color, note }]. Values use the compact
// ₫35M form only because axis labels have no room for full figures.
export function verticalBars(bars, { width = 560, height = 240 } = {}) {
  const max = Math.max(...bars.map((b) => b.value), 1);
  const padTop = 34;
  const padBottom = 46;
  const plotH = height - padTop - padBottom;
  const gap = 26;
  const bw = (width - gap * (bars.length + 1)) / bars.length;
  const y = (v) => padTop + plotH * (1 - v / max);
  const parts = [];
  parts.push(`<svg viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Monthly totals chart">`);
  // baseline
  parts.push(`<line x1="0" y1="${padTop + plotH}" x2="${width}" y2="${padTop + plotH}" stroke="#ddd3c0" stroke-width="1"/>`);
  bars.forEach((b, i) => {
    const x = gap + i * (bw + gap);
    const top = y(b.value);
    const h = Math.max(2, padTop + plotH - top);
    parts.push(`<rect x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${bw.toFixed(1)}" height="${h.toFixed(1)}" rx="6" fill="${b.color}"/>`);
    parts.push(`<text x="${(x + bw / 2).toFixed(1)}" y="${(top - 8).toFixed(1)}" text-anchor="middle" font-size="15" font-weight="700" fill="#26221c">${fmtCompact(b.value)}</text>`);
    parts.push(`<text x="${(x + bw / 2).toFixed(1)}" y="${(padTop + plotH + 20).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="600" fill="#26221c">${b.label}</text>`);
    if (b.sub) {
      parts.push(`<text x="${(x + bw / 2).toFixed(1)}" y="${(padTop + plotH + 38).toFixed(1)}" text-anchor="middle" font-size="11.5" fill="#6f6a5e">${b.sub}</text>`);
    }
    if (b.note) {
      parts.push(`<text x="${(x + bw / 2).toFixed(1)}" y="${(top - 26).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="600" fill="#b3372e">${b.note}</text>`);
    }
  });
  parts.push('</svg>');
  return parts.join('');
}

// Small category glyphs, drawn in the category's own color. Simple geometric
// shapes, one per category, used identically in every view.
const ICON_PATHS = {
  groceries: '<path d="M4 9h16l-1.5 10h-13L4 9z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/>',
  rent: '<path d="M3 11l9-7 9 7v9h-6v-6h-6v6H3v-9z"/>',
  transport: '<rect x="4" y="4" width="16" height="12" rx="2"/><circle cx="8" cy="18" r="1.8"/><circle cx="16" cy="18" r="1.8"/><path d="M4 11h16"/>',
  dining: '<path d="M7 3v8a2 2 0 0 0 4 0V3M9 3v18M16 3c-2 1-3 3-3 6v3h3v9"/>',
  health: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z"/>',
  entertainment: '<circle cx="12" cy="12" r="9"/><path d="M10 8.5l6 3.5-6 3.5z"/>',
  kids: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z"/><path d="M19 19H6a2 2 0 0 0-2 2"/><path d="M8 7h7M8 11h5"/>',
  home: '<path d="M14 7l-1.5-2L14 3l1.5 2L14 7z"/><path d="M4 13l3-3 3 3M9 10v8M14 11l4 3v6h-8v-6"/>',
  savings: '<circle cx="12" cy="12" r="9"/><path d="M12 6v12M15.5 9.5c-.7-1-2-1.5-3.5-1.5-2 0-3.5 1-3.5 2.5s1.2 2 3 2.3c2 .3 3.5 1 3.5 2.7 0 1.5-1.5 2.5-3.5 2.5-1.5 0-2.8-.5-3.5-1.5"/>',
};

export function categoryIcon(catId, size = 18) {
  const path = ICON_PATHS[catId] || '<circle cx="12" cy="12" r="8"/>';
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

// Goal symbols: shield (emergency), mountains (Da Lat), washing machine.
const GOAL_PATHS = {
  shield: '<path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3z"/><path d="M9 12l2 2 4-4"/>',
  mountains: '<path d="M3 19l5-8 4 5 3-4 6 7H3z"/><circle cx="17" cy="7" r="2"/>',
  washer: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="14" r="4.5"/><path d="M8 7h4M16 7h1"/>',
};

export function goalIcon(icon, size = 22) {
  const path = GOAL_PATHS[icon] || GOAL_PATHS.shield;
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}
