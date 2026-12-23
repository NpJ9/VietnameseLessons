// SVG and HTML charts: the ring on Today, and the calendar, line and bars on Progress.
// Colours come from CSS classes, so light and dark mode both work.
import { el } from './ui.js';

const NS = 'http://www.w3.org/2000/svg';

function svgEl(tag, attrs) {
  const n = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
  return n;
}

const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// One arc of a circle, from `start` to `start + len` (both in % of the circle).
function arc(r, start, len, cls) {
  const c = svgEl('circle', { cx: 50, cy: 50, r, pathLength: 100, class: cls });
  c.style.strokeDasharray = `${len} ${100 - len}`;
  c.style.strokeDashoffset = String(-start);
  return c;
}

// A progress ring.
//   fraction: 0–1 for one continuous arc, or
//   segments: ['on', 'off', 'accent', …] for equal pieces with gaps (lessons in a unit, today's checklist).
// center: node(s) shown in the middle. label: accessible name.
export function ring({ fraction, segments, size = 120, width = 10, center, label, cls = '', animate = true }) {
  const r = 50 - width / 2;
  const svg = svgEl('svg', { viewBox: '0 0 100 100', width: size, height: size, 'aria-hidden': 'true', class: 'ring-svg' });
  svg.style.setProperty('--w', width);

  if (segments) {
    const gap = segments.length > 1 ? Math.min(6, 40 / segments.length) : 0;
    const len = 100 / segments.length;
    segments.forEach((s, i) => svg.append(arc(r, i * len + gap / 2, len - gap, `ring-seg ring-${s}`)));
  } else {
    const f = Math.max(0, Math.min(1, fraction || 0));
    svg.append(arc(r, 0, 100, 'ring-track'));
    if (f > 0) {
      const v = arc(r, 0, f * 100, 'ring-val');
      if (animate && !reduceMotion()) {
        v.style.strokeDasharray = '0 100';
        requestAnimationFrame(() => requestAnimationFrame(() => { v.style.strokeDasharray = `${f * 100} ${100 - f * 100}`; }));
      }
      svg.append(v);
    }
  }

  return el('div', { class: `ring ${cls}`.trim(), role: 'img', 'aria-label': label, title: label, style: `width:${size}px;height:${size}px` },
    svg, center && el('div', { class: 'ring-center' }, center));
}

// ---------- Tooltip shared by the charts ----------
let tip = null;
function showTip(x, y, value, label) {
  if (!tip) {
    tip = el('div', { class: 'chart-tip', 'aria-hidden': 'true' });
    document.body.append(tip);
    window.addEventListener('hashchange', hideTip);
  }
  tip.replaceChildren(el('strong', {}, value), el('span', {}, label));
  tip.hidden = false;
  const half = tip.offsetWidth / 2;
  const cx = Math.max(half + 8, Math.min(x, document.documentElement.clientWidth - half - 8));
  tip.style.left = `${cx + window.scrollX}px`;
  tip.style.top = `${y + window.scrollY}px`;
}
function hideTip() { if (tip) tip.hidden = true; }

const parse = (ds) => new Date(`${ds}T12:00`);
export const fmtDay = (ds) => parse(ds).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

// Calendar of days, a column per week (Monday first), darker = more done.
//   days: [{ date, level: 0–4, text }] oldest first, starting on a Monday.
export function calendar(days, label) {
  const weeks = Math.ceil(days.length / 7);
  const months = [];
  for (let w = 0; w < weeks; w++) {
    const d = parse(days[w * 7].date);
    const name = d.toLocaleDateString('en-GB', { month: 'short' });
    // Label a month at its first full week, if there's room for it.
    if (d.getDate() <= 7 && w < weeks - 1) months.push(el('span', { style: `grid-column:${w + 1} / span 2` }, name));
  }
  const cells = days.map((d) => el('span', { class: `cal-day cal-${d.level}`, role: 'img', 'aria-label': `${fmtDay(d.date)}: ${d.text}` }));
  const grid = el('div', { class: 'cal-grid', role: 'group', 'aria-label': label }, cells);
  grid.addEventListener('pointerover', (e) => {
    const i = cells.indexOf(e.target);
    if (i < 0) return hideTip();
    const r = cells[i].getBoundingClientRect();
    showTip(r.left + r.width / 2, r.top - 6, days[i].text, fmtDay(days[i].date));
  });
  grid.addEventListener('pointerleave', hideTip);
  return el('div', { class: 'cal', style: `--weeks:${weeks}` },
    el('div', { class: 'cal-months', 'aria-hidden': 'true' }, months),
    el('div', { class: 'cal-names', 'aria-hidden': 'true' }, ['Mon', '', 'Wed', '', 'Fri', '', ''].map((n) => el('span', {}, n))),
    grid);
}

