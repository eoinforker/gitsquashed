/** Where the soundtrack lives. Put an audio file here and the story plays it. */
export const TRACK = "/music/track.mp3";
/** No track ships with the site. Set this to true after adding one, and the story will play it. */
export const HAS_TRACK = false;

/**
 * The story's soundtrack: one audio file, looped, faded in and out. Browsers only let sound
 * start from a tap or key press, so `start` has to be called from one.
 */
export class Soundtrack {
  private audio: HTMLAudioElement | null = null;
  private fade = 0;
  /** Set when the file is missing or will not play, so the sound button can hide itself. */
  failed = false;

  constructor(private onFail?: () => void) {}

  get playing() {
    return !!this.audio && !this.audio.paused;
  }

  private ramp(to: number, then?: () => void) {
    const audio = this.audio;
    if (!audio) return;
    window.clearInterval(this.fade);
    this.fade = window.setInterval(() => {
      const next = audio.volume + (to > audio.volume ? 0.04 : -0.06);
      if ((to > audio.volume && next >= to) || (to <= audio.volume && next <= to)) {
        audio.volume = to;
        window.clearInterval(this.fade);
        then?.();
      } else {
        audio.volume = Math.max(0, Math.min(1, next));
      }
    }, 50);
  }

  start() {
    if (this.failed) return;
    if (!this.audio) {
      const audio = new Audio(TRACK);
      audio.loop = true;
      audio.volume = 0;
      audio.addEventListener("error", () => {
        this.failed = true;
        this.onFail?.();
      });
      this.audio = audio;
    }
    this.audio
      .play()
      .then(() => this.ramp(0.6))
      .catch(() => {
        /* not allowed yet: the next tap will try again */
      });
  }

  stop() {
    const audio = this.audio;
    if (!audio) return;
    this.ramp(0, () => audio.pause());
  }
}
