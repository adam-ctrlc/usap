/** Tiny synthesized UI sounds (Web Audio), so we ship no audio files. */

let ctx: AudioContext | null = null;

function audio() {
  if (typeof window === "undefined") return null;
  ctx ??= new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, duration: number, gain = 0.08, type: OscillatorType = "sine") {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + start;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + duration + 0.02);
}

export const sounds = {
  /** Two rising notes: you've been matched. */
  match() {
    tone(660, 0, 0.18);
    tone(990, 0.12, 0.28);
  },
  /** Three quick taps: the stranger nudged you. */
  nudge() {
    tone(784, 0, 0.08, 0.07, "triangle");
    tone(784, 0.11, 0.08, 0.07, "triangle");
    tone(1047, 0.22, 0.16, 0.06, "sine");
  },
  /** Soft pop: a new message from the stranger. */
  message() {
    tone(880, 0, 0.09, 0.06, "triangle");
    tone(1320, 0.03, 0.07, 0.03, "sine");
  },
};
