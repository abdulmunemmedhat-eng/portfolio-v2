/* ==========================================================================
   gen.mjs — renders index.html from js/data.js.
   The published site is plain static files: this script is authoring tooling,
   not a build step for the deployment. Run it after editing data.js:

     node tools/gen.mjs
   ========================================================================== */

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import {
  site,
  stages,
  modalities,
  normalizer,
  decision,
  recipes,
  stack,
  metrics,
  audit,
  programs,
  education,
  certifications,
  activities,
  projects,
  newWork,
  measured,
  categories,
} from "../js/data.js";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "..", "index.html");
const esc = (s) =>
  String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));

const attr = esc;

/* ---------- pieces ---------- */

const rail = stages
  .map(
    (s) => `        <li><a href="#${s.id}" data-stage="${s.id}"${
      s.id === "input" ? ' aria-current="true"' : ""
    }><span class="num">${s.num}</span>${esc(s.name)}</a></li>`
  )
  .join("\n");

const legend = stages
  .map(
    (s, i) =>
      `${i ? '<span class="arrow" aria-hidden="true">&rarr;</span>' : ""}<a href="#${
        s.id
      }" data-stage="${s.id}">${s.num} ${esc(s.name)}</a>`
  )
  .join("");

const modalityItems = modalities
  .map(
    (m, i) => `        <li class="modality reveal">
          <span class="n">${String(i + 1).padStart(2, "0")}</span>
          <h4>${esc(m.label)}</h4>
          <p>${esc(m.note)}</p>
        </li>`
  )
  .join("\n");

const demoButtons = normalizer.steps
  .map(
    (s, i) => `            <button type="button" data-step="${s.id}" data-note="${attr(
      s.note
    )}" aria-selected="${i === 0 ? "true" : "false"}">${esc(s.label)}</button>`
  )
  .join("\n");

const afterItems = normalizer.after.map((a) => `        <li>${esc(a)}</li>`).join("\n");

const decisionLines = decision.lines
  .map(
    ([key, val], i) =>
      `          <div>${i === 0 ? '<span class="brace">{</span>' : ""}<span class="key">"${esc(
        key
      )}"</span><span class="brace">: </span><span class="val">"${esc(val)}"</span>${
        i === decision.lines.length - 1 ? "" : '<span class="brace">,</span>'
      }</div>`
  )
  .join("\n");

const recipeItems = recipes
  .map(
    (r) => `          <li>
            <div class="r-name">${esc(r.name)}<span>${esc(r.line)}</span></div>
            <p class="r-detail">${esc(r.detail)}</p>
          </li>`
  )
  .join("\n");

const stackGroups = stack
  .map(
    (g) => `        <div class="stack-group reveal">
          <h4>${esc(g.title)}</h4>
          <ul class="chips">${g.items.map((i) => `<li>${esc(i)}</li>`).join("")}</ul>
        </div>`
  )
  .join("\n");

const metricItems = metrics
  .map(
    (m) => `        <li><span class="v">${esc(m.value)}</span><span class="l">${esc(m.label)}</span></li>`
  )
  .join("\n");

const programItems = programs
  .map(
    (p) => `          <li class="reveal">
            <p class="when">${esc(p.meta)}</p>
            <h4>${esc(p.title)}</h4>
            <p class="sub">${esc(p.subtitle)}</p>
            <ul>${p.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
          </li>`
  )
  .join("\n");

const eduItems = education
  .map(
    (e) => `          <li>
            <div><span class="c-title">${esc(e.title)}</span><span class="c-issuer">${esc(
      e.org
    )}${e.note ? ` · ${esc(e.note)}` : ""}</span></div>
            <span class="c-date">${esc(e.date)}</span>
          </li>`
  )
  .join("\n");

const certItems = certifications
  .map(
    (c) => `          <li>
            <div><span class="c-title">${esc(c.title)}</span><span class="c-issuer">${esc(
      c.issuer
    )}</span></div>
            <span class="c-date">${esc(c.date)}</span>
          </li>`
  )
  .join("\n");

