/* ==========================================================================
   visuals.js — the animated graphics on the two new project cards.

   Each scene is a plain draw function: (ctx, width, height, seconds, scene).
   One loop drives every scene, and only the ones on screen are painted. A
   canvas keeps its pixels when it leaves the viewport, so nothing flickers.
   With prefers-reduced-motion each scene paints a single frame and stops.
   ========================================================================== */

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace';
const ARABIC = '"Noto Naskh Arabic", "Noto Sans Arabic", "Segoe UI", "Geeza Pro", system-ui, sans-serif';

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ease = (k) => k * k * (3 - 2 * k);

const rgbaCache = new Map();
function rgba(hex, a) {
  const key = hex + a;
  let out = rgbaCache.get(key);
  if (out) return out;
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.replace(/./g, (c) => c + c) : h;
  const n = parseInt(full, 16);
  out = `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  rgbaCache.set(key, out);
  return out;
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function label(ctx, text, x, y, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 500} ${o.size || 10}px ${o.font || MONO}`;
  ctx.fillStyle = o.color || "rgba(198,209,222,0.72)";
  ctx.textAlign = o.align || "left";
  ctx.textBaseline = o.baseline || "alphabetic";
  if (o.alpha != null) ctx.globalAlpha = o.alpha;
  if (o.dir) ctx.direction = o.dir;
  ctx.fillText(text, x, y);
  ctx.restore();
}

/* ==========================================================================
   The chest as an X-ray: a translucent cyan torso, ribs, spine and clavicles
   drawn as light lines, and a heart inside that glows red-orange and beats on
   the same phase as the trace below it. Everything here is drawn, not loaded.
   ========================================================================== */
