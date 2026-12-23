/* ==========================================================================
   score.js — the sound is generated, not loaded.
   No audio files anywhere: every note is an oscillator or a noise buffer made
   at runtime from a score written here. Each stage has its own maqam, tempo and
   layer set, so moving down the page moves the music with it.
   ========================================================================== */

const SCALES = {
  hijaz: [0, 1, 4, 5, 7, 8, 11],
  bayati: [0, 2, 3, 5, 7, 8, 10],
  nahawand: [0, 2, 3, 5, 7, 8, 10],
  rast: [0, 2, 4, 5, 7, 9, 11],
};

/* root = MIDI note of the tonic; layers are target gains (0 to ~0.22) */
const STAGES = {
  input: {
    root: 50,
    scale: "hijaz",
    bpm: 58,
    gain: 0.72,
    pattern: "sparse",
    layers: { drone: 0.2, pad: 0.03, pluck: 0.1, arp: 0, bell: 0, kick: 0, shaker: 0 },
  },
  preprocess: {
    root: 50,
    scale: "hijaz",
    bpm: 84,
    gain: 1.0,
    pattern: "eighths",
    layers: { drone: 0.13, pad: 0.06, pluck: 0.12, arp: 0.04, bell: 0, kick: 0, shaker: 0.05 },
  },
  model: {
    root: 50,
    scale: "bayati",
    bpm: 96,
    gain: 1.25,
    pattern: "sixteenths",
    layers: { drone: 0.12, pad: 0.13, pluck: 0.08, arp: 0.11, bell: 0, kick: 0.02, shaker: 0.05 },
  },
  evaluation: {
    root: 48,
    scale: "nahawand",
    bpm: 72,
    gain: 1.45,
    pattern: "halftime",
    layers: { drone: 0.13, pad: 0.14, pluck: 0.06, arp: 0, bell: 0.11, kick: 0.06, shaker: 0.04 },
  },
  deploy: {
    root: 55,
    scale: "rast",
    bpm: 100,
    gain: 1.6,
    pattern: "groove",
    layers: { drone: 0.13, pad: 0.16, pluck: 0.09, arp: 0.11, bell: 0.06, kick: 0.1, shaker: 0.08 },
  },
};

const DEGREES = [0, 2, 4, 3, 5, 4, 2, 1];
const midiToHz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/* How deep into the page the reader is decides how much of the piece they hear.
   At the top it is a drone and the odd pluck; every layer below arrives at its
   own depth, so the music fills in as they go down rather than switching on. */
const smooth = (x) => x * x * (3 - 2 * x);
/* the whole mix lifts as the page goes down: light at the top, full at the end */
const masterFor = (d) => 0.58 + 0.30 * smooth(Math.min(1, Math.max(0, d)));
const stageGain = (name) => (STAGES[name] && STAGES[name].gain) || 1;
const GATES = { drone: 0, pad: 0, pluck: 0, arp: 0.12, bell: 0.42, kick: 0.28, shaker: 0.18 };

