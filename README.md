# no-rewrap

Animate a heading's variable-font width and weight without its line breaks changing mid-animation.

A heading that animates `font-stretch` or `font-weight` changes width on every frame, and the browser re-breaks the
text on every frame. A two-line heading can be three lines at the start and two at the end, so the page jumps when the
animation finishes. `no-rewrap` measures each line in its final pose first and only animates inside what fits.

- No dependencies, about 90 lines, plain ES module.
- Uses the Web Animations API (`element.animate`).
- Respects `prefers-reduced-motion`: the heading appears in its final pose at once.

**[Live demo](https://usmankhairdin.github.io/no-rewrap/)**

## Usage

```html
<h1 class="hero"><span data-line>Every coin</span> <span data-line>in its place.</span></h1>

<script type="module">
  import { noRewrap } from './no-rewrap.js';
  noRewrap(document.querySelector('.hero'), {
    from: { stretch: 150, weight: 200 },
    to:   { stretch: 100, weight: 800 },
  });
</script>
```

Each `[data-line]` element is one visual line. The font needs a width (`wdth`) axis for `stretch` to do anything.

### Options

| Option     | Default                            | Meaning                                  |
| ---------- | ---------------------------------- | ---------------------------------------- |
| `from`     | `{ stretch: 150, weight: 300 }`    | Start pose (font-stretch %, font-weight) |
| `to`       | `{ stretch: 100, weight: 700 }`    | Final pose                               |
| `duration` | `1100`                             | ms per line                              |
| `easing`   | `cubic-bezier(.2,.7,.1,1)`         | Any CSS easing                           |
| `stagger`  | `90`                               | ms between lines                         |

Returns a Promise that resolves to the list of `Animation` objects when every line has finished.

## How it works

1. Waits for `document.fonts.ready`, so it measures the real typeface, not the fallback.
2. Measures each line on one line in its **final** pose.
3. If the line fits the heading: holds it on one line and searches (binary search, 12 steps) for the start pose
   closest to `from` that also fits. Nothing can wrap during the animation.
4. If the line does not fit even in its final pose: lets it wrap and keeps the final width and weight for the whole
   animation (only opacity moves), so its breaks never change.

## Tested

Chrome, demo heading in Anybody (variable `wdth` 50-150, `wght` 100-900), heading widths 320, 420, 600, 900, 1100 and
1400 px. Each animation was paused and stepped through 60 points from start to end, reading the heading's height and
overflow at each point.

- With `no-rewrap`: one layout per width across all 60 points, no horizontal overflow.
- Control, the same animation without the library: at 900 px the heading went from 376 px to 251 px tall mid-animation
  (three lines to two), the jump this library prevents.

Not tested yet: Firefox, Safari, right-to-left text, headings whose width changes while animating (resize during the
animation is not handled; call `noRewrap` again after a resize).

## Demo

Live: https://usmankhairdin.github.io/no-rewrap/ (resize the window and press Replay).

Locally, serve the folder and open `index.html`:

```
python -m http.server 5241
```

Background article: [Animated headings that never change their line breaks](https://dev.to/ukdstore/animated-headings-that-never-change-their-line-breaks-3dg2).

## License

MIT. See [LICENSE](LICENSE).

---

I make website templates at [UKD Store](https://store.usmankhairdin.com/?utm_source=github&utm_campaign=no-rewrap).
This utility was written for this repository after solving the same problem in one of them.