function xrayTorso(ctx, W, H, cx, cy, s, p, t) {
  const X = (u) => cx + u * s;
  const Y = (v) => cy + v * s;
  const P = (n) => n * s;
  const CY = "#67e8f9";
  const beat = heartScale(p);

  ctx.save();

  /* ---- the body: a soft cyan volume, brightest at the edges ---- */
  const body = new Path2D();
  body.moveTo(X(-0.17), Y(-1.20));          // neck, left
  body.bezierCurveTo(X(-0.18), Y(-0.92), X(-0.26), Y(-0.74), X(-0.44), Y(-0.64));
  body.bezierCurveTo(X(-0.74), Y(-0.50), X(-0.84), Y(-0.30), X(-0.80), Y(-0.02));
  body.bezierCurveTo(X(-0.76), Y(0.34), X(-0.70), Y(0.92), X(-0.68), Y(1.80));
  body.lineTo(X(0.68), Y(1.80));
  body.bezierCurveTo(X(0.70), Y(0.92), X(0.76), Y(0.34), X(0.80), Y(-0.02));
  body.bezierCurveTo(X(0.84), Y(-0.30), X(0.74), Y(-0.50), X(0.44), Y(-0.64));
  body.bezierCurveTo(X(0.26), Y(-0.74), X(0.18), Y(-0.92), X(0.17), Y(-1.20));
  body.closePath();

  const fill = ctx.createLinearGradient(0, Y(-1.2), 0, Y(1.1));
  fill.addColorStop(0, "rgba(103,232,249,0.13)");
  fill.addColorStop(0.45, "rgba(103,232,249,0.07)");
  fill.addColorStop(1, "rgba(103,232,249,0.03)");
  ctx.fillStyle = fill;
  ctx.fill(body);

  ctx.save();
  ctx.shadowColor = "rgba(103,232,249,0.55)";
  ctx.shadowBlur = 10;
  ctx.strokeStyle = "rgba(150,240,255,0.55)";
  ctx.lineWidth = 1.1;
  ctx.stroke(body);
  ctx.restore();

  /* the chest dissolves into the card toward the bottom */
  const fade = ctx.createLinearGradient(0, Y(0.30), 0, Y(1.05));
  fade.addColorStop(0, "rgba(8,11,18,0)");
  fade.addColorStop(1, "rgba(8,11,18,0.92)");
  ctx.fillStyle = fade;
  ctx.fillRect(0, Y(0.30), W, Math.max(0, H - Y(0.30)));

  /* ---- the spine, behind everything else ---- */
  ctx.save();
  ctx.fillStyle = "rgba(140,235,252,0.20)";
  for (let i = 0; i < 15; i += 1) {
    const v = -0.62 + i * 0.115;
    const w = P(0.085 - i * 0.001);
    rr(ctx, X(-0.045), Y(v), w, P(0.055), P(0.012));
    ctx.fill();
  }
  ctx.restore();

  /* ---- the ribs: each one leaves the spine, swings out and comes forward ---- */
  ctx.save();
  ctx.lineCap = "round";
  const RIBS = [
    [-0.44, 0.52, 0.13],
    [-0.31, 0.58, 0.13],
    [-0.18, 0.60, 0.12],
    [-0.05, 0.60, 0.12],
    [0.08, 0.58, 0.11],
    [0.21, 0.53, 0.10],
    [0.34, 0.46, 0.09],
  ];
  RIBS.forEach(([v0, wide, drop], i) => {
    const alpha = 0.46 - i * 0.030;
    ctx.strokeStyle = rgba(CY, alpha);
    ctx.lineWidth = P(0.013);
    ctx.shadowColor = "rgba(103,232,249,0.45)";
    ctx.shadowBlur = 5;
    [-1, 1].forEach((side) => {
      ctx.beginPath();
      ctx.moveTo(X(side * 0.035), Y(v0));
      ctx.bezierCurveTo(
        X(side * wide * 0.75), Y(v0 - 0.06),
        X(side * wide), Y(v0 + 0.10),
        X(side * wide * 0.82), Y(v0 + drop * 1.5)
      );
      ctx.bezierCurveTo(
        X(side * wide * 0.66), Y(v0 + drop * 3.2),
        X(side * wide * 0.34), Y(v0 + drop * 3.9),
        X(side * 0.16), Y(v0 + drop * 4.1)
      );
      ctx.stroke();
    });
  });
  ctx.restore();

  /* ---- sternum and clavicles ---- */
  ctx.save();
  ctx.shadowColor = "rgba(103,232,249,0.5)";
  ctx.shadowBlur = 6;
  ctx.strokeStyle = "rgba(160,242,255,0.50)";
  ctx.lineWidth = P(0.035);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(X(0), Y(-0.52));
  ctx.lineTo(X(0), Y(0.42));
  ctx.stroke();
  ctx.lineWidth = P(0.018);
  [-1, 1].forEach((side) => {
    ctx.beginPath();
    ctx.moveTo(X(side * 0.03), Y(-0.50));
    ctx.bezierCurveTo(X(side * 0.24), Y(-0.56), X(side * 0.44), Y(-0.55), X(side * 0.56), Y(-0.46));
    ctx.stroke();
  });
  ctx.restore();

  /* ---- the heart: a glowing mass in the middle of the chest ---- */
  const hx = X(-0.08);
  const hy = Y(-0.02);
  const hr = P(0.255) * beat;

  const bloom = ctx.createRadialGradient(hx, hy, 0, hx, hy, hr * 2.6);
  bloom.addColorStop(0, "rgba(255,120,70,0.42)");
  bloom.addColorStop(0.45, "rgba(230,60,50,0.20)");
  bloom.addColorStop(1, "rgba(200,30,40,0)");
  ctx.fillStyle = bloom;
  ctx.fillRect(hx - hr * 2.6, hy - hr * 2.6, hr * 5.2, hr * 5.2);

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(-0.18);
  ctx.shadowColor = "rgba(255,90,60,0.85)";
  ctx.shadowBlur = 26;
  const core = ctx.createRadialGradient(-hr * 0.2, -hr * 0.25, hr * 0.05, 0, 0, hr);
  core.addColorStop(0, "#ffe6c8");
  core.addColorStop(0.32, "#ff8a5c");
  core.addColorStop(0.72, "#e02a2a");
  core.addColorStop(1, "rgba(150,10,25,0.15)");
  ctx.fillStyle = core;
  // a heart-shaped mass, wider at the top, tapering to the apex
  ctx.beginPath();
  ctx.moveTo(0, hr * 1.02);
  ctx.bezierCurveTo(-hr * 1.05, hr * 0.10, -hr * 0.92, -hr * 0.92, -hr * 0.26, -hr * 0.62);
  ctx.bezierCurveTo(-hr * 0.10, -hr * 0.54, -hr * 0.02, -hr * 0.46, 0, -hr * 0.38);
  ctx.bezierCurveTo(hr * 0.02, -hr * 0.46, hr * 0.10, -hr * 0.54, hr * 0.26, -hr * 0.62);
  ctx.bezierCurveTo(hr * 0.92, -hr * 0.92, hr * 1.05, hr * 0.10, 0, hr * 1.02);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  /* a darker seam between the ventricles and a short aorta above */
  ctx.save();
  ctx.strokeStyle = "rgba(120,10,20,0.55)";
  ctx.lineWidth = P(0.012);
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(hx + hr * 0.02, hy - hr * 0.42);
  ctx.bezierCurveTo(hx + hr * 0.06, hy - hr * 0.05, hx + hr * 0.04, hy + hr * 0.40, hx + hr * 0.02, hy + hr * 0.80);
  ctx.stroke();
  ctx.strokeStyle = "rgba(255,150,110,0.55)";
  ctx.lineWidth = P(0.030);
  ctx.beginPath();
  ctx.moveTo(hx - hr * 0.02, hy - hr * 0.30);
  ctx.bezierCurveTo(hx - hr * 0.10, hy - hr * 0.55, hx + hr * 0.10, hy - hr * 0.70, hx + hr * 0.16, hy - hr * 0.52);
  ctx.stroke();
  ctx.restore();

  /* a bright filament inside, so it reads as tissue and not a sticker */
  ctx.save();
  ctx.globalAlpha = 0.5 + 0.25 * (beat - 1) * 9;
  ctx.strokeStyle = "rgba(255,220,180,0.85)";
  ctx.lineWidth = P(0.012);
  ctx.beginPath();
  ctx.moveTo(hx - hr * 0.10, hy - hr * 0.30);
  ctx.bezierCurveTo(hx - hr * 0.34, hy - hr * 0.05, hx - hr * 0.20, hy + hr * 0.35, hx - hr * 0.02, hy + hr * 0.62);
  ctx.stroke();
  ctx.restore();

  ctx.restore();
}

