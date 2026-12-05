// The OpenCode mark: a rounded terminal window with a prompt chevron and a cursor.
// Drawn from strokes so it can be drawn on (setGrow) and take a gradient.
import { svg } from '../core/dom.js';

let uid = 0;

/**
 * @param {object} o
 * @param {string[]} [o.gradient] colours for a diagonal gradient; otherwise currentColor
 * @param {number} [o.grow] 0..1 draw-on factor (animate it via setGrow)
 */
export function mark({ size = 28, gradient = null, grow = 1, stroke = 1.7 } = {}) {
  const id = `m${uid++}`;
  const root = svg('svg', {
    viewBox: '0 0 24 24', width: size, height: size,
    class: 'spark', 'aria-hidden': 'true', fill: 'none',
  });
  let paint = 'currentColor';
  if (gradient) {
    const g = svg('linearGradient', { id, x1: '0', y1: '0', x2: '1', y2: '1' });
    gradient.forEach((c, i) => g.append(svg('stop', { offset: i / (gradient.length - 1), 'stop-color': c })));
    root.append(svg('defs', {}, g));
    paint = `url(#${id})`;
  }
  const parts = [
    svg('rect', { x: 2.4, y: 2.4, width: 19.2, height: 19.2, rx: 5.4, stroke: paint, 'stroke-width': stroke }),
    svg('path', { d: 'M7.4 8.4 11.3 12l-3.9 3.6', stroke: paint, 'stroke-width': stroke, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }),
    svg('path', { d: 'M13.1 15.6h4.1', stroke: paint, 'stroke-width': stroke, 'stroke-linecap': 'round' }),
  ];
  for (const p of parts) {
    p.setAttribute('pathLength', '1');
    p.style.strokeDasharray = '1';
    root.append(p);
  }
  const setGrow = (k) => {
    for (const p of parts) p.style.strokeDashoffset = String(1 - Math.max(0, Math.min(1, k)));
  };
  setGrow(grow);
  root.setGrow = setGrow;
  return root;
}

// The mark was called "spark" throughout the app; keep the name for the stories.
export const spark = mark;
