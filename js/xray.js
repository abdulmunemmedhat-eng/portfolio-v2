/* ==========================================================================
   xray.js — the ECG card drawn as vector art, not a bitmap.

   The chest is SVG: a translucent cyan body, ribs, spine and clavicles as thin
   lit lines, and a heart inside that glows red-orange. Nothing here is a raster
   image, so the drawing stays sharp at any zoom or pixel density.

   Only two things move, both cheap: the heart group scales with the same
   systolic curve the trace uses, and the ECG path is re-written each frame.
   ========================================================================== */

const NS = "http://www.w3.org/2000/svg";

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

/* one cardiac cycle as a sum of gaussians: P, Q, R, S, T */
function ecgValue(p) {
  const g = (c, w, a) => a * Math.exp(-((p - c) * (p - c)) / (2 * w * w));
  return g(0.16, 0.026, 0.13) + g(0.275, 0.011, -0.15) + g(0.3, 0.008, 1) +
    g(0.325, 0.012, -0.33) + g(0.56, 0.05, 0.24);
}

/* systole and a smaller second thump, both keyed to the same beat */
function heartScale(p) {
  return 1 +
    0.115 * Math.exp(-Math.pow((p - 0.3) / 0.055, 2)) +
    0.055 * Math.exp(-Math.pow((p - 0.45) / 0.075, 2));
}

const el = (name, attrs = {}) => {
  const node = document.createElementNS(NS, name);
  Object.keys(attrs).forEach((k) => node.setAttribute(k, attrs[k]));
  return node;
};