const activityItems = activities
  .map(
    (a) => `          <li>
            <div><span class="a-title">${esc(a.title)}</span><span class="a-sub">${esc(
      a.subtitle
    )}</span></div>
            <span class="a-date">${esc(a.date)}</span>
          </li>`
  )
  .join("\n");

const filterButtons = categories
  .map(
    (c, i) =>
      `          <button type="button" data-cat="${esc(c)}" aria-pressed="${
        i === 0 ? "true" : "false"
      }">${esc(c)}</button>`
  )
  .join("\n");

const projectCards = projects
  .map(
    (p) => `        <li class="card reveal" data-category="${esc(p.category)}">
          ${p.figure ? `<div class="strip" style="--viz: ${attr(p.figure.color)}"><canvas data-visual="${attr(
      p.figure.key
    )}" role="img" aria-label="${attr(p.figure.alt)}"></canvas></div>` : ""}
          <div class="card-top"><span class="cat">${esc(p.category)}</span><span class="card-sub">${esc(
      p.subtitle
    )}</span></div>
          <h4>${esc(p.title)}</h4>
          <p class="meta">${esc(p.meta)}</p>
          <ul class="points">${p.bullets
            .slice(0, 3)
            .map((b) => `<li>${esc(b)}</li>`)
            .join("")}</ul>
          <ul class="chips tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
          <div class="card-foot">
            <button type="button" data-project="${esc(p.slug)}">Pipeline view</button>
            ${p.links
              .map(
                (l) =>
                  `<a class="ext" href="${attr(l.url)}" target="_blank" rel="noopener">${esc(
                    l.label
                  )}</a>`
              )
              .join("")}
          </div>
        </li>`
  )
  .join("\n");

const newWorkCards = newWork
  .map(
    (p) => `        <li class="card card--new reveal">
          <div class="shot" style="--viz: ${attr(p.visual.color)}">
            ${p.visual.key === "ecg"
              ? `<canvas data-visual="ecg" role="img" aria-label="${attr(p.visual.alt)}"></canvas>`
              : `<canvas data-visual="${attr(p.visual.key)}" role="img" aria-label="${attr(p.visual.alt)}"></canvas>`}
          </div>
          <div class="new-body">
            <div class="card-top"><span class="cat">${esc(p.category)}</span><span class="card-sub">${esc(
      p.subtitle
    )}</span></div>
            <h4>${esc(p.title)}</h4>
            <p class="meta">${esc(p.meta)}</p>
            <ul class="points">${p.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
            <ul class="chips tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
            <div class="card-foot">
              ${p.links
                .map(
                  (l) =>
                    `<a class="ext" href="${attr(l.url)}" target="_blank" rel="noopener">${esc(
                      l.label
                    )}</a>`
                )
                .join("")}
            </div>
          </div>
        </li>`
  )
  .join("\n");

const measuredCards = measured
  .map(
    (p) => `        <li class="card card--new reveal">
          <div class="shot" style="--viz: ${attr(p.visual.color)}">
            <canvas data-visual="${attr(p.visual.key)}" role="img" aria-label="${attr(p.visual.alt)}"></canvas>
          </div>
          <div class="new-body">
            <div class="card-top"><span class="cat">${esc(p.category)}</span><span class="card-sub">${esc(
      p.subtitle
    )}</span></div>
            <h4>${esc(p.title)}</h4>
            <p class="meta">${esc(p.meta)}</p>
            <ul class="points">${p.bullets.map((b) => `<li>${esc(b)}</li>`).join("")}</ul>
            <ul class="chips tags">${p.tags.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
            <div class="card-foot">
              ${p.links
                .map(
                  (l) =>
                    `<a class="ext" href="${attr(l.url)}" target="_blank" rel="noopener">${esc(
                      l.label
                    )}</a>`
                )
                .join("")}
            </div>
          </div>
        </li>`
  )
  .join("\n");

const year = new Date().getFullYear();

/* ---------- the page ---------- */

const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(site.title)}</title>
  <meta name="description" content="${attr(site.description)}">
  <meta name="author" content="Abdulmunem Medhat">
  <meta name="theme-color" content="#070a0f">
  <meta name="color-scheme" content="dark">
  <link rel="canonical" href="https://abdulmunemmedhat-eng.github.io/">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="Abdulmunem Medhat">
  <meta property="og:title" content="${attr(site.title)}">
  <meta property="og:description" content="${attr(site.description)}">
  <meta property="og:url" content="https://abdulmunemmedhat-eng.github.io/">
  <meta property="og:image" content="https://abdulmunemmedhat-eng.github.io/og-image.png">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="Abdulmunem Medhat, AI and machine learning engineer: input, preprocessing, model, evaluation, deploy">
  <meta property="og:locale" content="en_US">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:title" content="${attr(site.title)}">
  <meta name="twitter:description" content="${attr(site.description)}">
  <meta name="twitter:image" content="https://abdulmunemmedhat-eng.github.io/og-image.png">
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Person",
    "name": "Abdulmunem Medhat",
    "jobTitle": "AI & Machine Learning Engineer",
    "description": "${site.description.replace(/"/g, '\\"')}",
    "url": "https://abdulmunemmedhat-eng.github.io/",
    "email": "mailto:${site.email}",
    "sameAs": [
      "${site.github}",
      "${site.linkedin}"
    ],
    "alumniOf": {
      "@type": "CollegeOrUniversity",
      "name": "Egyptian E-Learning University"
    },
    "knowsAbout": [
      "Artificial Intelligence",
      "Machine Learning",
      "Natural Language Processing",
      "Arabic NLP",
      "Retrieval-augmented generation",
      "Computer Vision",
      "Python",
      "FastAPI"
    ]
  }
  </script>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='%23070a0f'/%3E%3Cpath d='M14 40h8l6-16 6 22 5-14h11' fill='none' stroke='%2367e8f9' stroke-width='3.4' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E" type="image/svg+xml">
  <link rel="stylesheet" href="styles.css">
</head>
<body data-stage="input">
<a class="skip" href="#main">Skip to content</a>
<canvas id="flow" aria-hidden="true"></canvas>

<header class="bar">
  <a class="brand" href="#input"><span class="mono">AM</span><span>Abdulmunem Medhat</span></a>
  <nav aria-label="Pipeline stages">
    <ol class="rail">
${rail}
    </ol>
  </nav>
  <button class="sound" id="sound" type="button" aria-pressed="false" aria-label="Turn the generated sound on">
    <span class="bars" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
    <span class="sound-label">Sound off</span>
  </button>
</header>

<main id="main">
  <!-- 01 · INPUT -->
  <section class="stage stage--input" id="input" data-stage="input" aria-labelledby="stage-input">
    <div class="stage-inner wrap">
      <div class="hero">
        <div>
          <p class="hero-eyebrow"><span class="pulse" aria-hidden="true"></span>${stages[0].num} · ${esc(
  stages[0].name
)} — ${esc(stages[0].hint)}</p>
          <h1 id="stage-input">Abdulmunem<span class="surname">Medhat</span></h1>
          <p class="hero-role">${esc(site.role)} <span>· ${esc(site.location)}</span></p>
          <p class="hero-lede">${esc(site.lede)}</p>
          <p class="avail"><span class="dot" aria-hidden="true"></span>${esc(site.availability)}</p>
          <div class="cta">
            <a class="btn btn--primary" href="${attr(site.cv)}" download="${attr(site.cvName)}">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M12 3v12"/><path d="m7 11 5 5 5-5"/><path d="M4 20h16"/></svg>
              Download CV
            </a>
            <a class="btn" href="mailto:${attr(site.email)}">Email me</a>
            <a class="btn" href="#new-work">See all twelve projects</a>
          </div>
          <p class="hero-facts">
            <span><span class="k">Mail</span><a href="mailto:${attr(site.email)}">${esc(
  site.email
)}</a></span>
            <span><span class="k">GitHub</span><a href="${attr(
              site.github
            )}" target="_blank" rel="noopener">${esc(site.githubLabel)}</a></span>
            <span><span class="k">LinkedIn</span><a href="${attr(
              site.linkedin
            )}" target="_blank" rel="noopener">${esc(site.linkedinLabel)}</a></span>
          </p>
        </div>

        <div class="request reveal" role="group" aria-label="The response this page returns">
          <div class="request-head">
            <span class="dots" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="verb">${esc(decision.endpoint)}</span>
            <span class="status">${esc(decision.status)}</span>
          </div>
          <div class="request-body">
${decisionLines}
          </div>
          <p class="request-note">${esc(decision.caption)}</p>
        </div>
      </div>

      <nav class="legend" aria-label="The pipeline, start to finish">
        <span>One scroll = one request:</span>
        ${legend}
      </nav>

      <div class="block">
        <div class="block-head">
          <h3 class="block-title">What arrives</h3>
          <p class="block-note">Six kinds of input, each one from a system that is running.</p>
        </div>
        <ul class="modalities">
${modalityItems}
        </ul>
      </div>
    </div>
  </section>

  <!-- 02 · PREPROCESSING -->
  <section class="stage stage--preprocess" id="preprocess" data-stage="preprocess" aria-labelledby="stage-preprocess">
    <div class="stage-inner wrap">
      <p class="stage-tag"><span class="idx">${stages[1].num}</span>${esc(
  stages[1].name
)}<span class="hint">${esc(stages[1].hint)}</span></p>
      <h2 class="headline" id="stage-preprocess">${esc(stages[1].headline)}</h2>
      <p class="lede">${esc(stages[1].lede)}</p>

      <div class="block">
        <div class="demo reveal" id="demo" data-sample="${attr(normalizer.sample)}">
          <div class="demo-steps" id="demo-steps" role="group" aria-label="Preprocessing steps">
${demoButtons}
          </div>
          <div class="demo-stage">
            <div class="demo-text" id="demo-text" dir="rtl" lang="ar">${esc(
              normalizer.sample
            )}</div>
          </div>
          <div class="demo-foot">
            <span class="count" id="demo-count">—</span>
            <span id="demo-note">${esc(normalizer.steps[0].note)}</span>
          </div>
        </div>
        <p class="demo-note">${esc(normalizer.caption)}</p>
      </div>

      <div class="block">
        <div class="block-head">
          <h3 class="block-title">Also in this stage</h3>
        </div>
        <ul class="after-list">
${afterItems}
        </ul>
      </div>
    </div>
  </section>

  <!-- 03 · MODEL -->
  <section class="stage stage--model" id="model" data-stage="model" aria-labelledby="stage-model">
    <div class="stage-inner wrap">
      <p class="stage-tag"><span class="idx">${stages[2].num}</span>${esc(
  stages[2].name
)}<span class="hint">${esc(stages[2].hint)}</span></p>
      <h2 class="headline" id="stage-model">${esc(stages[2].headline)}</h2>
      <p class="lede">${esc(stages[2].lede)}</p>

      <div class="block">
        <div class="block-head">
          <h3 class="block-title">Five recipes</h3>
          <p class="block-note">The classifier above returns one decision per complaint: a category, a priority, the responsible body, and a confidence.</p>
        </div>
        <ul class="recipes">
${recipeItems}
        </ul>
      </div>

      <div class="block">
        <div class="block-head">
          <h3 class="block-title">Toolbox</h3>
          <p class="block-note">What gets used, and what gets left out because a smaller model does the job.</p>
        </div>
        <div class="stack">
${stackGroups}
        </div>
      </div>
    </div>
  </section>

  <!-- 04 · EVALUATION -->
  <section class="stage stage--evaluation" id="evaluation" data-stage="evaluation" aria-labelledby="stage-evaluation">
    <div class="stage-inner wrap">
      <p class="stage-tag"><span class="idx">${stages[3].num}</span>${esc(
  stages[3].name
)}<span class="hint">${esc(stages[3].hint)}</span></p>
      <h2 class="headline" id="stage-evaluation">${esc(stages[3].headline)}</h2>
      <p class="lede">${esc(stages[3].lede)}</p>

      <div class="block">
        <ul class="metrics reveal">
${metricItems}
        </ul>
        <div class="audit reveal">
          <div>
            <h4>${esc(audit.title)}</h4>
            <p>${esc(audit.body)}</p>
          </div>
        </div>
      </div>

      <div class="block" id="measured">
        <div class="block-head">
          <h3 class="block-title">Measured, not demoed</h3>
          <p class="block-note">An OCR study that reports its interval, its limits, and the two of its own numbers it had to correct.</p>
        </div>
        <ul class="new-work new-work--single">
${measuredCards}
        </ul>
      </div>

      <div class="block">
        <div class="two-col">
          <div>
            <div class="block-head"><h3 class="block-title">Training &amp; programs</h3></div>
            <ul class="timeline">
${programItems}
            </ul>
          </div>
          <div>
            <div class="block-head"><h3 class="block-title">Education</h3></div>
            <ul class="certs">
${eduItems}
            </ul>
            <div class="block-head" style="margin-top:26px"><h3 class="block-title">Certifications</h3></div>
            <ul class="certs">
${certItems}
            </ul>
            <div class="block-head" style="margin-top:26px"><h3 class="block-title">Community</h3></div>
            <ul class="activities">
${activityItems}
            </ul>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- 05 · DEPLOY -->
  <section class="stage stage--deploy" id="deploy" data-stage="deploy" aria-labelledby="stage-deploy">
    <div class="stage-inner wrap">
      <p class="stage-tag"><span class="idx">${stages[4].num}</span>${esc(
  stages[4].name
)}<span class="hint">${esc(stages[4].hint)}</span></p>
      <h2 class="headline" id="stage-deploy">${esc(stages[4].headline)}</h2>
      <p class="lede">${esc(stages[4].lede)}</p>

      <div class="block" id="new-work">
        <div class="block-head">
          <h3 class="block-title">New work</h3>
          <p class="block-note">Both belong to the same body of work. The nine systems below are unchanged.</p>
        </div>
        <ul class="new-work">
${newWorkCards}
        </ul>
      </div>

      <div class="block" id="systems">
        <div class="filters" id="filters" role="group" aria-label="Filter systems by area">
${filterButtons}
          <span class="count" id="filter-count" aria-live="polite">${projects.length} of ${projects.length + newWork.length + measured.length} shown</span>
        </div>
        <ul class="systems">
${projectCards}
        </ul>
      </div>

      <div class="closing reveal">
        <h3>Send a request.</h3>
        <p>
          I read every message myself. If you have a system that needs to run on Arabic, a dataset that needs a
          model, or a model that needs to leave a laptop, tell me what it has to do and I will tell you what it
          takes.
        </p>
        <div class="cta">
          <a class="btn btn--primary" href="mailto:${attr(site.email)}">Email ${esc(site.email)}</a>
          <a class="btn" href="${attr(site.cv)}" download="${attr(site.cvName)}">Download CV</a>
        </div>
        <div class="contact-row">
          <span>${esc(site.location)}</span>
          <span><a href="tel:${attr(site.phoneHref)}">${esc(site.phone)}</a></span>
          <span><a href="${attr(site.github)}" target="_blank" rel="noopener">GitHub</a></span>
          <span><a href="${attr(site.linkedin)}" target="_blank" rel="noopener">LinkedIn</a></span>
          <button class="copy" type="button" data-copy="${attr(site.email)}">Copy email</button>
        </div>
      </div>
    </div>
  </section>
</main>

<footer class="site-foot">
  <div class="wrap foot-inner">
    <p>&copy; <span id="year">${year}</span> Abdulmunem Medhat</p>
    <p class="mono">One scroll, one request</p>
    <p><a href="#input">Back to the top</a> · <a href="${attr(site.cv)}" download>CV</a></p>
  </div>
</footer>

<dialog class="panel" id="panel" aria-labelledby="panel-title">
  <div class="panel-inner" id="panel-body"></div>
</dialog>

<noscript>
  <p class="noscript">
    Everything on this page is readable without JavaScript: the five stages, all twelve projects, the numbers and
    the links. Scripting adds the live background, the generated sound and the per-project pipeline view.
  </p>
</noscript>

<script type="module" src="js/app.js"></script>
</body>
</html>
`;

writeFileSync(out, html, "utf8");
console.log("wrote", out, html.length, "bytes");
