/* ==========================================================================
   app.js — the page's behaviour. Everything here is enhancement: the content
   is already in the HTML, so a browser without JS still reads the whole site.
   ========================================================================== */

import { projects, traceLabels } from "./data.js";
import { createFlow } from "./flow.js";
import { createScore } from "./score.js";
import { mountXray } from "./xray.js";
import { mountVisuals } from "./visuals.js";

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

document.documentElement.classList.add("js");

/* ---------------- stage tracking ---------------- */

const sections = $$(".stage");
const railLinks = $$(".rail a");
const legendLinks = $$(".legend a");
const body = document.body;

const canvas = $("#flow");
const flow = canvas ? createFlow(canvas, { reduced: reduceMotion }) : null;
const score = createScore();

let currentStage = "input";

function accentOf(section) {
  return getComputedStyle(section).getPropertyValue("--accent").trim() || "#67e8f9";
}

function setStage(id) {
  if (!id || id === currentStage) return;
  currentStage = id;
  const section = sections.find((s) => s.dataset.stage === id);
  body.dataset.stage = id;
  if (section && flow) flow.setStage(id, accentOf(section));
  score.setStage(id);
  railLinks.forEach((a) => {
    if (a.dataset.stage === id) {
      a.setAttribute("aria-current", "true");
      const rail = a.parentElement && a.parentElement.parentElement;
      if (rail && rail.scrollWidth > rail.clientWidth + 4) {
        rail.scrollLeft = Math.max(0, a.offsetLeft - (rail.clientWidth - a.offsetWidth) / 2);
      }
    } else {
      a.removeAttribute("aria-current");
    }
  });
  legendLinks.forEach((a) => {
    if (a.dataset.stage === id) a.setAttribute("aria-current", "true");
    else a.removeAttribute("aria-current");
  });
}

if (sections.length) {
  body.dataset.stage = "input";
  if (flow) flow.setStage("input", accentOf(sections[0]));

  const seen = new Set();
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) seen.add(entry.target.dataset.stage);
        else seen.delete(entry.target.dataset.stage);
      });
      // the stage closest to the reading line wins
      const order = sections.map((s) => s.dataset.stage);
      const live = order.filter((id) => seen.has(id));
      if (live.length) setStage(live[0]);
    },
    { rootMargin: "-42% 0px -42% 0px", threshold: 0 }
  );
  sections.forEach((s) => io.observe(s));
  if (flow) flow.start();
}

/* ---------------- reveal on scroll ---------------- */

if (!reduceMotion) {
  const revealItems = $$(".reveal");
  const ro = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        obs.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
  );
  revealItems.forEach((el) => ro.observe(el));
} else {
  $$(".reveal").forEach((el) => el.classList.add("in"));
}

/* ---------------- sound ---------------- */

const soundBtn = $("#sound");
const soundLabel = soundBtn ? $(".sound-label", soundBtn) : null;
const SOUND_KEY = "v3:sound";

function paintSound(on) {
  if (!soundBtn) return;
  soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
  if (soundLabel) soundLabel.textContent = on ? "Sound on" : "Sound off";
}

/* how far down the page the reader is, 0 at the top and 1 at the end:
   the score uses it to bring its layers in one by one */
function scrollDepth() {
  const doc = document.documentElement;
  const span = Math.max(1, doc.scrollHeight - window.innerHeight);
  return Math.max(0, Math.min(1, window.scrollY / span));
}

let depthQueued = false;
function pumpDepth() {
  if (depthQueued) return;
  depthQueued = true;
  requestAnimationFrame(() => {
    depthQueued = false;
    score.setDepth(scrollDepth());
  });
}
window.addEventListener("scroll", pumpDepth, { passive: true });
window.addEventListener("resize", pumpDepth);

async function turnSoundOn() {
  try {
    score.setDepth(scrollDepth());
    await score.start();
    paintSound(true);
    localStorage.setItem(SOUND_KEY, "on");
  } catch (err) {
    paintSound(false);
  }
}

function turnSoundOff() {
  score.stop();
  paintSound(false);
  localStorage.setItem(SOUND_KEY, "off");
}

if (soundBtn) {
  let saved = null;
  try {
    saved = localStorage.getItem(SOUND_KEY);
  } catch (err) {
    saved = null;
  }

  if (saved === "on" && !reduceMotion) {
    // they asked for sound on a previous visit: start at the first gesture
    paintSound(true);
    const kick = () => {
      document.removeEventListener("pointerdown", kick, true);
      document.removeEventListener("keydown", kick, true);
      if (localStorage.getItem(SOUND_KEY) === "on") turnSoundOn();
    };
    document.addEventListener("pointerdown", kick, true);
    document.addEventListener("keydown", kick, true);
  } else {
    paintSound(false);
  }

  soundBtn.addEventListener("click", () => {
    if (score.playing) turnSoundOff();
    else turnSoundOn();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) score.suspend();
    else score.resume();
  });
}