// A single line over time with a soft fill. points: [{ date, value }], one per day.
// Redraws itself to fit its box. unit(value) gives the tooltip text.
export function lineChart(points, { label, unit }) {
  const box = el('div', { class: 'line-chart', role: 'img', 'aria-label': label });
  const H = 220, T = 24, B = 28, L = 34, R = 12;
  const max = Math.max(...points.map((p) => p.value));
  // A round top value with 2–4 gridlines.
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250].find((s) => max / s <= 4) ?? 500;
  const top = Math.max(step, Math.ceil(max / step) * step);

  function draw() {
    const W = box.clientWidth;
    if (!W) return;
    const x = (i) => L + (points.length > 1 ? (i / (points.length - 1)) * (W - L - R) : (W - L - R) / 2);
    const y = (v) => H - B - (v / top) * (H - T - B);
    const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, width: W, height: H, 'aria-hidden': 'true' });
    const text = (tx, ty, s, anchor) => {
      const n = svgEl('text', { x: tx, y: ty, 'text-anchor': anchor, class: 'axis-text' });
      n.textContent = s;
      svg.append(n);
    };
    for (let v = 0; v <= top; v += step) {
      svg.append(svgEl('line', { x1: L, x2: W - R, y1: y(v), y2: y(v), class: v ? 'grid-line' : 'base-line' }));
      text(L - 8, y(v) + 4, v, 'end');
    }
    const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.value).toFixed(1)}`).join('');
    const last = points.length - 1;
    svg.append(
      svgEl('path', { d: `${line}L${x(last)} ${y(0)}L${x(0)} ${y(0)}Z`, class: 'area' }),
      svgEl('path', { d: line, class: 'line' }),
      svgEl('circle', { cx: x(last), cy: y(points[last].value), r: 5, class: 'line-dot' }));
    text(x(0), H - 8, fmtDay(points[0].date), points.length > 1 ? 'start' : 'middle');
    if (points.length > 1) text(x(last), H - 8, 'Today', 'end');

    const cross = svgEl('line', { y1: T, y2: H - B, class: 'cross', visibility: 'hidden' });
    const dot = svgEl('circle', { r: 5, class: 'line-dot', visibility: 'hidden' });
    svg.append(cross, dot);
    svg.addEventListener('pointermove', (e) => {
      const r = svg.getBoundingClientRect();
      const i = Math.max(0, Math.min(last, Math.round(((e.clientX - r.left - L) / (W - L - R)) * last)));
      const px = x(i), py = y(points[i].value);
      cross.setAttribute('x1', px); cross.setAttribute('x2', px);
      dot.setAttribute('cx', px); dot.setAttribute('cy', py);
      for (const n of [cross, dot]) n.setAttribute('visibility', 'visible');
      showTip(r.left + px, r.top + py - 12, unit(points[i].value), fmtDay(points[i].date));
    });
    svg.addEventListener('pointerleave', () => {
      for (const n of [cross, dot]) n.setAttribute('visibility', 'hidden');
      hideTip();
    });
    box.replaceChildren(svg);
  }
  new ResizeObserver(draw).observe(box);
  return box;
}

// Horizontal bars for percentages. rows: [{ label, right, total }]
export function accuracyBars(rows) {
  return el('ul', { class: 'bars' }, rows.map((r) => {
    const pct = Math.round((r.right / r.total) * 100);
    return el('li', {},
      el('span', { class: 'bars-label' }, r.label),
      el('span', { class: 'bars-track', 'aria-hidden': 'true' }, el('span', { style: `width:${pct}%` })),
      el('span', { class: 'bars-value' }, `${pct}%`),
      el('span', { class: 'bars-note' }, `${r.right} of ${r.total}`));
  }));
}
