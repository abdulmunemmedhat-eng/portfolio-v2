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

  const AORTA = { body: '#7d1522', lit: '#9d2733', spec: 'rgba(248,166,156,.34)' };
  const VEIN  = { body: '#60101e', lit: '#7c1f2b', spec: 'rgba(214,126,126,.18)' };
  const PULM  = { body: '#86182a', lit: '#a8313d', spec: 'rgba(248,166,156,.30)' };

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
  body.addColorStop(0.82, '#5e0f1d');
  body.addColorStop(1.00, '#360710');
  ctx.fillStyle = body;
  ctx.fill(muscle);

  ctx.save();
  ctx.clip(muscle);

  // light from the upper left
  const key = ctx.createRadialGradient(X(-0.40), Y(-0.20), P(0.02), X(-0.30), Y(0.18), P(1.0));
  key.addColorStop(0, 'rgba(255,196,182,.46)');
  key.addColorStop(0.40, 'rgba(214,104,104,.10)');
  key.addColorStop(1, 'rgba(50,0,10,0)');
  ctx.fillStyle = key;
  ctx.fillRect(X(-1.4), Y(-1.4), P(2.8), P(2.8));

  // shadow cast by the great vessels across the base
  const cast = ctx.createLinearGradient(0, Y(-0.48), 0, Y(0.12));
  cast.addColorStop(0, 'rgba(40,0,10,0)');
  cast.addColorStop(0.28, 'rgba(40,0,10,.46)');
  cast.addColorStop(0.68, 'rgba(40,0,10,.16)');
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

  // ---------- wet specular highlights ----------
  const spec = (hx, hy, r, a) => {
    const g = ctx.createRadialGradient(X(hx), Y(hy), 0, X(hx), Y(hy), P(r));
    g.addColorStop(0, 'rgba(255,246,242,' + a + ')');
    g.addColorStop(0.42, 'rgba(255,206,196,' + a * 0.42 + ')');
    g.addColorStop(1, 'rgba(255,190,180,0)');
    ctx.fillStyle = g;
    ctx.fillRect(X(hx - r), Y(hy - r), P(r * 2), P(r * 2));
  };
  spec(-0.36, -0.16, 0.26, 0.34);
  spec(-0.14, -0.34, 0.13, 0.30);
  spec(0.30, 0.42, 0.16, 0.13);

  // ---------- warm light from inside the muscle ----------
  const innerGlow = ctx.createRadialGradient(X(0.06), Y(0.26), P(0.04), X(0.06), Y(0.26), P(0.92));
  innerGlow.addColorStop(0, 'rgba(255,96,84,.16)');
  innerGlow.addColorStop(0.55, 'rgba(230,60,64,.06)');
  innerGlow.addColorStop(1, 'rgba(200,30,50,0)');
  ctx.fillStyle = innerGlow;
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

    const halo = ctx.createRadialGradient(W * 0.24, H * 0.42, 0, W * 0.24, H * 0.42, W * 0.62);
    halo.addColorStop(0, rgba(C.color, 0.17));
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
    const baseY = H * 0.63;
    const amp = H * 0.24;

    /* the trace: a monitor sweep. The pen runs left to right and draws the
       waveform behind it; the pass before it stays on screen, dimmed, so the
       line never blinks. Two beats fit the card, so the wrap is seamless. */
    const SWEEP = 2;                       // beats across the card
    const prog = (t / (period * SWEEP)) % 1;
    const penX = prog * W;
    const cycles = 2;
    const val = (x) => ecgValue((((x / W) * cycles) % 1 + 1) % 1);

    const stroke = (from, to, width, color, glow) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.lineJoin = "round";
      if (glow) { ctx.shadowColor = glow; ctx.shadowBlur = 12; }
      ctx.beginPath();
      for (let x = from; x <= to; x += 2) {
        const y = baseY - val(x) * amp;
        if (x === from) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      const yEnd = baseY - val(to) * amp;
      ctx.lineTo(to, yEnd);
      ctx.stroke();
      ctx.restore();
    };

    /* the previous pass, still on the glass */
    stroke(penX, W, 1.4, "rgba(103,232,249,0.16)", null);
    /* the pass being written now, with a hot tail behind the pen */
    if (penX > 0) stroke(0, penX, 2.2, "#67e8f9", "rgba(103,232,249,0.75)");
    if (penX > 4) stroke(Math.max(0, penX - W * 0.10), penX, 2.8, "#e6feff", "rgba(103,232,249,0.95)");

    /* the pen: a soft scan band and a hot dot on the line */
    const band = ctx.createLinearGradient(penX - W * 0.07, 0, penX + 1, 0);
    band.addColorStop(0, "rgba(103,232,249,0)");
    band.addColorStop(1, "rgba(103,232,249,0.13)");
    ctx.fillStyle = band;
    ctx.fillRect(penX - W * 0.07, 0, W * 0.07 + 1, H);

    const penY = baseY - val(penX) * amp;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#f2ffff";
    ctx.shadowColor = "rgba(103,232,249,0.95)";
    ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.arc(penX, penY, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    /* the heart: anatomical, beating on the same phase as the trace */
    const s = Math.min(W, H) * 0.265 * heartScale(p);
    const cx = W * 0.235;
    const cy = H * 0.50;
    const rot = Math.sin(t * 0.5) * 0.10;

    /* a short ripple that leaves the heart on each contraction */
    const ripple = seg(p, 0.29, 0.55);
    if (ripple > 0 && ripple < 1) {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.strokeStyle = rgba(C.color, 0.16 * (1 - ripple));
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, s * (1.02 + 0.26 * ease(ripple)), -0.6, Math.PI * 1.35);
      ctx.stroke();
      ctx.restore();
    }

    heartAnatomy(ctx, cx, cy, s, rot);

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

import { cardScenes } from "./cards.js";

const scenes = { ecg, ats, ...cardScenes };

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
      const floor = window.innerWidth < 700 ? 3 : 2;
      const dpr = Math.min(Math.max(window.devicePixelRatio || 1, floor), 3);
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