/* ==========================================================================
   ECG — a heart that beats, an ECG trace that scrolls, one beat per R peak.
   ========================================================================== */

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

function heartPath(ctx, cx, cy, s) {
  ctx.beginPath();
  ctx.moveTo(cx, cy + s * 0.62);
  ctx.bezierCurveTo(cx - s * 1.16, cy - s * 0.22, cx - s * 0.62, cy - s * 1.02, cx, cy - s * 0.34);
  ctx.bezierCurveTo(cx + s * 0.62, cy - s * 1.02, cx + s * 1.16, cy - s * 0.22, cx, cy + s * 0.62);
  ctx.closePath();
}

/* an anatomical heart: atria, ventricles, aortic arch, coronaries.
   Drawn in code from a lit unit-space model, so it rotates and beats as one. */
function heartAnatomy(ctx, cx, cy, s, rot) {
  ctx.save();
  ctx.translate(cx, cy);
  if (rot) ctx.rotate(rot);
  const X = (u) => u * s;
  const Y = (v) => (v - 0.06) * s;
  const P = (n) => n * s;
  const TAU = Math.PI * 2;

  // ---------- ambient glow ----------
  const glow = ctx.createRadialGradient(X(0.02), Y(0.05), 0, X(0.02), Y(0.05), P(1.1));
  glow.addColorStop(0, 'rgba(196,42,58,.22)');
  glow.addColorStop(0.5, 'rgba(130,18,36,.08)');
  glow.addColorStop(1, 'rgba(120,10,30,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(X(-1.5), Y(-1.5), P(3), P(3));

  // ---------- helpers ----------
  const path = (fn) => () => { ctx.beginPath(); fn(); };

  // a vessel drawn as a lit cylinder: dark body, soft core light, dark rim
  const vessel = (draw, w, tone) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = tone.body;
    ctx.lineWidth = P(w);
    draw(); ctx.stroke();
    // core light, nudged toward the light source
    ctx.save();
    ctx.translate(-w * s * 0.10, -w * s * 0.10);
    ctx.strokeStyle = tone.lit;
    ctx.lineWidth = P(w * 0.42);
    draw(); ctx.stroke();
    ctx.restore();
    // narrow specular
    ctx.save();
    ctx.translate(-w * s * 0.20, -w * s * 0.22);
    ctx.strokeStyle = tone.spec;
    ctx.lineWidth = P(w * 0.13);
    draw(); ctx.stroke();
    ctx.restore();
    ctx.restore();
  };

  const AORTA = { body: '#8c1726', lit: '#a92c37', spec: 'rgba(240,152,142,.34)' };
  const VEIN  = { body: '#60101e', lit: '#7c1f2b', spec: 'rgba(214,126,126,.18)' };
  const PULM  = { body: '#931a2c', lit: '#b0323e', spec: 'rgba(240,152,142,.30)' };

  const bez = (p0, c1, c2, p1) => () => {
    ctx.moveTo(X(p0[0]), Y(p0[1]));
    ctx.bezierCurveTo(X(c1[0]), Y(c1[1]), X(c2[0]), Y(c2[1]), X(p1[0]), Y(p1[1]));
  };

  // =====================================================================
  // vessels that pass behind the organ
  // =====================================================================
  vessel(bez([-0.44, -0.30], [-0.50, -0.50], [-0.52, -0.62], [-0.50, -0.74]), 0.15, VEIN); // vena cava
  vessel(bez([-0.20, -0.52], [-0.38, -0.58], [-0.56, -0.54], [-0.70, -0.44]), 0.11, VEIN); // right pulmonary a.
  vessel(bez([0.34, -0.44], [0.52, -0.56], [0.64, -0.60], [0.74, -0.56]), 0.09, VEIN);     // left pulmonary v.

  // =====================================================================
  // the muscle
  // =====================================================================
  const muscle = new Path2D();
  muscle.moveTo(X(-0.46), Y(-0.40));                     // right atrium shoulder
  muscle.bezierCurveTo(X(-0.72), Y(-0.34), X(-0.84), Y(-0.04), X(-0.74), Y(0.30)); // right border
  muscle.bezierCurveTo(X(-0.62), Y(0.66), X(-0.30), Y(0.94), X(0.02), Y(1.04));    // to the apex
  muscle.bezierCurveTo(X(0.20), Y(1.09), X(0.34), Y(1.02), X(0.44), Y(0.86));      // apex round
  muscle.bezierCurveTo(X(0.60), Y(0.58), X(0.70), Y(0.20), X(0.66), Y(-0.10));     // left border
  muscle.bezierCurveTo(X(0.62), Y(-0.32), X(0.50), Y(-0.44), X(0.34), Y(-0.46));   // left atrium
  muscle.bezierCurveTo(X(0.16), Y(-0.50), X(-0.02), Y(-0.46), X(-0.18), Y(-0.42)); // the base dip
  muscle.bezierCurveTo(X(-0.30), Y(-0.40), X(-0.40), Y(-0.41), X(-0.46), Y(-0.40));
  muscle.closePath();

  const body = ctx.createLinearGradient(X(-0.4), Y(-0.5), X(0.35), Y(1.0));
  body.addColorStop(0.00, '#c0444c');
  body.addColorStop(0.22, '#a52a37');
  body.addColorStop(0.55, '#861a28');
  body.addColorStop(0.82, '#6a1120');
  body.addColorStop(1.00, '#4a0a15');
  ctx.fillStyle = body;
  ctx.fill(muscle);

  ctx.save();
  ctx.clip(muscle);

  // light from the upper left
  const key = ctx.createRadialGradient(X(-0.40), Y(-0.20), P(0.02), X(-0.30), Y(0.18), P(1.0));
  key.addColorStop(0, 'rgba(255,186,172,.38)');
  key.addColorStop(0.40, 'rgba(214,104,104,.10)');
  key.addColorStop(1, 'rgba(50,0,10,0)');
  ctx.fillStyle = key;
  ctx.fillRect(X(-1.4), Y(-1.4), P(2.8), P(2.8));

  // shadow cast by the great vessels across the base
  const cast = ctx.createLinearGradient(0, Y(-0.48), 0, Y(0.12));
  cast.addColorStop(0, 'rgba(40,0,10,.58)');
  cast.addColorStop(0.6, 'rgba(40,0,10,.18)');
  cast.addColorStop(1, 'rgba(40,0,10,0)');
  ctx.fillStyle = cast;
  ctx.fillRect(X(-1.4), Y(-0.50), P(2.8), P(0.66));

  // inner shadow all round so the organ has a rounded body
  const inner = ctx.createRadialGradient(X(0.02), Y(0.22), P(0.34), X(0.02), Y(0.22), P(1.02));
  inner.addColorStop(0, 'rgba(30,0,10,0)');
  inner.addColorStop(0.72, 'rgba(30,0,10,.28)');
  inner.addColorStop(1, 'rgba(24,0,8,.72)');
  ctx.fillStyle = inner;
  ctx.fillRect(X(-1.4), Y(-1.4), P(2.8), P(2.8));

  // ---------- sulci ----------
  const sulcus = (p0, c1, c2, p1, w, a) => {
    ctx.strokeStyle = 'rgba(46,2,12,' + a + ')';
    ctx.lineWidth = P(w);
    ctx.lineCap = 'round';
    path(bez(p0, c1, c2, p1))();
    ctx.stroke();
  };
  // anterior interventricular groove, from the base to the apex
  sulcus([0.02, -0.44], [0.10, 0.00], [0.14, 0.56], [0.18, 1.02], 0.050, 0.40);
  sulcus([0.045, -0.44], [0.125, 0.00], [0.165, 0.56], [0.205, 1.02], 0.014, 0.32);
  // atrioventricular groove around the base
  sulcus([-0.60, -0.16], [-0.24, -0.34], [0.28, -0.36], [0.62, -0.14], 0.044, 0.26);
  // right ventricular folds
  sulcus([-0.26, 0.06], [-0.16, 0.28], [-0.24, 0.58], [-0.40, 0.80], 0.026, 0.14);
  sulcus([0.34, 0.00], [0.40, 0.28], [0.34, 0.56], [0.22, 0.80], 0.026, 0.14);

  // ---------- coronary arteries ----------
  const artery = (p0, c1, c2, p1, w0, w1, tone) => {
    const n = 24;
    let prev = null;
    for (let i = 0; i <= n; i += 1) {
      const u = i / n, m = 1 - u;
      const x = m * m * m * p0[0] + 3 * m * m * u * c1[0] + 3 * m * u * u * c2[0] + u * u * u * p1[0];
      const y = m * m * m * p0[1] + 3 * m * m * u * c1[1] + 3 * m * u * u * c2[1] + u * u * u * p1[1];
      if (prev) {
        const w = w0 + (w1 - w0) * u;
        ctx.lineCap = 'round';
        ctx.strokeStyle = 'rgba(48,2,10,.55)';
        ctx.lineWidth = P(w * 2.0);
        ctx.beginPath(); ctx.moveTo(X(prev[0]), Y(prev[1])); ctx.lineTo(X(x), Y(y)); ctx.stroke();
        ctx.strokeStyle = tone;
        ctx.lineWidth = P(w);
        ctx.beginPath(); ctx.moveTo(X(prev[0]), Y(prev[1])); ctx.lineTo(X(x), Y(y)); ctx.stroke();
      }
      prev = [x, y];
    }
  };
  const ART_RED = '#cf4a46';
  artery([-0.02, -0.42], [0.06, 0.02], [0.12, 0.56], [0.175, 1.00], 0.022, 0.008, ART_RED);   // LAD
  artery([-0.02, -0.42], [-0.20, -0.44], [-0.44, -0.26], [-0.58, 0.02], 0.018, 0.007, ART_RED); // circumflex
  artery([0.28, -0.42], [0.54, -0.32], [0.64, 0.06], [0.52, 0.46], 0.018, 0.007, ART_RED);     // right coronary
  artery([0.08, 0.18], [-0.04, 0.32], [-0.14, 0.46], [-0.22, 0.62], 0.011, 0.004, ART_RED);    // diagonal
  artery([0.58, 0.10], [0.50, 0.28], [0.42, 0.44], [0.32, 0.60], 0.010, 0.004, ART_RED);       // marginal

  // ---------- sheen ----------
  const sheen = ctx.createRadialGradient(X(-0.34), Y(-0.10), P(0.01), X(-0.34), Y(-0.10), P(0.40));
  sheen.addColorStop(0, 'rgba(255,226,214,.24)');
  sheen.addColorStop(1, 'rgba(255,226,214,0)');
  ctx.fillStyle = sheen;
  ctx.beginPath();
  ctx.ellipse(X(-0.34), Y(-0.06), P(0.26), P(0.17), -0.45, 0, TAU);
  ctx.fill();

  ctx.restore(); // end clip

  // =====================================================================
  // vessels in front of the muscle
  // =====================================================================
  // ascending aorta into the arch, ending behind the left atrium
  const arch = path(() => {
    ctx.moveTo(X(0.00), Y(-0.30));
    ctx.bezierCurveTo(X(-0.02), Y(-0.56), X(0.03), Y(-0.76), X(0.17), Y(-0.81));
    ctx.bezierCurveTo(X(0.31), Y(-0.86), X(0.41), Y(-0.74), X(0.43), Y(-0.54));
    ctx.bezierCurveTo(X(0.44), Y(-0.44), X(0.43), Y(-0.36), X(0.42), Y(-0.30));
  });
  vessel(arch, 0.185, AORTA);

  // the three branches off the arch
  vessel(bez([0.00, -0.74], [-0.01, -0.84], [-0.02, -0.91], [-0.03, -0.96]), 0.056, AORTA);
  vessel(bez([0.11, -0.80], [0.10, -0.90], [0.09, -0.96], [0.08, -1.01]), 0.052, AORTA);
  vessel(bez([0.23, -0.83], [0.26, -0.92], [0.29, -0.97], [0.31, -1.01]), 0.048, AORTA);

  // pulmonary trunk, in front of the aorta, splitting under the arch
  vessel(bez([-0.10, -0.26], [-0.16, -0.48], [-0.18, -0.66], [-0.16, -0.76]), 0.17, PULM);
  vessel(bez([-0.16, -0.78], [-0.26, -0.88], [-0.36, -0.90], [-0.44, -0.86]), 0.12, PULM);

  // occlusion where the vessels leave the muscle
  const joint = ctx.createRadialGradient(X(0.02), Y(-0.34), P(0.01), X(0.02), Y(-0.34), P(0.30));
  joint.addColorStop(0, 'rgba(34,0,10,.60)');
  joint.addColorStop(1, 'rgba(34,0,10,0)');
  ctx.fillStyle = joint;
  ctx.beginPath();
  ctx.ellipse(X(0.02), Y(-0.32), P(0.30), P(0.14), 0, 0, TAU);
  ctx.fill();
  const joint2 = ctx.createRadialGradient(X(0.42), Y(-0.32), P(0.01), X(0.42), Y(-0.32), P(0.17));
  joint2.addColorStop(0, 'rgba(34,0,10,.55)');
  joint2.addColorStop(1, 'rgba(34,0,10,0)');
  ctx.fillStyle = joint2;
  ctx.beginPath();
  ctx.ellipse(X(0.42), Y(-0.33), P(0.16), P(0.10), 0, 0, TAU);
  ctx.fill();

  // ---------- rim light along the left border ----------
  const rim = ctx.createLinearGradient(X(-0.86), Y(-0.10), X(-0.40), Y(0.72));
  rim.addColorStop(0, 'rgba(255,198,182,.50)');
  rim.addColorStop(0.55, 'rgba(255,170,150,.18)');
  rim.addColorStop(1, 'rgba(255,170,150,0)');
  ctx.strokeStyle = rim;
  ctx.lineWidth = P(0.015);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(X(-0.47), Y(-0.36));
  ctx.bezierCurveTo(X(-0.72), Y(-0.30), X(-0.83), Y(-0.02), X(-0.73), Y(0.30));
  ctx.stroke();

  // ---------- contact shadow ----------
  const contact = ctx.createRadialGradient(X(0.04), Y(1.06), P(0.02), X(0.04), Y(1.06), P(0.66));
  contact.addColorStop(0, 'rgba(0,0,0,.40)');
  contact.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = contact;
  ctx.fillRect(X(-0.7), Y(0.80), P(1.5), P(0.45));
  ctx.restore();
}

