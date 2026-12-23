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

    /* the heart */
    const s = Math.min(W, H) * 0.215 * heartScale(p);
    const cx = W * 0.235;
    const cy = H * 0.42;

    /* a short ripple that leaves the heart on each contraction */
    const ripple = seg(p, 0.29, 0.55);
    if (ripple > 0 && ripple < 1) {
      ctx.strokeStyle = rgba(C.color, 0.45 * (1 - ripple));
      ctx.lineWidth = 1.5;
      heartPath(ctx, cx, cy, s * (1 + 0.3 * ease(ripple)));
      ctx.stroke();
    }

    ctx.save();
    ctx.shadowColor = rgba(C.color, 0.85);
    ctx.shadowBlur = 32;
    heartPath(ctx, cx, cy, s);
    ctx.fillStyle = "#7d1330";
    ctx.fill();
    ctx.restore();

    ctx.save();
    heartPath(ctx, cx, cy, s);
    ctx.clip();

    const body = ctx.createRadialGradient(
      cx - s * 0.38, cy - s * 0.42, s * 0.08,
      cx + s * 0.12, cy + s * 0.18, s * 1.25
    );
    body.addColorStop(0, "#ffa8b8");
    body.addColorStop(0.35, "#f4576f");
    body.addColorStop(0.72, "#c2203f");
    body.addColorStop(1, "#5e0c22");
    ctx.fillStyle = body;
    ctx.fillRect(cx - s * 1.4, cy - s * 1.4, s * 2.8, s * 2.8);

    const shade = ctx.createLinearGradient(0, cy - s * 0.15, 0, cy + s * 0.7);
    shade.addColorStop(0, "rgba(40,0,10,0)");
    shade.addColorStop(1, "rgba(40,0,10,0.5)");
    ctx.fillStyle = shade;
    ctx.fillRect(cx - s * 1.4, cy - s * 1.4, s * 2.8, s * 2.8);

    const spec = ctx.createRadialGradient(
      cx - s * 0.4, cy - s * 0.46, 0,
      cx - s * 0.4, cy - s * 0.46, s * 0.44
    );
    spec.addColorStop(0, "rgba(255,255,255,0.5)");
    spec.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = spec;
    ctx.fillRect(cx - s * 1.4, cy - s * 1.4, s * 2.8, s * 2.8);
    ctx.restore();

    heartPath(ctx, cx, cy, s);
    ctx.strokeStyle = "rgba(255,255,255,0.28)";
    ctx.lineWidth = 1;
    ctx.stroke();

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
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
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
