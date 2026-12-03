/**
 * Small sounds made on the spot: a soft tick while a number counts up, and a low note when it
 * lands. They only play once the visitor has turned sound on, and sit under any music.
 */
let ctx: AudioContext | null = null;
let on = false;

function blip(from: number, to: number, seconds: number, level: number, shape: OscillatorType) {
  if (!on || !ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(from, now);
  osc.frequency.exponentialRampToValueAtTime(to, now + seconds);
  gain.gain.setValueAtTime(level, now);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
  osc.connect(gain).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + seconds + 0.02);
}

export const sfx = {
  /** Call from a tap: browsers only allow sound to start from one. */
  enable(value: boolean) {
    on = value;
    if (!value) return;
    try {
      const Maker = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!ctx && Maker) ctx = new Maker();
      void ctx?.resume();
    } catch {
      on = false;
    }
  },
  /** One tick of a count-up; `progress` runs from 0 to 1 and lifts the pitch. */
  tick(progress: number) {
    blip(620 + progress * 700, 500 + progress * 600, 0.035, 0.03, "triangle");
  },
  /** The number has landed. */
  land() {
    blip(190, 70, 0.32, 0.16, "sine");
    blip(1240, 1180, 0.18, 0.025, "triangle");
  },
};