const ecg = {
  color: "#fb7185",
  draw(ctx, W, H, t, C) {
    ctx.fillStyle = "#080b12";
    ctx.fillRect(0, 0, W, H);

    const halo = ctx.createRadialGradient(W * 0.24, H * 0.46, 0, W * 0.24, H * 0.46, W * 0.58);
    halo.addColorStop(0, rgba(C.color, 0.10));
    halo.addColorStop(1, rgba(C.color, 0));
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, W, H);

    /* ECG paper grid */
    const step = Math.max(22, Math.round(W / 22));
    ctx.strokeStyle = "rgba(103,232,249,0.055)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = step; x < W; x += step) {
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, H);
    }
    for (let y = step; y < H; y += step) {
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(W, y + 0.5);
    }
    ctx.stroke();

    const period = 60 / 72;
    const p = (t / period) % 1;
    const baseY = H * 0.80;
    const amp = H * 0.19;

    /* the chest as an X-ray, with the heart glowing inside it */
    const s = Math.min(W, H) * 0.44;
    xrayTorso(ctx, W, H, W * 0.36, H * 0.40, s, p, t);

    /* the trace: the pattern slides right to left, like a monitor */
    const pxPerBeat = W * 0.46;
    ctx.save();
    ctx.strokeStyle = "#67e8f9";
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.shadowColor = "rgba(103,232,249,0.7)";
    ctx.shadowBlur = 12;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 2) {
      const q = ((((x / pxPerBeat) + t / period) % 1) + 1) % 1;
      const y = baseY - ecgValue(q) * amp;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    ctx.restore();

    /* the writing head at the right edge */
    const headY = baseY - ecgValue((((W / pxPerBeat) + t / period) % 1)) * amp;
    ctx.fillStyle = "#e6feff";
    ctx.shadowColor = "rgba(103,232,249,0.95)";
    ctx.shadowBlur = 16 + 14 * Math.exp(-Math.pow((p - 0.3) / 0.05, 2));
    ctx.beginPath();
    ctx.arc(W - 3, headY, 2.4 + 1.6 * Math.exp(-Math.pow((p - 0.3) / 0.04, 2)), 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    /* labels */
    label(ctx, "LEAD II · 72 BPM", 14, 20, { size: 10, color: "rgba(238,243,249,0.8)" });
    label(ctx, "PTB-XL → CHAPMAN", W - 14, 20, { size: 10, align: "right", color: rgba("#67e8f9", 0.85) });
    label(ctx, "ECE 0.014 → 0.114", 14, H - 12, { size: 10, color: rgba("#fbbf24", 0.9) });
    label(ctx, "66,951 RECORDS", W - 14, H - 12, { size: 10, align: "right", color: "rgba(148,163,184,0.75)" });
  },
};

