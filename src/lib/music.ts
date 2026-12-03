import type { Stats } from "./stats";

/** A minor pentatonic, in semitones above the root. */
const SCALE = [0, 3, 5, 7, 10];
const ROOT = 220;
/** Seconds per step: eighth notes at 92 beats a minute. */
const STEP = 60 / 92 / 2;
/** The bass note under each bar, in scale steps. */
const BARS = [0, 0, 3, 2];

const pitch = (step: number, octave = 0) =>
  ROOT * Math.pow(2, octave + (SCALE[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12);

/**
 * The year as a piece of music. Each day is one note: busier days play higher, days off are
 * rests, and the weekday picks the octave. A slow pad sits underneath. Nothing is recorded;
 * it is all made in the browser from the calendar.
 */
export class YearSong {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer = 0;
  private next = 0;
  private step = 0;
  private notes: (number | null)[];

  constructor(stats: Stats) {
    const counts = stats.calendarData.map((d) => d.contributionCount);
    const sorted = counts.filter((c) => c > 0).sort((a, b) => a - b);
    const cut = (q: number) => sorted[Math.floor((sorted.length - 1) * q)] ?? 1;
    this.notes = stats.calendarData.map((d) => {
      const c = d.contributionCount;
      if (c === 0) return null;
      const level = c <= cut(0.25) ? 0 : c <= cut(0.5) ? 1 : c <= cut(0.8) ? 2 : c < cut(1) ? 3 : 4;
      return level + (d.weekday % 3 === 0 ? 5 : 0);
    });
    if (!this.notes.some((n) => n !== null)) this.notes = [0, null, 2, null, 1, null, 3, null];
  }

  get playing() {
    return this.ctx !== null;
  }

  /** Must be called from a tap or key press: browsers only let sound start that way. */
  start() {
    if (this.ctx) return;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0;
    master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 1.5);
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 2600;
    // a soft echo for room
    const echo = ctx.createDelay(1);
    echo.delayTime.value = STEP * 3;
    const feedback = ctx.createGain();
    feedback.gain.value = 0.32;
    master.connect(tone);
    tone.connect(ctx.destination);
    tone.connect(echo);
    echo.connect(feedback);
    feedback.connect(echo);
    echo.connect(ctx.destination);
    this.master = master;

    this.next = ctx.currentTime + 0.1;
    this.timer = window.setInterval(() => this.schedule(), 80);
  }

  stop() {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    window.clearInterval(this.timer);
    this.master.gain.cancelScheduledValues(ctx.currentTime);
    this.master.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    this.ctx = null;
    window.setTimeout(() => ctx.close(), 900);
  }

  private voice(type: OscillatorType, freq: number, at: number, length: number, level: number, attack: number) {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(level, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(gain);
    gain.connect(this.master!);
    osc.start(at);
    osc.stop(at + length + 0.05);
  }

  private schedule() {
    const ctx = this.ctx;
    if (!ctx) return;
    while (this.next < ctx.currentTime + 0.3) {
      const at = this.next;
      const bar = BARS[Math.floor(this.step / 16) % BARS.length];
      // the pad: a new chord every two bars' worth of steps
      if (this.step % 16 === 0) {
        for (const add of [0, 2, 4]) this.voice("sine", pitch(bar + add, -1), at, STEP * 17, 0.07, STEP * 4);
        this.voice("triangle", pitch(bar, -2), at, STEP * 17, 0.1, STEP * 2);
      }
      // the year: one day per step
      const note = this.notes[this.step % this.notes.length];
      if (note !== null) {
        this.voice("triangle", pitch(note + bar), at, STEP * 2.6, this.step % 4 === 0 ? 0.16 : 0.1, 0.008);
        this.voice("sine", pitch(note + bar, 1), at, STEP * 1.4, 0.04, 0.008);
      }
      this.step++;
      this.next += STEP;
    }
  }
}
