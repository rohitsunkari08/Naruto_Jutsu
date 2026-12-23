import type { Art } from "./core";

let audio: AudioContext | undefined;
const voices = new Set<AudioScheduledSourceNode>();
export function unlock() {
  try {
    audio ??= new AudioContext();
    void audio.resume().catch(() => {});
  } catch {
    /* Browsers without Web Audio can still play silently. */
  }
}
export function quiet() {
  for (const voice of voices) voice.stop();
  voices.clear();
}

export function tone(art?: Art) {
  if (!audio) return;
  const ctx = audio,
    now = ctx.currentTime;
  function play(
    node: AudioScheduledSourceNode,
    output: AudioNode,
    delay: number,
    length: number,
    level: number,
    attack = 0.008,
  ) {
    const start = now + delay,
      gain = ctx.createGain();
    gain.gain.setValueAtTime(0.00001, start);
    gain.gain.exponentialRampToValueAtTime(level, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.00001, start + length);
    output.connect(gain).connect(ctx.destination);
    node.onended = () => {
      voices.delete(node);
      node.disconnect();
      output.disconnect();
      gain.disconnect();
    };
    voices.add(node);
    node.start(start);
    node.stop(start + length + 0.01);
  }
  function note(
    delay: number,
    length: number,
    from: number,
    to: number,
    level: number,
    type: OscillatorType = "sine",
  ) {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(from, now + delay);
    osc.frequency.exponentialRampToValueAtTime(to, now + delay + length * 0.65);
    play(osc, osc, delay, length, level);
  }
  function rush(
    delay: number,
    length: number,
    from: number,
    to: number,
    level: number,
    attack = 0.02,
  ) {
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter();
    const buf = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * 0.28),
      ctx.sampleRate,
    );
    const samples = buf.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = 2 * Math.random() - 1;
    src.buffer = buf;
    src.loop = true;
    src.connect(filter);
    filter.type = "bandpass";
    filter.Q.value = 0.72;
    filter.frequency.setValueAtTime(from, now + delay);
    filter.frequency.exponentialRampToValueAtTime(
      to,
      now + delay + length * 0.8,
    );
    play(src, filter, delay, length, level, attack);
  }
  if (!art) {
    note(0, 0.12, 900, 360, 0.092);
    note(0.015, 0.08, 1440, 1120, 0.035);
    return;
  }
  const f = art.sound;
  switch (art.effect) {
    case 0:
      rush(0, 1.6, 260, 3100, 0.37, 0.21);
      note(0.18, 0.84, f / 2, 55, 0.16);
      for (let i = 0; i < 8; i++)
        rush(0.28 + i * 0.115, 0.085, 3400, 1100, 0.12, 0.003);
      break;
    case 1:
      rush(0, 2.35, 2200, 700, 0.17, 0.32);
      for (let i = 0; i < 10; i++) {
        const pitch = f * [1, 1.5, 2, 1.25][i % 4];
        note(i * 0.146, 0.58, pitch, pitch * 1.38, 0.059);
      }
      break;
    case 2:
      for (const t of [0, 0.08, 0.28, 0.55])
        rush(t, 0.18, 5000, 210, 0.33, 0.002);
      note(0.12, 1.6, f, 39, 0.18, "triangle");
      rush(0.22, 1.95, 180, 65, 0.47, 0.11);
      break;
    case 3:
      for (let i = 0; i < 8; i++)
        rush(i * 0.16, 0.31, 1100 + 130 * i, 6200, 0.13, 0.064);
      note(0, 0.46, f, f * 2, 0.04);
      break;
    case 4:
      rush(0, 2.24, 430, 1800, 0.19, 0.45);
      for (const [i, m] of [1, 1.5, 2, 3.01].entries())
        note(0.32 + i * 0.17, 1.4, f * m, f * m * 0.997, 0.065);
      break;
    case 5:
      rush(0, 1.3, 140, 640, 0.3, 0.14);
      for (const t of [0.11, 0.35, 0.66]) {
        note(t, 0.62, f * 1.7, f * 0.6, 0.16, "triangle");
        rush(t, 0.21, 530, 110, 0.36);
      }
      note(0.72, 1.4, f * 0.82, f * 0.48, 0.13);
  }
}
