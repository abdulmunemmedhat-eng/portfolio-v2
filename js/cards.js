/* ==========================================================================
   cards.js — one animated figure per project card, in the same visual
   language as the ECG card: dark glass, a faint grid, cyan light, one accent
   colour per project, and motion that says what the project actually does.
   Every figure is drawn, never loaded, and holds a single frame when the
   reader asked for reduced motion.
   ========================================================================== */

const NS = 0;
const TAU = Math.PI * 2;
const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};
const ease = (x) => 1 - Math.pow(1 - x, 3);
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));
const mod = (x, m) => ((x % m) + m) % m;

function rr(ctx, x, y, w, h, r) {
  const k = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + k, y);
  ctx.arcTo(x + w, y, x + w, y + h, k);
  ctx.arcTo(x + w, y + h, x, y + h, k);
  ctx.arcTo(x, y + h, x, y, k);
  ctx.arcTo(x, y, x + w, y, k);
  ctx.closePath();
}

function label(ctx, text, x, y, o = {}) {
  ctx.save();
  ctx.font = `${o.weight || 600} ${o.size || 9}px ui-monospace, SFMono-Regular, Menlo, monospace`;
  ctx.fillStyle = o.color || "rgba(148,163,184,0.8)";
  ctx.textAlign = o.align || "left";
  ctx.textBaseline = o.baseline || "alphabetic";
  ctx.letterSpacing = o.spacing || "0.08em";
  ctx.fillText(text, x, y);
  ctx.restore();
}

function frame(ctx, W, H, color) {
  ctx.fillStyle = "#080b12";
  ctx.fillRect(0, 0, W, H);
  const halo = ctx.createRadialGradient(W * 0.5, H * 0.5, 0, W * 0.5, H * 0.5, Math.max(W, H) * 0.75);
  halo.addColorStop(0, rgba(color, 0.13));
  halo.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);
  const step = Math.max(18, Math.round(W / 16));
  ctx.strokeStyle = "rgba(103,232,249,0.055)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < W; x += step) { ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, H); }
  for (let y = step; y < H; y += step) { ctx.moveTo(0, y + 0.5); ctx.lineTo(W, y + 0.5); }
  ctx.stroke();
}

const glowOn = (ctx, color, blur) => { ctx.shadowColor = color; ctx.shadowBlur = blur; };
const glowOff = (ctx) => { ctx.shadowBlur = 0; };

/* ------------------------------------------------------------------ plate */
const plate = {
  color: "#34d399",
  draw(ctx, W, H, t, C) {
    frame(ctx, W, H, C.color);
    const px = W * 0.14, py = H * 0.26, pw = W * 0.72, ph = H * 0.46;
    const cycle = mod(t, 6);
    const lock = ease(seg(cycle, 0.2, 0.7));

    /* the plate itself: a light slab with blocky glyph slots */
    ctx.save();
    glowOn(ctx, "rgba(0,0,0,0.5)", 10);
    rr(ctx, px, py, pw, ph, 5);
    ctx.fillStyle = "#e7eef7";
    ctx.fill();
    glowOff(ctx);
    ctx.strokeStyle = "rgba(12,18,28,0.55)";
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = "rgba(14,20,30,0.82)";
    const glyph = (gx, gy, gw, gh) => { rr(ctx, gx, gy, gw, gh, 1.6); ctx.fill(); };
    for (let i = 0; i < 4; i += 1) glyph(px + pw * (0.06 + i * 0.085), py + ph * 0.24, pw * 0.055, ph * 0.26);
    ctx.fillRect(px + pw * 0.40, py + ph * 0.20, 1.6, ph * 0.6);
    for (let i = 0; i < 4; i += 1) glyph(px + pw * (0.47 + i * 0.085), py + ph * 0.42, pw * 0.055, ph * 0.30);
    ctx.restore();

    /* the detector box snapping on */
    if (lock > 0) {
      const pad = (1 - lock) * 26;
      ctx.save();
      ctx.strokeStyle = C.color;
      ctx.lineWidth = 1.6;
      glowOn(ctx, rgba(C.color, 0.85), 10);
      ctx.setLineDash([6, 5]);
      rr(ctx, px - 7 - pad, py - 7 - pad, pw + 14 + pad * 2, ph + 14 + pad * 2, 6);
      ctx.stroke();
      ctx.restore();
    }

    /* the read sweep */
    const sweep = mod(cycle - 0.7, 2.2) / 2.2;
    if (cycle > 0.7) {
      const sx = px + pw * sweep;
      const band = ctx.createLinearGradient(sx - W * 0.06, 0, sx, 0);
      band.addColorStop(0, rgba(C.color, 0));
      band.addColorStop(1, rgba(C.color, 0.22));
      ctx.fillStyle = band;
      ctx.fillRect(sx - W * 0.06, py - 8, W * 0.06, ph + 16);
      ctx.fillStyle = rgba(C.color, 0.9);
      ctx.fillRect(sx - 0.7, py - 8, 1.4, ph + 16);
    }

    const conf = (0.62 + 0.32 * lock).toFixed(2);
    label(ctx, "DETECT · CRNN/CTC", W * 0.06, H * 0.14, { color: "rgba(238,243,249,0.82)" });
    label(ctx, "CPU · NO CLOUD", W * 0.94, H * 0.14, { align: "right", color: rgba(C.color, 0.9) });
    label(ctx, `PLATE ${conf}`, W * 0.06, H * 0.90, { color: "rgba(251,191,36,0.9)" });
    label(ctx, "24 CLASSES", W * 0.94, H * 0.90, { align: "right", color: "rgba(148,163,184,0.75)" });
  },
};