/* ---------------- preprocessing demo ---------------- */

const AR_MARKS = /[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

const demo = {
  raw: (s) => s,
  marks: (s) => s.replace(AR_MARKS, ""),
  fold: (s) =>
    s
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/ؤ/g, "و")
      .replace(/ئ/g, "ي"),
  tokens: (s) => s.replace(/[^\p{L}\p{N}\s]/gu, " ").replace(/\s+/g, " ").trim(),
};

function tokensOf(s) {
  return s.split(/\s+/).filter(Boolean);
}

function buildDemo() {
  const host = $("#demo");
  if (!host) return;
  const textEl = $("#demo-text");
  const noteEl = $("#demo-note");
  const countEl = $("#demo-count");
  const buttons = $$("button", $("#demo-steps"));
  const sample = host.dataset.sample || "";
  let step = 0;

  const marks = demo.marks(sample);
  const folded = demo.fold(marks);
  const tokens = tokensOf(demo.tokens(folded));

  function render(i) {
    step = i;
    buttons.forEach((b, n) => b.setAttribute("aria-selected", n === i ? "true" : "false"));
    const id = buttons[i] ? buttons[i].dataset.step : "raw";
    textEl.innerHTML = "";
    textEl.removeAttribute("dir");

    if (id === "vector") {
      const wrap = document.createElement("div");
      wrap.className = "demo-vec";
      wrap.setAttribute("aria-hidden", "true");
      // deterministic bars from the token count: an illustration, not a model
      for (let k = 0; k < 24; k += 1) {
        const bar = document.createElement("i");
        const v = Math.abs(Math.sin((k + 1) * (tokens.length + 2) * 0.7)) * 0.8 + 0.14;
        bar.style.height = (v * 100).toFixed(1) + "%";
        bar.style.animationDelay = (k * 14) + "ms";
        wrap.appendChild(bar);
      }
      textEl.appendChild(wrap);
      countEl.textContent = tokens.length + " tokens → 1 vector";
    } else if (id === "tokens") {
      tokens.forEach((t) => {
        const span = document.createElement("span");
        span.className = "tok";
        span.lang = "ar";
        span.dir = "rtl";
        span.textContent = t;
        textEl.appendChild(span);
      });
      countEl.textContent = tokens.length + " tokens";
    } else {
      const value = id === "raw" ? sample : id === "marks" ? marks : folded;
      textEl.setAttribute("dir", "rtl");
      textEl.setAttribute("lang", "ar");
      textEl.textContent = value;
      countEl.textContent = value.length + " chars";
    }

    if (noteEl) {
      const n = buttons[i] && buttons[i].dataset.note;
      noteEl.textContent = n || "";
    }
  }

  buttons.forEach((b, i) => {
    b.addEventListener("click", () => render(i));
  });

  const group = $("#demo-steps");
  group.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const next = e.key === "ArrowRight" ? Math.min(buttons.length - 1, step + 1) : Math.max(0, step - 1);
    buttons[next].focus();
    render(next);
  });

  render(0);
}

buildDemo();

/* ---------------- the new project cards' animated graphics ---------------- */

mountVisuals();
mountXray(document.querySelector('svg[data-visual="ecg"]'));

/* ---------------- systems filter ---------------- */

const filterBar = $("#filters");
if (filterBar) {
  const cards = $$("#systems .card");
  const countEl = $("#filter-count");
  const buttons = $$("button", filterBar);

  const apply = (cat) => {
    let shown = 0;
    cards.forEach((card) => {
      const match = cat === "All" || card.dataset.category === cat;
      card.hidden = !match;
      if (match) shown += 1;
    });
    buttons.forEach((b) => b.setAttribute("aria-pressed", b.dataset.cat === cat ? "true" : "false"));
    if (countEl) countEl.textContent = shown + (shown === 1 ? " system" : " systems");
  };

  buttons.forEach((b) => b.addEventListener("click", () => apply(b.dataset.cat)));
  apply("All");
}

/* ---------------- project panel + hash routes ---------------- */

const panel = $("#panel");
let panelIndex = -1;

