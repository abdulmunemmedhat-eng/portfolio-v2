# Portfolio v2 (preview)

The second version of the portfolio. It lives in its own repository so the
published site at `abdulmunemmedhat-eng.github.io` keeps running unchanged
until this one is approved.

What is new here: the two latest projects — ECG calibration across hospitals
and the Arabic CV parser — sit in their own block above the nine systems, each
with a canvas graphic drawn in code (a heart beating on the ECG trace, a red
laser sweeping an Arabic CV). Nothing about the nine systems, the sound or the
layout changed.


The portfolio, built as a single inference request: scrolling moves the visitor
through the stack the work actually goes through — **Input → Preprocessing →
Model → Evaluation → Deploy** — and each stage changes the colour, the
background behaviour and the music.

Live at <https://abdulmunemmedhat-eng.github.io/>.

## What is where

```
index.html        generated page — do not edit by hand
styles.css        all styling
js/data.js        every word, number and link on the site (the source of truth)
js/app.js         stage tracking, router, filters, the preprocessing demo
js/flow.js        the live canvas: one particle field, five behaviours
js/score.js       the generated score (WebAudio, no audio files)
js/visuals.js     the two animated graphics on the new project cards
tools/gen.mjs     renders index.html from js/data.js
tools/og.html     source of og-image.png (rendered at 1200×630)
og-image.png      the share card
Abdulmunem-Medhat-CV.pdf
```

## Editing content

1. Change `js/data.js`.
2. Run `node tools/gen.mjs` (from the repository root).
3. Commit `js/data.js` and the regenerated `index.html`.

The generator is authoring tooling. Deployment is plain static files: nothing
runs at serve time, there is no build step on GitHub Pages, and the whole site
is HTML, CSS and vanilla ES modules.

To rebuild the share card, open `tools/og.html` in a browser at 1200×630 and
screenshot it, or render it headless:

```
node -e "..." # any headless Chrome screenshot of tools/og.html at 1200×630
```

## How the pieces work

**Background (`js/flow.js`).** One particle field. Each stage sets four weights —
grid snapping, neighbour links, streaming, speed — and the field interpolates
between them, so the same tokens scatter as raw input, snap into a lattice while
being cleaned, connect while the model runs, settle as results, then stream out
of the endpoint port at the right edge.

**Sound (`js/score.js`).** No mp3, no wav, nothing in the repo: every note is an
oscillator or a generated noise buffer, scheduled from a score written in code.
Each stage has its own maqam, tempo and layer set:

| stage | maqam | tempo | what plays |
| --- | --- | --- | --- |
| Input | Hijaz | 58 | drone, sparse irregular plucks |
| Preprocessing | Hijaz | 84 | drone, eighth-note plucks, brushed noise |
| Model | Bayati | 96 | pad, sixteenth arpeggio, plucks |
| Evaluation | Nahawand | 72 | bells on the half bar, kick, sine bass |
| Deploy | Rast | 100 | kick, shaker, arpeggio, bells |

The engine is created on the first press of the sound button — never on load —
and the choice is remembered in `localStorage` (`v3:sound`, kept under that key
so the setting survives from the first version of the page). A returning visitor
who turned sound on gets it started on their first interaction, because browsers
refuse to start audio without one. With `prefers-reduced-motion` the sound never
starts by itself; only the button starts it.

**New work (`js/visuals.js`).** Two projects added after the first release —
ECG calibration across hospitals and the Arabic CV parser — sit in their own
block above the nine systems, each with a canvas drawn from scratch: a heart
that beats on the same 72 bpm cycle as the ECG trace beside it, and a red laser
that sweeps an Arabic CV and locks a field on every line it crosses. One loop
drives both, only the ones on screen are painted, the pixel ratio is capped,
and `prefers-reduced-motion` gets a single frame. The nine systems below them
are untouched.

**Routing (`js/app.js`).** Hash based: `#input`, `#preprocess`, `#model`,
`#evaluation`, `#deploy` are the stages, `#systems` the grid, and
`#work/<slug>` opens a project's pipeline view in a native `<dialog>`. Every
stage is a real anchor, so the same links work with JavaScript off.

**Progressive enhancement.** All content is in the HTML: with scripting off you
still get the hero, the five stages, the demo's raw text, all nine systems with
their numbers, the certifications and the contact details. Scripting adds the
canvas, the sound, the demo steps, the filter and the project panel. Controls
that only work with scripting are hidden without it.

## Constraints this was built to

- No frameworks, no CDN, no webfonts, no build step. Vanilla ES modules.
- HTML + CSS + JS together stay under 250 KB before images (the only image is
  the 1200×630 share card, which is not loaded by the page itself).
- No layout shift: the canvas is a fixed background, the content is static
  markup, reveal animations only touch `opacity` and `transform`.
- The canvas drops to 30 particles, a 1.5 device-pixel ratio and no link lines
  on narrow screens, and stops entirely when the tab is hidden.
- Keyboard: skip link first in the tab order, visible focus everywhere,
  arrow keys move through the preprocessing steps, `Esc` closes the project
  panel.
- `prefers-reduced-motion` gets a single static frame of the background, no
  reveal transitions, instant scrolling, and no automatic sound.

## Numbers

Every figure on the page comes from the projects themselves (the nine systems
and the CV): six complaint categories, 0.8 MB served classifier, ~70% / ~42%
plate recognition, 26 evaluation questions, 3 PDF extractors measured, 5,500+
SMS messages, 1,000,000+ records, 5,000+ images. Nothing here was invented for
the page.