/* ---------------------------------------------------------------- invoice */
const invoice = {
  color: "#fbbf24",
  draw(ctx, W, H, t, C) {
    frame(ctx, W, H, C.color);
    const sx = W * 0.08, sy = H * 0.13, sw = W * 0.42, sh = H * 0.74;
    ctx.save();
    rr(ctx, sx, sy, sw, sh, 4);
    ctx.fillStyle = "#eef2f8";
    ctx.fill();
    ctx.strokeStyle = "rgba(12,18,28,0.4)";
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    const rows = 7;
    const scan = mod(t, 5) / 5;
    const scanY = sy + sh * scan;
    ctx.save();
    for (let i = 0; i < rows; i += 1) {
      const y = sy + sh * (0.16 + i * 0.105);
      const crossed = y < scanY;
      ctx.fillStyle = crossed ? rgba("#fbbf24", 0.5) : "rgba(24,34,48,0.30)";
      ctx.fillRect(sx + sw * 0.09, y, sw * (0.28 + (i % 3) * 0.09), 3.4);
      ctx.fillStyle = crossed ? "rgba(24,34,48,0.6)" : "rgba(24,34,48,0.18)";
      ctx.fillRect(sx + sw * 0.62, y, sw * 0.26, 3.4);
    }
    ctx.restore();

    /* the scan band */
    const band = ctx.createLinearGradient(0, scanY - 14, 0, scanY + 2);
    band.addColorStop(0, rgba(C.color, 0));
    band.addColorStop(1, rgba(C.color, 0.30));
    ctx.fillStyle = band;
    ctx.fillRect(sx, scanY - 14, sw, 16);
    ctx.fillStyle = rgba(C.color, 0.95);
    ctx.fillRect(sx, scanY - 1, sw, 1.6);

    /* the JSON it builds, field by field */
    const fields = ["vendor", "date", "total", "tax"];
    fields.forEach((f, i) => {
      const at = seg(scan, 0.1 + i * 0.19, 0.2 + i * 0.19);
      const y = H * (0.26 + i * 0.155);
      const x = W * 0.56;
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.75 * at;
      rr(ctx, x, y - 11, W * 0.36, 21, 4);
      ctx.fillStyle = at > 0 ? rgba(C.color, 0.13) : "rgba(255,255,255,0.04)";
      ctx.fill();
      ctx.strokeStyle = at > 0 ? rgba(C.color, 0.55) : "rgba(255,255,255,0.10)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      label(ctx, f.toUpperCase(), x + 8, y + 3, { color: at > 0.6 ? "rgba(238,243,249,0.9)" : "rgba(148,163,184,0.55)", size: 8 });
      if (at > 0.5) {
        ctx.fillStyle = rgba(C.color, 0.9);
        ctx.beginPath();
        ctx.arc(x + W * 0.31, y, 2.6, 0, TAU);
        ctx.fill();
      }
    });

    label(ctx, "OCR → JSON", W * 0.06, H * 0.06, { color: "rgba(238,243,249,0.82)" });
    label(ctx, "TESSERACT", W * 0.94, H * 0.06, { align: "right", color: rgba(C.color, 0.9) });
  },
};