/* ==========================================================================
   ATS — a red laser sweeping an Arabic CV; each field it crosses locks in.
   ========================================================================== */

const CV_FIELDS = [
  { top: 0.085, bottom: 0.168, name: "title" },
  { top: 0.2, bottom: 0.232, name: "section" },
  { top: 0.24, bottom: 0.322, name: "education" },
  { top: 0.385, bottom: 0.49, name: "dates" },
  { top: 0.525, bottom: 0.6, name: "skills" },
];

const ats = {
  color: "#ff3b5c",
  draw(ctx, W, H, t, C) {
    ctx.fillStyle = "#070a10";
    ctx.fillRect(0, 0, W, H);

    const wash = ctx.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.45, W * 0.72);
    wash.addColorStop(0, rgba(C.color, 0.11));
    wash.addColorStop(1, rgba(C.color, 0));
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, W, H);

    const narrow = W < 420;
    const px = W * (narrow ? 0.215 : 0.19);
    const py = H * 0.06;
    const pw = W * (narrow ? 0.585 : 0.64);
    const ph = H * 0.88;

    /* the sheet */
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.62)";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 10;
    rr(ctx, px, py, pw, ph, 3);
    ctx.fillStyle = "#eef2f8";
    ctx.fill();
    ctx.restore();

    ctx.save();
    rr(ctx, px, py, pw, ph, 3);
    ctx.clip();

    const cycle = 6.4;
    const p = (t % cycle) / cycle;
    const sweep = ease(seg(p, 0.05, 0.72));
    const sy = py + ph * sweep;
    const live = 1 - seg(p, 0.8, 0.87);

    /* the bands the laser has already crossed, behind the text */
    CV_FIELDS.forEach((f) => {
      const k = seg(sweep, f.top, f.top + 0.025);
      if (k <= 0) return;
      ctx.fillStyle = rgba(C.color, 0.075 * k);
      ctx.fillRect(px, py + ph * f.top, pw, ph * (f.bottom - f.top));
      ctx.fillStyle = rgba(C.color, 0.5 * k);
      ctx.fillRect(px, py + ph * f.bottom, pw, 1);
    });

    /* the document */
    const ink = "#0d1521";
    const soft = "#3d4c65";
    const faint = "#68768d";
    const R = px + pw * 0.92;
    const L = px + pw * 0.08;
    const ar = (s, y, size, color, weight) => {
      ctx.save();
      ctx.direction = "rtl";
      ctx.textAlign = "right";
      const maxW = R - L;
      let px2 = size;
      ctx.font = `${weight || 400} ${px2}px ${ARABIC}`;
      const width = ctx.measureText(s).width;
      if (width > maxW) {
        px2 = Math.max(6, px2 * (maxW / width));
        ctx.font = `${weight || 400} ${px2}px ${ARABIC}`;
      }
      ctx.fillStyle = color;
      ctx.fillText(s, R, py + ph * y);
      ctx.restore();
    };
    const mono = (s, y, size, color) => {
      label(ctx, s, L, py + ph * y, { size, color });
    };

    const big = Math.round(ph * 0.075);
    const mid = Math.round(ph * 0.05);
    const body = Math.round(ph * 0.039);

    ar("سيرة ذاتية", 0.118, big, ink, 600);
    ar("محلل بيانات", 0.158, body, soft);

    ctx.fillStyle = "#c9d3e2";
    ctx.fillRect(L, py + ph * 0.196, R - L, 1);

    ar("التعليم", 0.262, mid, ink, 600);
    ar("بكالوريوس علوم الحاسب", 0.305, body, soft);
    mono("2019 - 2023", 0.305, Math.round(ph * 0.034), faint);

    ar("الخبرة", 0.365, mid, ink, 600);
    ar("محلل بيانات — شركة تقنية", 0.415, body, soft);
    mono("2021 - 2023", 0.415, Math.round(ph * 0.034), faint);
    ar("متدرب تحليل بيانات — بنك", 0.47, body, soft);
    mono("2020 - 2021", 0.47, Math.round(ph * 0.034), faint);

    ar("المهارات", 0.545, mid, ink, 600);
    ar("Python، SQL، Docker، Power BI", 0.588, body, soft);

    ar("المشاريع", 0.645, mid, ink, 600);
    ar("لوحة مبيعات تفاعلية — Power BI", 0.688, body, soft);
    ar("متجر إلكتروني صغير — Django", 0.731, body, soft);

    ar("اللغات", 0.79, mid, ink, 600);
    ar("العربية · الإنجليزية", 0.833, body, soft);

    /* the laser */
    ctx.globalAlpha = live;

    const band = ctx.createLinearGradient(0, sy, 0, sy + ph * 0.13);
    band.addColorStop(0, rgba(C.color, 0.2));
    band.addColorStop(1, rgba(C.color, 0));
    ctx.fillStyle = band;
    ctx.fillRect(px, sy, pw, ph * 0.13);

    ctx.fillStyle = rgba(C.color, 0.9);
    ctx.shadowColor = rgba(C.color, 0.95);
    ctx.shadowBlur = 22;
    ctx.fillRect(px - 2, sy - 1.5, pw + 4, 3);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "rgba(255,244,246,0.95)";
    ctx.fillRect(px - 2, sy - 0.5, pw + 4, 1);
    ctx.globalAlpha = 1;

    ctx.restore();

    /* rails, so the sheet reads as something being scanned */
    ctx.fillStyle = rgba(C.color, 0.3);
    ctx.fillRect(px - 6, py, 1, ph);
    ctx.fillRect(px + pw + 5, py, 1, ph);

    /* the field tags in the left margin */
    CV_FIELDS.forEach((f) => {
      const centre = (f.top + f.bottom) / 2;
      const k = seg(sweep, f.top - 0.02, f.top + 0.02);
      if (k <= 0) return;
      const y = py + ph * centre;
      const x = px - 16;
      ctx.globalAlpha = k;
      ctx.strokeStyle = rgba(C.color, 0.32);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x + 4, y - 3.5);
      ctx.lineTo(px - 7, y - 3.5);
      ctx.stroke();
      ctx.fillStyle = rgba(C.color, 0.9);
      ctx.beginPath();
      ctx.arc(x + 6, y - 3.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      label(ctx, f.name, x, y, {
        size: W < 420 ? 8 : 9,
        align: "right",
        color: "rgba(238,243,249,0.88)",
      });
      ctx.globalAlpha = 1;
    });

    /* readouts */
    const done = Math.min(CV_FIELDS.length, Math.round(sweep * 5.2));
    label(ctx, narrow ? "SCAN " + String(done).padStart(2, "0") : "SCAN " + String(done).padStart(2, "0") + "/05", 14, 20, {
      size: narrow ? 8.5 : 10,
      color: "rgba(238,243,249,0.8)",
    });
    label(ctx, "OCR · ARABIC", W - 14, 20, { size: narrow ? 8.5 : 10, align: "right", color: rgba(C.color, 0.9) });
  },
};