export function createScore() {
  let ctx = null;
  let master = null;
  let wet = null;
  let voices = null;
  let timer = 0;
  let nextTime = 0;
  let step = 0;
  let degree = 0;
  let stage = "input";
  let playing = false;
  let depth = 0;
  let airGain = null;
  let lastDepthAt = 0;
  let noiseBuffer = null;

  function makeNoise() {
    const len = Math.floor(ctx.sampleRate * 0.4);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    return buf;
  }

  function makeReverb() {
    const seconds = 2.6;
    const len = Math.floor(ctx.sampleRate * seconds);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch += 1) {
      const data = buf.getChannelData(ch);
      for (let i = 0; i < len; i += 1) {
        const t = i / len;
        data[i] = (Math.random() * 2 - 1) * Math.pow(1 - t, 2.6) * 0.6;
      }
    }
    const conv = ctx.createConvolver();
    conv.buffer = buf;
    return conv;
  }

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    noiseBuffer = makeNoise();

    master = ctx.createGain();
    master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 3;
    comp.attack.value = 0.01;
    comp.release.value = 0.25;
    master.connect(comp).connect(ctx.destination);

    const reverb = makeReverb();
    wet = ctx.createGain();
    wet.gain.value = 0.32;
    reverb.connect(wet).connect(master);

    // persistent voices: a drone and a pad that glide between stages
    const droneGain = ctx.createGain();
    droneGain.gain.value = 0;
    droneGain.connect(master);
    droneGain.connect(reverb);

    const droneSine = ctx.createOscillator();
    droneSine.type = "sine";
    const droneSaw = ctx.createOscillator();
    droneSaw.type = "sawtooth";
    const droneFilter = ctx.createBiquadFilter();
    droneFilter.type = "lowpass";
    droneFilter.frequency.value = 420;
    droneFilter.Q.value = 0.8;
    const droneSawGain = ctx.createGain();
    droneSawGain.gain.value = 0.18;
    droneSine.connect(droneFilter);
    droneSaw.connect(droneSawGain).connect(droneFilter);
    droneFilter.connect(droneGain);
    droneSine.start();
    droneSaw.start();

    const padGain = ctx.createGain();
    padGain.gain.value = 0;
    padGain.connect(master);
    padGain.connect(reverb);
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = "lowpass";
    padFilter.frequency.value = 900;
    padFilter.Q.value = 1.4;
    padFilter.connect(padGain);
    const padOscs = [0, 1, 2].map((i) => {
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.detune.value = (i - 1) * 7;
      const g = ctx.createGain();
      g.gain.value = 0.12;
      osc.connect(g).connect(padFilter);
      osc.start();
      return osc;
    });

    // a high shimmer that only appears once the reader is well down the page
    airGain = ctx.createGain();
    airGain.gain.value = 0;
    airGain.connect(master);
    airGain.connect(reverb);
    const airOscs = [0, 1].map((i) => {
      const osc = ctx.createOscillator();
      osc.type = "sine";
      osc.detune.value = i ? 6 : -6;
      const g = ctx.createGain();
      g.gain.value = 0.10;
      osc.connect(g).connect(airGain);
      osc.start();
      return osc;
    });

    voices = { droneGain, droneSine, droneSaw, droneFilter, padGain, padFilter, padOscs, airOscs };
    tuneStage(stage, 0.01);
  }

  function tuneStage(name, glide = 1.1) {
    const cfg = STAGES[name] || STAGES.input;
    if (!voices || !ctx) return;
    const now = ctx.currentTime;
    const scale = SCALES[cfg.scale];
    const root = cfg.root;
    const third = scale[2];
    const fifth = scale[4];

    voices.droneSine.frequency.setTargetAtTime(midiToHz(root - 12), now, glide * 0.4);
    voices.droneSaw.frequency.setTargetAtTime(midiToHz(root - 5), now, glide * 0.4);
    voices.droneFilter.frequency.setTargetAtTime(260 + cfg.bpm * 2.4, now, glide * 0.5);

    const padNotes = [root + third, root + fifth, root + 12];
    voices.padOscs.forEach((osc, i) => {
      osc.frequency.setTargetAtTime(midiToHz(padNotes[i]), now, glide * 0.5);
    });
    voices.padFilter.frequency.setTargetAtTime(700 + cfg.bpm * 3.2, now, glide * 0.5);

    const L = cfg.layers;
    voices.droneGain.gain.setTargetAtTime(L.drone, now, glide * 0.35);
    voices.padGain.gain.setTargetAtTime(L.pad, now, glide * 0.35);

    const air = Math.max(0, (depth - 0.5) / 0.5);
    voices.airOscs.forEach((osc, i) => {
      osc.frequency.setTargetAtTime(midiToHz(root + 24 + (i ? 7 : 0)), now, glide * 0.6);
    });
    if (airGain) airGain.gain.setTargetAtTime(0.028 * smooth(Math.min(1, air)), now, glide * 0.5);
  }

  /* called on scroll: glide the mix toward the new depth */
  function applyDepth(glide = 0.9) {
    if (!ctx || !voices) return;
    const now = ctx.currentTime;
    const cfg = STAGES[stage] || STAGES.input;
    const L = cfg.layers;
    const k = 0.26 + 0.74 * smooth(Math.min(1, Math.max(0, depth)));
    voices.droneGain.gain.setTargetAtTime(L.drone * (0.75 + 0.25 * k), now, glide * 0.5);
    voices.padGain.gain.setTargetAtTime(L.pad * k, now, glide * 0.5);
    voices.droneFilter.frequency.setTargetAtTime(240 + cfg.bpm * 2.2 + 420 * depth, now, glide * 0.6);
    voices.padFilter.frequency.setTargetAtTime(620 + cfg.bpm * 3.0 + 900 * depth, now, glide * 0.6);
    const air = Math.max(0, (depth - 0.5) / 0.5);
    if (airGain) airGain.gain.setTargetAtTime(0.028 * smooth(Math.min(1, air)), now, glide * 0.6);
    master.gain.setTargetAtTime(masterFor(depth) * stageGain(stage), now, glide * 0.6);
  }

  function env(node, when, peak, attack, decay) {
    const g = node.gain;
    g.setValueAtTime(0.0001, when);
    g.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + attack);
    g.exponentialRampToValueAtTime(0.0001, when + attack + decay);
  }

  function pluck(freq, when, peak, dur, type = "triangle") {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(9000, freq * 6), when);
    filter.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 1.6), when + dur * 0.8);
    filter.Q.value = 1.1;
    env(gain, when, peak, 0.006, dur);
    osc.connect(filter).connect(gain);
    gain.connect(master);
    gain.connect(wet);
    osc.start(when);
    osc.stop(when + dur + 0.08);
  }

  function bell(freq, when, peak) {
    const carrier = ctx.createOscillator();
    const mod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const gain = ctx.createGain();
    carrier.type = "sine";
    carrier.frequency.value = freq;
    mod.type = "sine";
    mod.frequency.value = freq * 2.01;
    modGain.gain.value = freq * 0.9;
    mod.connect(modGain).connect(carrier.frequency);
    env(gain, when, peak, 0.01, 1.7);
    carrier.connect(gain);
    gain.connect(master);
    gain.connect(wet);
    carrier.start(when);
    mod.start(when);
    carrier.stop(when + 1.9);
    mod.stop(when + 1.9);
  }

  function kick(when, peak) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(118, when);
    osc.frequency.exponentialRampToValueAtTime(46, when + 0.13);
    env(gain, when, peak, 0.006, 0.24);
    osc.connect(gain).connect(master);
    osc.start(when);
    osc.stop(when + 0.34);
  }

  function shaker(when, peak) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 6200;
    filter.Q.value = 1.6;
    const gain = ctx.createGain();
    env(gain, when, peak, 0.004, 0.09);
    src.connect(filter).connect(gain);
    gain.connect(master);
    gain.connect(wet);
    src.start(when);
    src.stop(when + 0.14);
  }

  function noteAt(deg, octave = 0) {
    const cfg = STAGES[stage] || STAGES.input;
    const scale = SCALES[cfg.scale];
    const i = ((deg % scale.length) + scale.length) % scale.length;
    const oct = Math.floor(deg / scale.length) + octave;
    return midiToHz(cfg.root + scale[i] + oct * 12);
  }

  function schedule(when, s) {
    const cfg = STAGES[stage] || STAGES.input;
    const k = 0.26 + 0.74 * smooth(Math.min(1, Math.max(0, depth)));
    const L = {};
    Object.keys(cfg.layers).forEach((name) => {
      const gate = GATES[name] == null ? 0 : GATES[name];
      L[name] = depth >= gate ? cfg.layers[name] * k : 0;
    });
    const beat = s % 16;

    switch (cfg.pattern) {
      case "sparse": {
        if (L.pluck && Math.random() < 0.09) {
          degree += 1 + Math.floor(Math.random() * 2);
          pluck(noteAt(degree, 1), when, L.pluck * (0.5 + Math.random() * 0.6), 1.4);
        }
        if (L.shaker && Math.random() < 0.04) shaker(when, L.shaker * 0.5);
        break;
      }
      case "eighths": {
        if (beat % 2 === 0 && L.pluck) {
          degree = DEGREES[(s / 2) % DEGREES.length] + (s % 32 < 16 ? 0 : 1);
          pluck(noteAt(degree, 1), when, L.pluck * (beat % 4 === 0 ? 1 : 0.6), 0.5);
        }
        if (beat % 4 === 2 && L.shaker) shaker(when, L.shaker);
        if (beat === 0 && L.arp) pluck(noteAt(0, 0), when, L.arp * 0.5, 0.9, "sine");
        break;
      }
      case "sixteenths": {
        if (L.arp) {
          degree = DEGREES[s % DEGREES.length] + (s % 32 < 16 ? 0 : 2);
          pluck(noteAt(degree, 1), when, L.arp * (beat % 4 === 0 ? 1 : 0.55), 0.34);
        }
        if (beat % 8 === 0 && L.pluck) pluck(noteAt(0, 0), when, L.pluck, 0.9, "sine");
        if (beat % 4 === 2 && L.shaker) shaker(when, L.shaker);
        break;
      }
      case "halftime": {
        if (beat === 0 && L.bell) bell(noteAt(0, 1), when, L.bell);
        if (beat === 8 && L.bell) bell(noteAt(4, 1), when, L.bell * 0.8);
        if (beat % 8 === 4 && L.kick) kick(when, L.kick);
        if (beat % 4 === 0 && L.pluck) pluck(noteAt(2, 0), when, L.pluck, 1.1, "sine");
        if (beat % 8 === 6 && L.shaker) shaker(when, L.shaker);
        break;
      }
      case "groove":
      default: {
        if ((beat === 0 || beat === 6 || beat === 10) && L.kick) kick(when, L.kick);
        if (beat % 2 === 1 && L.shaker) shaker(when, L.shaker * (beat % 4 === 1 ? 1 : 0.6));
        if (L.arp) {
          degree = DEGREES[s % DEGREES.length] + (s % 32 < 16 ? 0 : 2);
          pluck(noteAt(degree, 1), when, L.arp * (beat % 4 === 0 ? 1 : 0.6), 0.3);
        }
        if (beat === 0 && L.bell) bell(noteAt(0, 2), when, L.bell * 0.8);
        if (beat % 8 === 4 && L.pluck) pluck(noteAt(0, 0), when, L.pluck, 0.8, "sine");
        break;
      }
    }
  }

  function tick() {
    if (!ctx || !playing) return;
    const cfg = STAGES[stage] || STAGES.input;
    const sixteenth = 60 / cfg.bpm / 4;
    while (nextTime < ctx.currentTime + 0.18) {
      schedule(nextTime, step);
      nextTime += sixteenth;
      step = (step + 1) % 64;
    }
  }

  function start() {
    if (playing) return Promise.resolve(true);
    if (!ctx) build();
    const resume = ctx.state === "suspended" ? ctx.resume() : Promise.resolve();
    return resume.then(() => {
      playing = true;
      step = 0;
      nextTime = ctx.currentTime + 0.08;
      tuneStage(stage, 0.9);
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(masterFor(depth) * stageGain(stage), ctx.currentTime, 0.5);
      clearInterval(timer);
      timer = setInterval(tick, 40);
      tick();
      return true;
    });
  }

  function stop() {
    if (!playing) return;
    playing = false;
    clearInterval(timer);
    timer = 0;
    if (!ctx) return;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.16);
    const c = ctx;
    setTimeout(() => {
      if (!playing && c.state === "running") c.suspend();
    }, 700);
  }

  return {
    start,
    stop,
    get playing() {
      return playing;
    },
    setDepth(v) {
      const next = Math.max(0, Math.min(1, v));
      if (Math.abs(next - depth) < 0.004) return;
      depth = next;
      if (!ctx) return;
      const now = performance.now();
      if (now - lastDepthAt < 220) return;
      lastDepthAt = now;
      applyDepth(1.1);
    },
    setStage(name) {
      if (!STAGES[name] || name === stage) return;
      stage = name;
      if (!ctx) return;
      tuneStage(name, 2.4);
      if (playing) {
        // a soft marker that the movement changed
        const now = ctx.currentTime + 0.02;
        bell(noteAt(0, 1), now, 0.05);
      }
    },
    suspend() {
      if (playing && ctx && ctx.state === "running") ctx.suspend();
    },
    resume() {
      if (playing && ctx && ctx.state === "suspended") ctx.resume();
    },
  };
}