/* --------------------------------------------------------------- khidmaty */
const khidmaty = {
  color: "#a78bfa",
  draw(ctx, W, H, t, C) {
    frame(ctx, W, H, C.color);
    /* the complaint, as lines of text */
    ctx.save();
    for (let i = 0; i < 5; i += 1) {
      const y = H * (0.22 + i * 0.115);
      ctx.fillStyle = i === 0 ? "rgba(238,243,249,0.55)" : "rgba(148,163,184,0.28)";
      ctx.fillRect(W * 0.07, y, W * (0.42 - (i % 2) * 0.12), 3.6);
    }
    ctx.restore();

    /* the routing chips lighting up one after another */
    const steps = ["CATEGORY", "PRIORITY", "BODY"];
    const values = ["WASTE", "HIGH", "MUNICIPALITY"];
    const cycle = mod(t, 5.4);
    steps.forEach((s, i) => {
      const at = seg(cycle, 0.5 + i * 1.1, 0.9 + i * 1.1);
      const y = H * (0.28 + i * 0.23);
      const x = W * 0.56;
      ctx.save();
      rr(ctx, x, y - 13, W * 0.36, 28, 5);
      ctx.fillStyle = at > 0 ? rgba(C.color, 0.16) : "rgba(255,255,255,0.04)";
      ctx.fill();
      ctx.strokeStyle = at > 0 ? rgba(C.color, 0.7) : "rgba(255,255,255,0.12)";
      ctx.lineWidth = 1;
      if (at > 0) glowOn(ctx, rgba(C.color, 0.7), 10);
      ctx.stroke();
      glowOff(ctx);
      ctx.restore();
      label(ctx, s, x + 9, y - 3, { size: 7.5, color: at > 0.5 ? rgba(C.color, 0.95) : "rgba(148,163,184,0.5)" });
      label(ctx, values[i], x + 9, y + 9, { size: 8.5, color: at > 0.5 ? "rgba(238,243,249,0.92)" : "rgba(148,163,184,0.35)" });
    });

    /* a routing pulse leaving the complaint */
    const pulse = seg(cycle, 0.2, 1.0);
    if (pulse > 0 && pulse < 1) {
      ctx.save();
      glowOn(ctx, rgba(C.color, 0.9), 12);
      ctx.fillStyle = "#f5f3ff";
      ctx.beginPath();
      ctx.arc(W * (0.52 + 0.02 * pulse), H * (0.30 + 0.24 * ease(pulse)), 2.6, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    label(ctx, "ONE CALL · SIX ROUTES", W * 0.06, H * 0.07, { color: "rgba(238,243,249,0.82)", size: 8 });
    label(ctx, "0.8 MB", W * 0.94, H * 0.07, { align: "right", color: rgba(C.color, 0.9), size: 8 });
  },
};

/* --------------------------------------------------------------- triageos */
const triageos = {
  color: "#fb923c",
  draw(ctx, W, H, t, C) {
    frame(ctx, W, H, C.color);
    /* the parcel */
    const bx = W * 0.08, by = H * 0.24, bw = W * 0.38, bh = H * 0.52;
    ctx.save();
    rr(ctx, bx, by, bw, bh, 4);
    ctx.fillStyle = "rgba(255,255,255,0.05)";
    ctx.fill();
    ctx.strokeStyle = rgba(C.color, 0.55);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(bx + bw * 0.5, by);
    ctx.lineTo(bx + bw * 0.5, by + bh);
    ctx.moveTo(bx, by + bh * 0.42);
    ctx.lineTo(bx + bw, by + bh * 0.42);
    ctx.strokeStyle = "rgba(255,255,255,0.10)";
    ctx.stroke();
    ctx.restore();
    /* OCR brackets on the label */
    const scan = mod(t, 4) / 4;
    const ly = by + bh * (0.16 + 0.62 * scan);
    ctx.strokeStyle = rgba(C.color, 0.85);
    ctx.lineWidth = 1.4;
    const cw = bw * 0.42, ch = bh * 0.16;
    const lx = bx + bw * 0.28;
    [[lx, ly], [lx + cw, ly], [lx, ly + ch], [lx + cw, ly + ch]].forEach(([x, y], i) => {
      ctx.beginPath();
      const dx = i % 2 === 0 ? 4 : -4;
      const dy = i < 2 ? 4 : -4;
      ctx.moveTo(x + dx, y); ctx.lineTo(x, y); ctx.lineTo(x, y + dy);
      ctx.stroke();
    });

    /* the priority ladder */
    const levels = ["LOW", "NORMAL", "HIGH", "CRITICAL"];
    const climb = seg(mod(t, 5.2), 0.6, 3.2);
    levels.forEach((lv, i) => {
      const y = H * (0.36 + i * 0.15);
      const x = W * 0.60;
      const on = climb > i / 4;
      const hot = i === 3 && on;
      ctx.save();
      rr(ctx, x, y - 8, W * 0.30, 11, 5);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fill();
      rr(ctx, x, y - 8, W * 0.30 * (on ? (0.35 + 0.65 * Math.min(1, climb * 1.4 - i * 0.3)) : 0.02), 11, 5);
      ctx.fillStyle = hot ? rgba("#ef4444", 0.9) : rgba(C.color, 0.75);
      if (on) glowOn(ctx, hot ? "rgba(239,68,68,0.8)" : rgba(C.color, 0.7), 10);
      ctx.fill();
      glowOff(ctx);
      ctx.restore();
      label(ctx, lv, x - 6, y, { size: 7.5, align: "right", color: on ? "rgba(238,243,249,0.9)" : "rgba(148,163,184,0.45)" });
    });

    label(ctx, "VISION + OCR", W * 0.06, H * 0.12, { color: "rgba(238,243,249,0.82)", size: 8 });
    label(ctx, "PRIORITY", W * 0.94, H * 0.20, { align: "right", color: rgba(C.color, 0.9), size: 7.5 });
  },
};

/* -------------------------------------------------------------------- rag */
const rag = {
  color: "#38bdf8",
  draw(ctx, W, H, t, C) {
    frame(ctx, W, H, C.color);
    const qx = W * 0.10, qy = H * 0.5;
    /* the query */
    ctx.save();
    glowOn(ctx, rgba(C.color, 0.7), 12);
    ctx.fillStyle = rgba(C.color, 0.9);
    ctx.beginPath();
    ctx.arc(qx, qy, 4.5, 0, TAU);
    ctx.fill();
    ctx.restore();

    /* the retrieved chunks */
    const chunks = 4;
    const cycle = mod(t, 4.8);
    for (let i = 0; i < chunks; i += 1) {
      const y = H * (0.18 + i * 0.21);
      const x = W * 0.40;
      const hit = Math.sin(cycle * 1.6 - i) > 0.1;
      ctx.save();
      rr(ctx, x, y, W * 0.30, H * 0.13, 4);
      ctx.fillStyle = hit ? rgba(C.color, 0.16) : "rgba(255,255,255,0.045)";
      ctx.fill();
      ctx.strokeStyle = hit ? rgba(C.color, 0.6) : "rgba(255,255,255,0.10)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();

      /* the retrieval line, with a packet on it */
      const at = mod(cycle * 0.6 + i * 0.17, 1);
      ctx.save();
      ctx.strokeStyle = rgba(C.color, 0.22);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(qx + 6, qy);
      ctx.bezierCurveTo(W * 0.24, qy, W * 0.26, y + H * 0.06, x, y + H * 0.06);
      ctx.stroke();
      if (at < 1) {
        const u = ease(at), m = 1 - u;
        const px = m * m * m * (qx + 6) + 3 * m * m * u * W * 0.24 + 3 * m * u * u * W * 0.26 + u * u * u * x;
        const py = m * m * m * qy + 3 * m * m * u * qy + 3 * m * u * u * (y + H * 0.06) + u * u * u * (y + H * 0.06);
        ctx.fillStyle = "#e0f2fe";
        glowOn(ctx, rgba(C.color, 0.9), 10);
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }

    /* the citation locking on */
    const lock = seg(cycle, 3.0, 3.6);
    const ax = W * 0.78, ay = H * 0.5;
    ctx.save();
    ctx.strokeStyle = rgba(C.color, 0.35 + 0.4 * lock);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(W * 0.70, ay);
    ctx.lineTo(ax - 4, ay);
    ctx.stroke();
    rr(ctx, ax - 4, ay - H * 0.16, W * 0.19, H * 0.32, 5);
    ctx.fillStyle = lock > 0 ? rgba(C.color, 0.16) : "rgba(255,255,255,0.04)";
    ctx.fill();
    ctx.strokeStyle = lock > 0 ? rgba(C.color, 0.8) : "rgba(255,255,255,0.12)";
    if (lock > 0) glowOn(ctx, rgba(C.color, 0.7), 10);
    ctx.stroke();
    ctx.restore();
    label(ctx, "§3", ax + 6, ay - 2, { size: 10, color: lock > 0.4 ? "rgba(238,243,249,0.95)" : "rgba(148,163,184,0.4)" });
    label(ctx, "p.12", ax + 6, ay + 11, { size: 8, color: lock > 0.4 ? rgba(C.color, 0.95) : "rgba(148,163,184,0.35)" });

    label(ctx, "BM25 + e5 · RRF", W * 0.06, H * 0.13, { color: "rgba(238,243,249,0.82)", size: 8 });
    label(ctx, "CITED", W * 0.94, H * 0.13, { align: "right", color: rgba(C.color, 0.9), size: 8 });
  },
};

/* --------------------------------------------------------- shared memory */
const shm = {
  color: "#94a3b8",
  draw(ctx, W, H, t, C) {
    frame(ctx, W, H, C.color);
    const cx = W * 0.5, cy = H * 0.54, r = Math.min(W, H) * 0.235;

    /* the shared segment: a ring of slots */
    const slots = 8;
    for (let i = 0; i < slots; i += 1) {
      const a = (i / slots) * TAU - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      const filled = mod(t * 1.6 - i * 0.5, 2) < 0.9;
      ctx.save();
      rr(ctx, x - 7, y - 5, 14, 10, 2);
      ctx.fillStyle = filled ? rgba("#67e8f9", 0.75) : "rgba(255,255,255,0.05)";
      ctx.fill();
      ctx.strokeStyle = "rgba(148,163,184,0.35)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
    }

    /* two processes and the buffers they exchange */
    const box = (x, name) => {
      ctx.save();
      rr(ctx, x, cy - H * 0.15, W * 0.16, H * 0.30, 5);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fill();
      ctx.strokeStyle = "rgba(148,163,184,0.4)";
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.restore();
      label(ctx, name, x + W * 0.08, cy + 3, { size: 7.5, align: "center", color: "rgba(238,243,249,0.8)" });
    };
    box(W * 0.04, "PID 4120");
    box(W * 0.80, "PID 4121");

    /* packets crossing both ways */
    for (let k = 0; k < 2; k += 1) {
      const at = mod(t * 0.55 + k * 0.5, 1);
      const dir = k === 0 ? 1 : -1;
      const x0 = dir > 0 ? W * 0.21 : W * 0.79;
      const x1 = dir > 0 ? W * 0.79 : W * 0.21;
      const x = x0 + (x1 - x0) * ease(at);
      const y = cy + (dir > 0 ? -6 : 6);
      ctx.save();
      glowOn(ctx, "rgba(103,232,249,0.9)", 12);
      ctx.fillStyle = "#e6feff";
      rr(ctx, x - 4, y - 3, 8, 6, 1.5);
      ctx.fill();
      ctx.restore();
    }

    label(ctx, "SHM · MUTEX · COND", W * 0.5, H * 0.11, { size: 8, align: "center", color: rgba("#67e8f9", 0.9) });
    label(ctx, "ZERO COPY", W * 0.5, H * 0.92, { size: 8, align: "center", color: "rgba(148,163,184,0.7)" });
  },
};

/* ------------------------------------------------------------------- spam */
const spam = {
  color: "#f472b6",
  draw(ctx, W, H, t, C) {
    frame(ctx, W, H, C.color);
    const gateY = H * 0.58;
    /* the filter gate */
    ctx.save();
    ctx.strokeStyle = "rgba(103,232,249,0.35)";
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(0, gateY);
    ctx.lineTo(W, gateY);
    ctx.stroke();
    ctx.restore();
    label(ctx, "FILTER", W * 0.94, gateY - 6, { size: 7.5, align: "right", color: "rgba(103,232,249,0.7)" });

    for (let i = 0; i < 4; i += 1) {
      const isSpam = i % 2 === 1;
      const at = mod(t * 0.42 + i * 0.26, 1);
      const startY = H * 0.86;
      let y = startY - (startY - H * 0.16) * ease(at);
      let x = W * (0.20 + i * 0.20);
      let alpha = 1;
      if (isSpam && y < gateY + H * 0.06) {
        /* spam bounces off the gate */
        const k = Math.min(1, (gateY + H * 0.06 - y) / (H * 0.2));
        y = gateY + H * 0.06 + k * H * 0.1;
        alpha = 1 - k;
        x += Math.sin(k * Math.PI) * W * 0.02;
      }
      if (alpha <= 0.02) continue;
      ctx.save();
      ctx.globalAlpha = alpha;
      rr(ctx, x - W * 0.08, y - H * 0.07, W * 0.16, H * 0.14, 5);
      ctx.fillStyle = isSpam ? rgba("#ef4444", 0.18) : rgba("#22c55e", 0.16);
      ctx.fill();
      ctx.strokeStyle = isSpam ? rgba("#ef4444", 0.8) : rgba("#22c55e", 0.75);
      ctx.lineWidth = 1;
      glowOn(ctx, isSpam ? "rgba(239,68,68,0.6)" : "rgba(34,197,94,0.6)", 8);
      ctx.stroke();
      ctx.restore();
      label(ctx, isSpam ? "SPAM" : "HAM", x, y + 3, {
        size: 7.5, align: "center",
        color: isSpam ? "rgba(254,202,202,0.95)" : "rgba(187,247,208,0.95)",
      });
    }

    label(ctx, "5,500+ SMS", W * 0.06, H * 0.12, { size: 8, color: "rgba(238,243,249,0.82)" });
    label(ctx, "TF-IDF", W * 0.94, H * 0.12, { size: 8, align: "right", color: rgba(C.color, 0.9) });
  },
};

/* -------------------------------------------------------------------- eda */
const eda = {
  color: "#4ade80",
  draw(ctx, W, H, t, C) {
    frame(ctx, W, H, C.color);
    const x0 = W * 0.12, x1 = W * 0.92, y0 = H * 0.82, y1 = H * 0.16;
    ctx.save();
    ctx.strokeStyle = "rgba(148,163,184,0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x0, y1); ctx.lineTo(x0, y0); ctx.lineTo(x1, y0);
    ctx.stroke();
    ctx.restore();

    /* points arriving, then the fit */
    const grow = mod(t, 6) / 6;
    const pts = 26;
    for (let i = 0; i < pts; i += 1) {
      const u = i / (pts - 1);
      const jitter = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const px = x0 + (x1 - x0) * u;
      const py = y0 - (y0 - y1) * (0.18 + 0.55 * u + jitter * 0.18);
      if (u > grow) continue;
      ctx.save();
      ctx.fillStyle = rgba(C.color, 0.75);
      ctx.beginPath();
      ctx.arc(px, py, 2.1, 0, TAU);
      ctx.fill();
      ctx.restore();
    }
    const fit = seg(grow, 0.55, 1);
    if (fit > 0) {
      ctx.save();
      ctx.strokeStyle = "rgba(251,191,36,0.85)";
      ctx.lineWidth = 1.8;
      glowOn(ctx, "rgba(251,191,36,0.6)", 10);
      ctx.beginPath();
      ctx.moveTo(x0, y0 - (y0 - y1) * 0.2);
      ctx.lineTo(x0 + (x1 - x0) * fit, y0 - (y0 - y1) * (0.2 + 0.55 * fit));
      ctx.stroke();
      ctx.restore();
    }

    label(ctx, "1M+ RECORDS", W * 0.06, H * 0.12, { size: 8, color: "rgba(238,243,249,0.82)" });
    label(ctx, fit > 0.9 ? "r = 0.62" : "FITTING", W * 0.94, H * 0.12, { size: 8, align: "right", color: "rgba(251,191,36,0.9)" });
  },
};

/* -------------------------------------------------------------- img class */
const imgcls = {
  color: "#818cf8",
  draw(ctx, W, H, t, C) {
    frame(ctx, W, H, C.color);
    const cycle = mod(t, 3.6) / 3.6;
    const layers = 3;
    const lw = W * 0.11, lh = H * 0.42;
    for (let i = 0; i < layers; i += 1) {
      const x = W * (0.12 + i * 0.16);
      const y = H * 0.5 - lh / 2;
      const lit = Math.max(0, 1 - Math.abs(cycle * 3 - i) * 1.6);
      ctx.save();
      rr(ctx, x, y, lw, lh, 3);
      ctx.fillStyle = lit > 0.05 ? rgba(C.color, 0.10 + 0.22 * lit) : "rgba(255,255,255,0.045)";
      ctx.fill();
      ctx.strokeStyle = lit > 0.05 ? rgba(C.color, 0.55 + 0.35 * lit) : "rgba(255,255,255,0.10)";
      ctx.lineWidth = 1;
      if (lit > 0.2) glowOn(ctx, rgba(C.color, 0.7), 12);
      ctx.stroke();
      ctx.restore();
      label(ctx, ["CONV", "POOL", "DENSE"][i], x + lw / 2, y + lh + 12, { size: 7, align: "center", color: "rgba(148,163,184,0.7)" });
    }
    /* the forward pass */
    const fx = W * (0.12 + 0.32 * Math.min(1, cycle * 1.2));
    ctx.save();
    glowOn(ctx, "rgba(224,231,255,0.95)", 14);
    ctx.fillStyle = "#eef2ff";
    ctx.beginPath();
    ctx.arc(fx + lw / 2, H * 0.5, 3, 0, TAU);
    ctx.fill();
    ctx.restore();

    /* the class bars */
    const bars = [0.86, 0.08, 0.04, 0.02];
    bars.forEach((v, i) => {
      const y = H * (0.30 + i * 0.16);
      const x = W * 0.66;
      const on = cycle > 0.55;
      ctx.save();
      rr(ctx, x, y, W * 0.26, 9, 4);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fill();
      rr(ctx, x, y, W * 0.26 * (on ? v : 0.02), 9, 4);
      ctx.fillStyle = i === 0 ? rgba(C.color, 0.95) : "rgba(148,163,184,0.45)";
      if (i === 0 && on) glowOn(ctx, rgba(C.color, 0.8), 10);
      ctx.fill();
      ctx.restore();
    });
    label(ctx, "FORWARD PASS", W * 0.06, H * 0.12, { size: 8, color: "rgba(238,243,249,0.82)" });
    label(ctx, cycle > 0.55 ? "TOP-1 0.86" : "…", W * 0.94, H * 0.12, { size: 8, align: "right", color: rgba(C.color, 0.9) });
  },
};

/* --------------------------------------------------------------- ocrheat */
/* The prose is the corpus the study measures: the opening of the Arabic
   Wikipedia article on Cairo, from data/corpus/clean/p00.json (CC BY-SA). */
const OCR_TEXT =
  "القاهرة هي عاصمة جمهورية مصر العربية وأكبر وأهم مدنها، وتعد أكبر مدينة عربية من حيث تعداد السكان والمساحة، وتحتل المركز الثاني أفريقيًا والسابع عشر عالميًا من حيث التعداد السكاني، كما أنها جزء من أكبر تجمع حضري في إفريقيا والوطن العربي والشرق الأوسط. تعد منطقة القاهرة الكبرى الثانية عشرة من حيث عدد السكان في العالم حيث يبلغ عدد سكانها 21,322,750 مليون نسمة حسب إحصائيات عام 2021.";

const OCR_TOKENS = OCR_TEXT.split(/\s+/).filter(Boolean);

const hash01 = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const inkFor = (c) => (c >= 82 ? "#15803d" : c >= 68 ? "#b45309" : "#b91c1c");

const ocrheat = {
  color: "#2dd4bf",
  draw(ctx, W, H, t, C) {
    frame(ctx, W, H, C.color);

    /* a strip is 124px tall, a hero shot is not: keep the page clear of the
       labels and the words big enough to read at both sizes */
    const compact = H < 200;
    const px = W * (compact ? 0.06 : 0.09);
    const py = H * (compact ? 0.24 : 0.15);
    const pw = W * (compact ? 0.88 : 0.82);
    const ph = H * (compact ? 0.60 : 0.70);

    /* the flag threshold sweeps from 45 to 90 and back */
    const cycle = mod(t, 11) / 11;
    const tri = cycle < 0.5 ? cycle * 2 : 2 - cycle * 2;
    const tau = 45 + tri * 45;

    /* the page */
    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    rr(ctx, px, py, pw, ph, 3);
    ctx.fillStyle = "#eef2f8";
    ctx.fill();
    ctx.restore();

    ctx.save();
    rr(ctx, px, py, pw, ph, 3);
    ctx.clip();

    const fs = compact ? Math.max(8, Math.round(ph * 0.115)) : Math.max(7, Math.round(ph * 0.066));
    const lh = fs * 1.6;
    const R = px + pw * 0.95, L = px + pw * 0.05;
    const top = py + ph * 0.16;
    const maxLines = Math.max(3, Math.floor((py + ph * 0.94 - top) / lh));

    let line = 0, x = R, y = top, wi = 0;
    while (line < maxLines && wi < 260) {
      if (wi >= OCR_TOKENS.length) break;
      const word = OCR_TOKENS[wi];
      const r = hash01(wi * 7.3 + 1.7);
      const conf = r < 0.93 ? 84 + hash01(wi * 3.1 + 9.4) * 16 : 46 + hash01(wi * 5.7 + 2.2) * 38;
      ctx.font = `400 ${fs}px "Noto Naskh Arabic", "Noto Sans Arabic", "Segoe UI", "Geeza Pro", system-ui, sans-serif`;
      const w = ctx.measureText(word).width;
      if (x - w < L) { line += 1; x = R; y += lh; if (line >= maxLines) break; }

      const flagged = conf < tau;
      ctx.save();
      ctx.direction = "rtl";
      ctx.textAlign = "right";
      if (flagged) {
        ctx.fillStyle = "rgba(225,29,72,0.13)";
        ctx.fillRect(x - w - 1.5, y - fs * 0.84, w + 3, fs * 1.14);
        ctx.strokeStyle = "rgba(225,29,72,0.5)";
        ctx.lineWidth = 0.8;
        ctx.strokeRect(x - w - 1.5, y - fs * 0.84, w + 3, fs * 1.14);
      }
      ctx.fillStyle = inkFor(conf);
      ctx.fillText(word, x, y);
      ctx.restore();

      x -= w + fs * 0.55;
      wi += 1;
    }

    /* the sweep, sitting where the threshold sits */
    const sx = px + pw * ((tau - 45) / 45);
    const band = ctx.createLinearGradient(sx - pw * 0.07, 0, sx + 1, 0);
    band.addColorStop(0, rgba(C.color, 0));
    band.addColorStop(1, rgba(C.color, 0.17));
    ctx.fillStyle = band;
    ctx.fillRect(sx - pw * 0.07, py, pw * 0.07 + 1, ph);
    ctx.fillStyle = rgba(C.color, 0.6);
    ctx.fillRect(sx, py, 1, ph);

    ctx.restore();

    /* readouts */
    label(ctx, "CONFIDENCE PER WORD", 14, 20, { size: 9, color: "rgba(238,243,249,0.82)" });
    label(ctx, "THRESHOLD " + Math.round(tau), W - 14, 20, {
      size: 9,
      align: "right",
      color: rgba(C.color, 0.95),
    });
    label(ctx, "WER 1.81% → 0.63%", 14, H - 12, { size: 9, color: "rgba(238,243,249,0.8)" });
    label(ctx, "6.4% FLAGGED AT 80", W - 14, H - 12, {
      size: 9,
      align: "right",
      color: "rgba(148,163,184,0.85)",
    });
  },
};

export const cardScenes = { plate, invoice, khidmaty, triageos, rag, shm, spam, eda, imgcls, ocrheat };