const scenes = { ecg, ats };

/* ==========================================================================
   driver
   ========================================================================== */

export function mountVisuals() {
  const nodes = Array.from(document.querySelectorAll("canvas[data-visual]"));
  if (!nodes.length) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const items = [];

  const paint = (item, seconds) => {
    const { ctx, w, h } = item;
    if (!w || !h) return;
    ctx.setTransform(item.dpr, 0, 0, item.dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    item.scene.draw(ctx, w, h, seconds, item.scene);
  };

  nodes.forEach((canvas) => {
    if (!(canvas instanceof HTMLCanvasElement)) return;
    const scene = scenes[canvas.dataset.visual];
    if (!scene) return;
    const item = {
      canvas,
      ctx: canvas.getContext("2d"),
      scene,
      w: 0,
      h: 0,
      dpr: 1,
      visible: false,
      t0: performance.now() - 900,
    };
    items.push(item);

    const size = () => {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const raw = window.devicePixelRatio || 1;
      const floor = window.innerWidth < 700 ? 3 : 2;
      const dpr = Math.max(floor, Math.min(raw, 3));
      item.dpr = dpr;
      item.w = rect.width;
      item.h = rect.height;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      paint(item, reduced ? 2.2 : (performance.now() - item.t0) / 1000);
    };

    if (window.ResizeObserver) new ResizeObserver(size).observe(canvas);
    else window.addEventListener("resize", size);
    size();
  });

  if (reduced) return;

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        const item = items.find((i) => i.canvas === entry.target);
        if (item) item.visible = entry.isIntersecting;
      });
    },
    { rootMargin: "140px 0px" }
  );
  items.forEach((item) => io.observe(item.canvas));

  const loop = (now) => {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    items.forEach((item) => {
      if (item.visible) paint(item, (now - item.t0) / 1000);
    });
  };
  requestAnimationFrame(loop);

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) items.forEach((item) => (item.t0 = performance.now()));
  });
}