function openPanel(slug) {
  if (!panel) return;
  const index = projects.findIndex((p) => p.slug === slug);
  if (index < 0) {
    closePanel(true);
    return;
  }
  panelIndex = index;
  const p = projects[index];
  const prev = projects[(index - 1 + projects.length) % projects.length];
  const next = projects[(index + 1) % projects.length];

  const trace = Object.keys(traceLabels)
    .filter((k) => p.trace && p.trace[k])
    .map(
      (k) =>
        '<li><span class="t-label">' +
        traceLabels[k] +
        "</span><span>" +
        escapeHtml(p.trace[k]) +
        "</span></li>"
    )
    .join("");

  const points = p.bullets.map((b) => "<li>" + escapeHtml(b) + "</li>").join("");
  const tags = p.tags.map((t) => "<li>" + escapeHtml(t) + "</li>").join("");
  const links = p.links
    .map(
      (l) =>
        '<a class="btn" href="' +
        escapeAttr(l.url) +
        '" target="_blank" rel="noopener">' +
        escapeHtml(l.label) +
        "</a>"
    )
    .join("");

  $("#panel-body").innerHTML =
    '<div class="panel-head"><div>' +
    '<span class="cat">' +
    escapeHtml(p.category) +
    "</span>" +
    '<h2 id="panel-title">' +
    escapeHtml(p.title) +
    "</h2>" +
    '<p class="panel-sub">' +
    escapeHtml(p.subtitle) +
    "</p>" +
    '<p class="panel-meta">' +
    escapeHtml(p.meta) +
    "</p></div>" +
    '<button class="panel-close" type="button" aria-label="Close project" data-close>&times;</button></div>' +
    '<ol class="trace" aria-label="How this project moves through the pipeline">' +
    trace +
    "</ol>" +
    '<ul class="points">' +
    points +
    "</ul>" +
    '<ul class="chips" style="margin-top:18px">' +
    tags +
    "</ul>" +
    '<div class="panel-foot">' +
    links +
    '<span class="spacer"></span>' +
    '<button class="nav-btn" type="button" data-go="' +
    escapeAttr(prev.slug) +
    '">&larr; ' +
    escapeHtml(prev.title.split(":")[0]) +
    "</button>" +
    '<button class="nav-btn" type="button" data-go="' +
    escapeAttr(next.slug) +
    '">' +
    escapeHtml(next.title.split(":")[0]) +
    " &rarr;</button>" +
    "</div>";

  if (!panel.open) panel.showModal();
  panel.scrollTop = 0;
}

function closePanel(silent) {
  panelIndex = -1;
  if (panel && panel.open) panel.close();
  if (!silent && location.hash.indexOf("#work/") === 0) {
    history.replaceState(null, "", location.pathname + location.search + "#systems");
  }
}

function escapeHtml(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function escapeAttr(s) {
  return escapeHtml(s);
}

if (panel) {
  panel.addEventListener("click", (e) => {
    const target = e.target;
    if (target.closest("[data-close]")) closePanel();
    const go = target.closest("[data-go]");
    if (go) {
      const slug = go.getAttribute("data-go");
      history.replaceState(null, "", "#work/" + slug);
      openPanel(slug);
    }
    // clicking the backdrop closes
    if (target === panel) closePanel();
  });

  panel.addEventListener("close", () => {
    panelIndex = -1;
    if (location.hash.indexOf("#work/") === 0) {
      history.replaceState(null, "", location.pathname + location.search + "#systems");
    }
  });

  document.addEventListener("click", (e) => {
    const opener = e.target.closest("[data-project]");
    if (!opener) return;
    e.preventDefault();
    const slug = opener.getAttribute("data-project");
    history.pushState(null, "", "#work/" + slug);
    openPanel(slug);
  });

  window.addEventListener("hashchange", () => {
    const h = location.hash;
    if (h.indexOf("#work/") === 0) openPanel(h.slice(6));
    else if (panel.open) panel.close();
  });

  if (location.hash.indexOf("#work/") === 0) {
    const slug = location.hash.slice(6);
    window.setTimeout(() => openPanel(slug), 60);
  }
}

/* ---------------- copy email ---------------- */

$$("[data-copy]").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const value = btn.getAttribute("data-copy");
    const original = btn.textContent;
    try {
      await navigator.clipboard.writeText(value);
      btn.textContent = "Copied";
    } catch (err) {
      btn.textContent = value;
    }
    window.setTimeout(() => {
      btn.textContent = original;
    }, 1600);
  });
});

/* ---------------- footer year ---------------- */

const year = $("#year");
if (year) year.textContent = String(new Date().getFullYear());
