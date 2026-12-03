/**
 * The story's sound, all made on the spot: a quiet held chord that moves with the slides, and
 * small sounds on top of it for the things that happen. Nothing plays until the visitor has
 * turned sound on.
 */
let ctx: BaseAudioContext | null = null;
let out: GainNode | null = null;
let on = false;
let hiss: AudioBuffer | null = null;

const SEMI = Math.pow(2, 1 / 12);
const D = 146.83;
/** One chord per slide, as a root and whether its third is major. The title slide waits on A. */
const CHORDS: [root: number, major: boolean][] = [
  [D, true],
  [D, true],
  [D / Math.pow(SEMI, 7), true], // G
  [D / Math.pow(SEMI, 3), false], // B minor
  [D / Math.pow(SEMI, 7), true], // G
  [D / Math.pow(SEMI, 5), true], // A
  [D / Math.pow(SEMI, 3), false], // B minor
  [D / Math.pow(SEMI, 5), true], // A
  [D, true],
];

function wire(context: BaseAudioContext) {
  ctx = context;
  out = context.createGain();
  out.gain.value = 1.3;
  out.connect(context.destination);
  hiss = null;
  pad = null;
}

function noise(): AudioBuffer | null {
  if (!ctx) return null;
  if (!hiss) {
    hiss = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  return hiss;
}

/** A single pitched sound that slides from one note to another and dies away. */
function blip(from: number, to: number, seconds: number, level: number, shape: OscillatorType, wait = 0) {
  if (!on || !ctx || !out) return;
  const now = ctx.currentTime + wait;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(to, now + seconds);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(level, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(out);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

/** A breath of filtered noise whose colour slides from one pitch to another. */
function air(from: number, to: number, seconds: number, level: number, wait = 0, kind: BiquadFilterType = "bandpass") {
  const buffer = noise();
  if (!on || !ctx || !out || !buffer) return;
  const now = ctx.currentTime + wait;
  const source = ctx.createBufferSource();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();
  source.buffer = buffer;
  filter.type = kind;
  filter.Q.value = 0.9;
  filter.frequency.setValueAtTime(from, now);
  filter.frequency.exponentialRampToValueAtTime(to, now + seconds);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(level, now + seconds * 0.35);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  source.connect(filter).connect(gain).connect(out);
  source.start(now);
  source.stop(now + seconds + 0.02);
}

/** The held chord under the story: three soft voices through a slowly opening filter. */
let pad: { voices: OscillatorNode[]; gain: GainNode } | null = null;
const PAD_LEVEL = 0.014;
/** The held chord is off until it has been listened to and approved; the small sounds play regardless. */
let bed = false;

function notes(slide: number): number[] {
  const [root, major] = CHORDS[Math.max(0, Math.min(CHORDS.length - 1, slide))];
  return [root, root * 1.5, root * 2 * Math.pow(SEMI, major ? 4 : 3), root * 3];
}

function hold(slide: number, glide = 1.4) {
  if (!bed || !on || !ctx || !out) return;
  const now = ctx.currentTime;
  const target = notes(slide);
  if (!pad) {
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    filter.Q.value = 0.4;
    // the filter breathes, so the chord is never quite still
    const sway = ctx.createOscillator();
    const depth = ctx.createGain();
    sway.frequency.value = 0.11;
    depth.gain.value = 320;
    sway.connect(depth).connect(filter.frequency);
    sway.start(now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(PAD_LEVEL, now + 2.2);
    filter.connect(gain).connect(out);
    const levels = [0.9, 0.55, 0.42, 0.14];
    const voices = target.map((hz, i) => {
      const osc = ctx!.createOscillator();
      const level = ctx!.createGain();
      osc.type = i === 0 ? "sine" : "triangle";
      osc.frequency.value = hz;
      osc.detune.value = [-4, 5, -6, 7][i];
      level.gain.value = levels[i];
      osc.connect(level).connect(filter);
      osc.start(now);
      return osc;
    });
    pad = { voices: [...voices, sway], gain };
    return;
  }
  pad.voices.slice(0, target.length).forEach((osc, i) => {
    osc.frequency.cancelScheduledValues(now);
    osc.frequency.setTargetAtTime(target[i], now, glide / 4);
  });
}

function release() {
  if (!pad || !ctx) return;
  const now = ctx.currentTime;
  const { voices, gain } = pad;
  pad = null;
  gain.gain.cancelScheduledValues(now);
  gain.gain.setTargetAtTime(0.0001, now, 0.12);
  voices.forEach((osc) => osc.stop(now + 0.8));
}

export const sfx = {
  /** Call from a tap: browsers only allow sound to start from one. */
  enable(value: boolean) {
    if (!value) {
      release();
      on = false;
      return;
    }
    on = true;
    try {
      const Maker = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!ctx && Maker) wire(new Maker());
      if (ctx && "resume" in ctx) void (ctx as AudioContext).resume();
    } catch {
      on = false;
    }
  },
  /** Render into a given context instead of the speakers. Used to check the sound offline. */
  use(context: BaseAudioContext, withChord = false) {
    wire(context);
    on = true;
    bed = withChord;
  },
  /** Start the held chord, or move it to the chord for this slide. */
  chord(slide: number) {
    hold(slide);
  },
  /** A slide has turned. */
  turn() {
    air(500, 2600, 0.34, 0.24);
  },
  /** One tick of a count-up; `progress` runs from 0 to 1 and lifts the pitch. */
  tick(progress: number) {
    blip(620 + progress * 700, 500 + progress * 600, 0.035, 0.05, "triangle");
  },
  /** The number has landed. */
  land() {
    blip(190, 70, 0.32, 0.16, "sine");
    blip(1174.7, 1174.7, 0.5, 0.03, "triangle");
    blip(880, 880, 0.6, 0.02, "sine", 0.02);
  },
  /** A stamp has been pressed onto the page. */
  stamp() {
    blip(150, 52, 0.17, 0.2, "sine");
    air(2400, 900, 0.07, 0.07, 0, "highpass");
  },
  /** One of the three waiting dots before the title. */
  dot(step: number) {
    blip(587.3 * Math.pow(SEMI, step * 2), 587.3 * Math.pow(SEMI, step * 2), 0.14, 0.1, "triangle");
  },
  /** The title has arrived: the chord comes home and four notes climb over it. */
  title() {
    hold(0, 0.5);
    blip(110, 55, 0.5, 0.18, "sine");
    air(300, 5000, 0.5, 0.04);
    [587.3, 740, 880, 1174.7].forEach((hz, i) => {
      blip(hz, hz, 1.1, 0.05, "triangle", i * 0.075);
      blip(hz * 2, hz * 2, 0.7, 0.012, "sine", i * 0.075);
    });
  },
};
