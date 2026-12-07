/*!
 * no-rewrap - animate a heading's font width/weight without its lines re-wrapping mid-animation.
 * MIT License. https://github.com/usmankhairdin/no-rewrap
 *
 * Markup: each visual line is an element with [data-line] inside the heading.
 *   <h1 class="hero"><span data-line>Every coin</span> <span data-line>in its place.</span></h1>
 *
 * Usage:
 *   import { noRewrap } from './no-rewrap.js';
 *   noRewrap(document.querySelector('.hero'), { from: { stretch: 150, weight: 200 }, to: { stretch: 100, weight: 700 } });
 */

const lerp = (a, b, t) => a + (b - a) * t;
const pose = (from, to, t) => ({ stretch: lerp(from.stretch, to.stretch, t), weight: lerp(from.weight, to.weight, t) });

function apply(el, p) {
  el.style.fontStretch = p.stretch + '%';
  el.style.fontWeight = String(p.weight);
}

/** Width of the line on one line in the given pose. */
function widthAt(line, p) {
  apply(line, p);
  return line.getBoundingClientRect().width;
}

/**
 * Animates every [data-line] of `heading` from `from` to `to`.
 * - A line that fits its heading in the final pose is held on one line, and its start pose is pulled toward the final
 *   pose until it fits too, so it never wraps during the animation.
 * - A line that does not fit in the final pose keeps the final pose for the whole animation (only opacity moves),
 *   so its line breaks never change.
 * Returns a Promise that resolves, when all lines have finished, to the list of Animation objects.
 * Respects prefers-reduced-motion: the heading is shown in its final pose at once.
 */
export async function noRewrap(heading, opts = {}) {
  const from = { stretch: 150, weight: 300, ...(opts.from || {}) };
  const to = { stretch: 100, weight: 700, ...(opts.to || {}) };
  const duration = opts.duration ?? 1100;
  const easing = opts.easing ?? 'cubic-bezier(.2,.7,.1,1)';
  const stagger = opts.stagger ?? 90;
  const lines = [...heading.querySelectorAll('[data-line]')];

  // Measure with the real typeface, never the fallback.
  if (document.fonts && document.fonts.ready) await document.fonts.ready;

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const available = heading.clientWidth;

  const runs = lines.map((line, i) => {
    // Each [data-line] is its own visual line, so a wider start pose can never push a neighbour onto another row.
    line.style.display = 'block';
    line.style.whiteSpace = 'nowrap';
    line.style.width = 'max-content';
    const finalWidth = widthAt(line, to);

    if (reduced) { line.style.whiteSpace = ''; line.style.width = ''; return Promise.resolve(); }

    let start;
    if (finalWidth <= available) {
      // Find the start pose closest to `from` that still fits (t = 0 is `from`, t = 1 is `to`).
      let lo = 0, hi = 1;
      if (widthAt(line, from) > available) {
        for (let k = 0; k < 12; k++) {
          const mid = (lo + hi) / 2;
          if (widthAt(line, pose(from, to, mid)) > available) lo = mid; else hi = mid;
        }
        start = pose(from, to, hi);
      } else {
        start = from;
      }
    } else {
      // Must wrap in its final pose: keep that pose, let it wrap, never change its width while animating.
      line.style.whiteSpace = '';
      line.style.width = '';
      start = to;
    }
    apply(line, to);

    const anim = line.animate(
      [
        { fontStretch: start.stretch + '%', fontWeight: start.weight, opacity: 0 },
        { fontStretch: to.stretch + '%', fontWeight: to.weight, opacity: 1 },
      ],
      { duration, easing, delay: i * stagger, fill: 'backwards' }
    );
    return anim;
  });

  await Promise.all(runs.map((a) => (a && a.finished) || a));
  return runs;
}