export function mountXray(svg) {
  if (!svg) return;
  const W = 502;
  const H = 314;
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("preserveAspectRatio", "xMidYMid slice");
  svg.innerHTML = "";

  const CX = 196;          // centre of the chest
  const CY = 116;
  const S = 132;           // half-height of the torso
  const X = (u) => CX + u * S;
  const Y = (v) => CY + v * S;
  const CYAN = "#67e8f9";

  /* ---------------- defs ---------------- */
  const defs = el("defs");

  const bodyGrad = el("linearGradient", { id: "xr-body", x1: "0", y1: "0", x2: "0", y2: "1" });
  bodyGrad.append(
    el("stop", { offset: "0", "stop-color": CYAN, "stop-opacity": "0.16" }),
    el("stop", { offset: "0.45", "stop-color": CYAN, "stop-opacity": "0.085" }),
    el("stop", { offset: "1", "stop-color": CYAN, "stop-opacity": "0.02" })
  );

  const glow = el("radialGradient", { id: "xr-glow" });
  glow.append(
    el("stop", { offset: "0", "stop-color": "#ff7a46", "stop-opacity": "0.55" }),
    el("stop", { offset: "0.45", "stop-color": "#e63c32", "stop-opacity": "0.24" }),
    el("stop", { offset: "1", "stop-color": "#c81e28", "stop-opacity": "0" })
  );

  const core = el("radialGradient", { id: "xr-core", cx: "0.42", cy: "0.36", r: "0.72" });
  core.append(
    el("stop", { offset: "0", "stop-color": "#ffe9cf" }),
    el("stop", { offset: "0.3", "stop-color": "#ff8f5e" }),
    el("stop", { offset: "0.68", "stop-color": "#e02a2a" }),
    el("stop", { offset: "1", "stop-color": "#8d0a1a" })
  );

  const soft = el("filter", { id: "xr-soft", x: "-60%", y: "-60%", width: "220%", height: "220%" });
  soft.append(el("feGaussianBlur", { stdDeviation: "1.6" }));

  const lineGlow = el("filter", { id: "xr-line", x: "-40%", y: "-40%", width: "180%", height: "180%" });
  lineGlow.append(el("feGaussianBlur", { stdDeviation: "1.1", result: "b" }));
  const merge = el("feMerge");
  merge.append(el("feMergeNode", { in: "b" }), el("feMergeNode", { in: "SourceGraphic" }));
  lineGlow.append(merge);

  const grain = el("filter", { id: "xr-grain" });
  grain.append(el("feTurbulence", { type: "fractalNoise", baseFrequency: "0.85", numOctaves: "2", stitchTiles: "stitch" }));

  const fade = el("linearGradient", { id: "xr-fade", gradientUnits: "userSpaceOnUse", x1: "0", y1: Y(0.10), x2: "0", y2: Y(0.90) });
  fade.append(
    el("stop", { offset: "0", "stop-color": "#080b12", "stop-opacity": "0" }),
    el("stop", { offset: "0.45", "stop-color": "#080b12", "stop-opacity": "0.35" }),
    el("stop", { offset: "1", "stop-color": "#080b12", "stop-opacity": "1" }),
    el("stop", { offset: "1", "stop-color": "#080b12", "stop-opacity": "1" })
  );

  defs.append(bodyGrad, glow, core, soft, lineGlow, grain, fade);
  svg.append(defs);

  /* ---------------- the body ---------------- */
  const body = el("path", {
    d: [
      `M ${X(-0.17)} ${Y(-1.28)}`,
      `C ${X(-0.18)} ${Y(-0.98)} ${X(-0.26)} ${Y(-0.78)} ${X(-0.44)} ${Y(-0.68)}`,
      `C ${X(-0.74)} ${Y(-0.54)} ${X(-0.84)} ${Y(-0.32)} ${X(-0.80)} ${Y(-0.02)}`,
      `C ${X(-0.76)} ${Y(0.36)} ${X(-0.72)} ${Y(0.86)} ${X(-0.70)} ${Y(1.16)}`,
      `L ${X(0.70)} ${Y(1.16)}`,
      `C ${X(0.72)} ${Y(0.86)} ${X(0.76)} ${Y(0.36)} ${X(0.80)} ${Y(-0.02)}`,
      `C ${X(0.84)} ${Y(-0.32)} ${X(0.74)} ${Y(-0.54)} ${X(0.44)} ${Y(-0.68)}`,
      `C ${X(0.26)} ${Y(-0.78)} ${X(0.18)} ${Y(-0.98)} ${X(0.17)} ${Y(-1.28)}`,
      "Z",
    ].join(" "),
    fill: "url(#xr-body)",
    stroke: "rgba(160,242,255,0.55)",
    "stroke-width": "1.1",
    filter: "url(#xr-line)",
  });

  /* the spine, behind the ribs */
  const spine = el("g", { fill: "rgba(140,235,252,0.22)" });
  for (let i = 0; i < 16; i += 1) {
    const v = -0.66 + i * 0.115;
    spine.append(el("rect", {
      x: X(-0.045), y: Y(v), width: 9 - i * 0.15, height: 7.2, rx: 2.2,
    }));
  }

  /* the ribs: each leaves the spine, swings out and comes forward */
  const ribs = el("g", {
    fill: "none",
    stroke: "rgba(103,232,249,0.55)",
    "stroke-width": "1.7",
    "stroke-linecap": "round",
    filter: "url(#xr-line)",
  });
  const RIBS = [
    [-0.46, 0.52, 0.13], [-0.33, 0.58, 0.13], [-0.20, 0.60, 0.12],
    [-0.07, 0.60, 0.12], [0.06, 0.58, 0.11], [0.19, 0.53, 0.10], [0.32, 0.46, 0.09],
  ];
  RIBS.forEach(([v0, wide, drop], i) => {
    const a = 0.58 - i * 0.045;
    [-1, 1].forEach((side) => {
      ribs.append(el("path", {
        d: `M ${X(side * 0.035)} ${Y(v0)} ` +
          `C ${X(side * wide * 0.75)} ${Y(v0 - 0.06)} ${X(side * wide)} ${Y(v0 + 0.10)} ${X(side * wide * 0.82)} ${Y(v0 + drop * 1.5)} ` +
          `C ${X(side * wide * 0.66)} ${Y(v0 + drop * 3.2)} ${X(side * wide * 0.34)} ${Y(v0 + drop * 3.9)} ${X(side * 0.16)} ${Y(v0 + drop * 4.1)}`,
        stroke: `rgba(103,232,249,${a.toFixed(3)})`,
      }));
    });
  });

  /* sternum and clavicles */
  const bones = el("g", {
    fill: "none",
    stroke: "rgba(170,244,255,0.55)",
    "stroke-linecap": "round",
    filter: "url(#xr-line)",
  });
  bones.append(el("path", { d: `M ${X(0)} ${Y(-0.54)} L ${X(0)} ${Y(0.44)}`, "stroke-width": "4.4" }));
  [-1, 1].forEach((side) => {
    bones.append(el("path", {
      d: `M ${X(side * 0.03)} ${Y(-0.52)} C ${X(side * 0.24)} ${Y(-0.58)} ${X(side * 0.44)} ${Y(-0.57)} ${X(side * 0.58)} ${Y(-0.47)}`,
      "stroke-width": "2.4",
    }));
  });

  /* the chest dissolves into the card toward the bottom */
  const fadeRect = el("rect", {
    x: 0, y: Y(0.10), width: W, height: H - Y(0.10), fill: "url(#xr-fade)",
  });

  /* ---------------- the heart ---------------- */
  const heart = el("g");
  const hr = 0.26 * S;

  heart.append(el("circle", {
    cx: X(-0.08), cy: Y(-0.02), r: hr * 2.7, fill: "url(#xr-glow)",
  }));

  const mass = el("g", { transform: `translate(${X(-0.08)} ${Y(-0.02)}) rotate(-14)` });
  mass.append(el("path", {
    d: `M 0 ${hr * 1.02} ` +
      `C ${-hr * 1.05} ${hr * 0.10} ${-hr * 0.92} ${-hr * 0.92} ${-hr * 0.26} ${-hr * 0.62} ` +
      `C ${-hr * 0.10} ${-hr * 0.54} ${-hr * 0.02} ${-hr * 0.46} 0 ${-hr * 0.38} ` +
      `C ${hr * 0.02} ${-hr * 0.46} ${hr * 0.10} ${-hr * 0.54} ${hr * 0.26} ${-hr * 0.62} ` +
      `C ${hr * 0.92} ${-hr * 0.92} ${hr * 1.05} ${hr * 0.10} 0 ${hr * 1.02} Z`,
    fill: "url(#xr-core)",
    filter: "url(#xr-soft)",
  }));

  mass.append(el("path", {
    d: `M ${-hr * 0.02} ${-hr * 0.30} C ${-hr * 0.12} ${-hr * 0.58} ${hr * 0.10} ${-hr * 0.74} ${hr * 0.17} ${-hr * 0.54}`,
    fill: "none", stroke: "rgba(255,160,120,0.6)", "stroke-width": "3.4", "stroke-linecap": "round",
  }));
  mass.append(el("path", {
    d: `M ${-hr * 0.10} ${-hr * 0.30} C ${-hr * 0.34} ${-hr * 0.05} ${-hr * 0.20} ${hr * 0.35} ${-hr * 0.02} ${hr * 0.62}`,
    fill: "none", stroke: "rgba(255,220,180,0.8)", "stroke-width": "1.4", "stroke-linecap": "round",
  }));
  heart.append(mass);

  /* ---------------- the trace ---------------- */
  const trace = el("path", {
    fill: "none", stroke: "#67e8f9", "stroke-width": "2", "stroke-linejoin": "round",
    filter: "url(#xr-line)",
  });

  /* ---------------- labels ---------------- */
  const mkLabel = (text, x, y, anchor, fill) => {
    const t = el("text", {
      x, y, fill, "font-family": "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      "font-size": "10.5", "font-weight": "500", "letter-spacing": "0.02em",
      "text-anchor": anchor || "start",
    });
    t.textContent = text;
    return t;
  };

  const grainRect = el("rect", { x: 0, y: 0, width: W, height: H, filter: "url(#xr-grain)", opacity: "0.035" });

  svg.append(body, spine, ribs, bones, fadeRect, heart, trace, grainRect);
  svg.append(mkLabel("LEAD II · 72 BPM", 14, 21, "start", "rgba(238,243,249,0.82)"));
  svg.append(mkLabel("PTB-XL → CHAPMAN", W - 14, 21, "end", "rgba(103,232,249,0.85)"));
  svg.append(mkLabel("ECE 0.014 → 0.114", 14, H - 12, "start", "rgba(251,191,36,0.9)"));
  svg.append(mkLabel("66,951 RECORDS", W - 14, H - 12, "end", "rgba(148,163,184,0.78)"));

  /* ---------------- animation ---------------- */
  const BASE = 252;
  const AMP = 52;
  const PX_PER_BEAT = 232;
  const PERIOD = 60 / 72;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let raf = 0;
  let t0 = performance.now() - 700;
  let visible = true;

  const paint = (now) => {
    const t = (now - t0) / 1000;
    const p = (t / PERIOD) % 1;

    let d = "";
    for (let x = 0; x <= W; x += 4) {
      const q = ((((x / PX_PER_BEAT) + t / PERIOD) % 1) + 1) % 1;
      const y = BASE - ecgValue(q) * AMP;
      d += (x === 0 ? "M " : "L ") + x + " " + y.toFixed(2) + " ";
    }
    trace.setAttribute("d", d);

    const k = heartScale(p);
    mass.setAttribute("transform", `translate(${X(-0.08)} ${Y(-0.02)}) rotate(-14) scale(${k.toFixed(4)})`);
    heart.setAttribute("opacity", (0.92 + (k - 1) * 1.6).toFixed(3));
  };

  if (reduce) {
    paint(performance.now() + 300);
    return;
  }

  const loop = (now) => {
    raf = requestAnimationFrame(loop);
    if (!visible || document.hidden) return;
    paint(now);
  };

  if ("IntersectionObserver" in window) {
    new IntersectionObserver((entries) => {
      entries.forEach((e) => { visible = e.isIntersecting; });
    }, { rootMargin: "160px 0px" }).observe(svg);
  }

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) t0 = performance.now() - 700;
  });

  raf = requestAnimationFrame(loop);
  paint(performance.now());
}
