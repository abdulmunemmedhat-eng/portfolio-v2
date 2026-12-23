# portfolio-v2 — running it locally

Static site. No build step needed to view it.

## Open it
    python3 -m http.server 8000
    # then open http://localhost:8000

(Opening index.html directly with file:// works too, but the ES modules in js/ need a server.)

## Regenerate index.html
index.html is generated from js/data.js by tools/gen.mjs:

    node tools/gen.mjs

Edit js/data.js (projects, numbers, links), styles.css, and the files in js/.
Every animated figure is drawn in code: js/visuals.js (the ECG card and the ATS card),
js/cards.js (the nine project cards), js/score.js (the generated music), js/flow.js.

## Deploy
Push to main; GitHub Pages serves it at
https://abdulmunemmedhat-eng.github.io/portfolio-v2/
