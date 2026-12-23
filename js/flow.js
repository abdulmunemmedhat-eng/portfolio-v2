/* ==========================================================================
   flow.js — the live background.
   One particle field, five behaviours: the same tokens scatter as raw input,
   snap into a grid while being cleaned, connect while the model runs, settle
   as results, then stream out of the endpoint. The stage drives the shape.
   ========================================================================== */

const MODES = {
  input: { grid: 0.04, link: 0, stream: 0, speed: 1, jitter: 1 },
  preprocess: { grid: 0.95, link: 0.06, stream: 0, speed: 0.4, jitter: 0.08 },
  model: { grid: 0.28, link: 0.92, stream: 0, speed: 0.42, jitter: 0.34 },
  evaluation: { grid: 1, link: 0.1, stream: 0, speed: 0.2, jitter: 0.03 },
  deploy: { grid: 0.14, link: 0.04, stream: 1, speed: 1.5, jitter: 0.4 },
};

const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;

export function createFlow(canvas, options = {}) {
  const ctx = canvas.getContext("2d", { alpha: true });
  const reduced = !!options.reduced;

  let W = 0;
  let H = 0;
  let dpr = 1;
  let parts = [];
  let raf = 0;
  let last = 0;
  let phase = 0;
  let stage = "input";
  let running = false;

  const mix = { grid: 0.04, link: 0, stream: 0, speed: 1, jitter: 1 };
  const target = { ...MODES.input };
  let accent = { r: 103, g: 232, b: 249 };
  let accentTo = { ...accent };
  let tint = null;
  let tintKey = "";

  const mobile = () => W < 700;

  function hexToRgb(hex) {
    const h = hex.trim().replace("#", "");
    const full = h.length === 3 ? h.replace(/./g, (c) => c + c) : h;
    const n = parseInt(full, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function build() {
    const count = mobile() ? 30 : clamp(Math.round((W * H) / 11000), 60, 150);
    const cols = Math.max(4, Math.round(Math.sqrt(count * 1.7)));
    const rows = Math.ceil(count / cols);
    parts = [];
    for (let i = 0; i < count; i += 1) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      parts.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 2,
        vy: (Math.random() - 0.5) * 2,
        r: 0.9 + Math.random() * 1.8,
        ph: Math.random() * Math.PI * 2,
        gx: 0.08 + (col / Math.max(1, cols - 1)) * 0.84,
        gy: 0.14 + (row / Math.max(1, rows - 1)) * 0.72,
      });
    }
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    W = Math.max(1, rect.width);
    H = Math.max(1, rect.height);
    dpr = Math.min(window.devicePixelRatio || 1, mobile() ? 1.5 : 2);
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    build();
    if (reduced) draw(0);
  }

  function draw(dt) {
    const k = reduced ? 1 : clamp(dt * 0.004, 0.02, 0.12);
    for (const key in target) mix[key] = lerp(mix[key], target[key], k);
    accent = {
      r: lerp(accent.r, accentTo.r, k),
      g: lerp(accent.g, accentTo.g, k),
      b: lerp(accent.b, accentTo.b, k),
    };

    const a = accent;
    const rgb = (alpha) => `rgba(${a.r | 0},${a.g | 0},${a.b | 0},${alpha})`;
    const step = reduced ? 0 : clamp(dt * 0.06, 0, 2.4);
    phase += reduced ? 0 : dt * 0.0009;

    ctx.clearRect(0, 0, W, H);

    // stage tint: a soft wash that tells you where you are without a label.
    // Rebuilt only when the colour has actually moved, not on every frame.
    const key = (a.r | 0) + ":" + (a.g | 0) + ":" + (a.b | 0) + ":" + W + "x" + H;
    if (key !== tintKey) {
      tintKey = key;
      tint = ctx.createRadialGradient(W * 0.62, H * 0.22, 0, W * 0.62, H * 0.22, Math.max(W, H) * 0.9);
      tint.addColorStop(0, rgb(0.1));
      tint.addColorStop(0.55, rgb(0.035));
      tint.addColorStop(1, "rgba(0,0,0,0)");
    }
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, W, H);

    const scale = Math.min(W, H);

    for (const p of parts) {
      // free drift
      if (step) {
        p.x += p.vx * mix.speed * step * 0.0016 * mix.jitter;
        p.y += p.vy * mix.speed * step * 0.0016 * mix.jitter;
        p.ph += step * 0.02;
      }
      // snapping toward the lattice
      if (mix.grid > 0.001) {
        const pull = mix.grid * (reduced ? 1 : clamp(dt * 0.0042, 0.001, 0.055));
        p.x = lerp(p.x, p.gx, pull);
        p.y = lerp(p.y, p.gy, pull);
      }
      // streaming out of the endpoint
      if (mix.stream > 0.001) {
        const push = mix.stream * (reduced ? 0 : dt * 0.0004);
        p.x += push * (0.5 + p.r * 0.4);
        if (p.x > 1.04) {
          p.x = -0.04;
          p.y = Math.random();
        }
      }
      if (p.x < -0.06) p.x = 1.04;
      if (p.x > 1.06) p.x = -0.04;
      if (p.y < -0.06) p.y = 1.06;
      if (p.y > 1.06) p.y = -0.06;
    }

    // links: attention between neighbours
    if (mix.link > 0.01 && !mobile()) {
      const max = scale * 0.17;
      ctx.lineWidth = 1;
      for (let i = 0; i < parts.length; i += 1) {
        const p = parts[i];
        for (let j = i + 1; j < parts.length; j += 1) {
          const q = parts[j];
          const dx = (p.x - q.x) * W;
          const dy = (p.y - q.y) * H;
          const d = Math.hypot(dx, dy);
          if (d > max) continue;
          const near = 1 - d / max;
          ctx.strokeStyle = rgb(mix.link * near * 0.16);
          ctx.beginPath();
          ctx.moveTo(p.x * W, p.y * H);
          ctx.lineTo(q.x * W, q.y * H);
          ctx.stroke();
          // a pulse running along the strongest edges
          const t = (phase * 1.6 + (i + j) * 0.11) % 1;
          if (near > 0.55) {
            ctx.fillStyle = rgb(mix.link * near * 0.5);
            ctx.beginPath();
            ctx.arc(
              (p.x + (q.x - p.x) * t) * W,
              (p.y + (q.y - p.y) * t) * H,
              1.4,
              0,
              Math.PI * 2
            );
            ctx.fill();
          }
        }
      }
    }

    // the tokens themselves
    for (const p of parts) {
      const x = p.x * W;
      const y = p.y * H;
      const wob = Math.sin(p.ph) * 1.2 * mix.jitter;
      const alpha = 0.3 + mix.grid * 0.36 + mix.link * 0.14;
      if (mix.grid > 0.55) {
        // square cells while the signal is being cleaned and placed
        const s = 2.6 + p.r * 1.1;
        ctx.fillStyle = rgb(alpha * 0.85);
        ctx.fillRect(x - s / 2 + wob, y - s / 2, s, s);
      } else {
        if (mix.grid < 0.45 && mix.stream < 0.45) {
          // a short tail, so the direction of travel reads at a glance
          ctx.strokeStyle = rgb(alpha * 0.5);
          ctx.lineWidth = p.r * 0.8;
          ctx.beginPath();
          ctx.moveTo(x + wob - p.vx * 6, y - p.vy * 6);
          ctx.lineTo(x + wob, y);
          ctx.stroke();
        }
        ctx.fillStyle = rgb(alpha);
        ctx.beginPath();
        ctx.arc(x + wob, y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // the endpoint port: only while deploying
    if (mix.stream > 0.3) {
      const px = W * 0.965;
      ctx.strokeStyle = rgb(0.2 * mix.stream);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, H);
      ctx.stroke();
      for (let i = 0; i < 3; i += 1) {
        const t = (phase * 2 + i * 0.33) % 1;
        ctx.fillStyle = rgb(0.5 * mix.stream * (1 - t));
        ctx.beginPath();
        ctx.arc(px, (0.2 + i * 0.3) * H, 2 + t * 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function loop(now) {
    raf = requestAnimationFrame(loop);
    if (document.hidden) return;
    const dt = Math.min(48, now - last || 16);
    last = now;
    draw(dt);
  }

  function start() {
    if (running || reduced) return;
    running = true;
    last = performance.now();
    raf = requestAnimationFrame(loop);
  }

  function stop() {
    running = false;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
  }

  const onResize = () => {
    clearTimeout(resize._t);
    resize._t = setTimeout(resize, 140);
  };

  window.addEventListener("resize", onResize, { passive: true });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) stop();
    else start();
  });

  resize();

  return {
    setStage(name, accentHex) {
      if (MODES[name]) {
        stage = name;
        Object.assign(target, MODES[name]);
      }
      if (accentHex) accentTo = hexToRgb(accentHex);
      if (reduced) draw(0);
    },
    get stage() {
      return stage;
    },
    start,
    stop,
  };
}
