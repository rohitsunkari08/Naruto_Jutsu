export const guide = {
  snake: "Interlace all fingers and fold them over the backs of your hands.",
  horse:
    "Meet your index fingertips in a peak. Interlock the remaining fingers outward.",
  tiger:
    "Clasp both hands. Extend your index and middle fingers together, pointing up.",
  ram: "Hold two fingers upright on one hand. Wrap the other hand across their base.",
  boar: "Curl your fingers downward and bring the backs of both hands together.",
  dog: "Make a fist and lay the other hand flat across it.",
};
export const arts = [
  ["Cinder Bloom", "snake horse tiger", "#ff854a", 392],
  ["Rain Loom", "ram boar dog", "#58ccff", 587],
  ["Storm Antlers", "dog snake ram", "#b0eaff", 147],
  ["Paper Double", "ram snake tiger", "#efe2ba", 294],
  ["Gale Lantern", "boar ram horse", "#85e6c7", 440],
  ["Root Gate", "tiger boar dog", "#d69c61", 98],
].map(([name, combo, color, sound], effect) => ({
  name: String(name),
  combo: String(combo).split(" "),
  color: String(color),
  effect,
  sound: Number(sound),
  cooldown: 3000,
}));
export type Art = (typeof arts)[number];
export type P = { x: number; y: number; z: number };
export function vector(h: P[][], w: number, b: number) {
  const a = h
    .map((hand) => hand.map((p) => [p.x * w, p.y * b, p.z * w]))
    .sort((u, v) => u[0][0] - v[0][0]);
  if (!a.length || a.length > 2 || a.some((x) => x.length !== 21)) return null;
  const c = a[0][0].map((x, i) => (x + a.at(-1)![0][i]) / 2);
  const pts = a.flat().map((p) => p.map((v, i) => v - c[i]));
  const scale = Math.max(...pts.map(([x, y]) => Math.hypot(x, y)));
  if (scale < 1e-8 || !pts.flat().every(Number.isFinite)) return null;
  return pts
    .flat()
    .map((x) => x / scale)
    .concat(a.length === 1 ? Array(63).fill(0) : []);
}
export type Model = {
  weights: number[][][];
  bias: number[][];
  labels: string[];
};
export function predict(m: Model, x: number[]) {
  m.weights.forEach((layer, i) => {
    x = layer.map((r, j) => r.reduce((s, v, k) => s + v * x[k], m.bias[i][j]));
    if (i < m.weights.length - 1) x = x.map((v) => Math.max(v, 0));
  });
  const high = Math.max(...x),
    e = x.map((v) => Math.exp(v - high)),
    total = e.reduce((a, b) => a + b);
  return e.map((v) => v / total);
}
export class Chain {
  seq: string[] = [];
  pending = "";
  blocked = "";
  since = 0;
  last = -Infinity;
  until = 0;
  progress = 0;
  hold = 300;
  history: { t: number; p: number[] }[] = [];
  update(t: number, p: number[], labels: string[]) {
    if (!p.length) {
      this.history = [];
      this.step(t, "");
      return ["lost", 0] as const;
    }
    this.history = this.history.filter((a) => t - a.t <= 100).concat({ t, p });
    const avg = p.map(
      (_, i) =>
        this.history.reduce((s, a) => s + a.p[i], 0) / this.history.length,
    );
    const score = Math.max(...avg),
      name = labels[avg.indexOf(score)];
    return [name, score, this.step(t, score >= 0.85 ? name : "")] as const;
  }
  step(t: number, s: string) {
    if (t - this.last >= 4000) this.seq = [];
    if (s && this.blocked !== s) this.blocked = "";
    if (!s || s === "none" || s === this.blocked || t < this.until) {
      this.pending = "";
      this.progress = 0;
      return;
    }
    if (this.pending !== s) {
      this.pending = s;
      this.since = t;
    }
    this.progress = Math.min(1, (t - this.since) / this.hold);
    if (this.progress < 1) return;
    return this.lock(t,s)
  }
  tap(t:number,s:string){
    if(t<this.until||!Object.hasOwn(guide,s))return
    if(t-this.last>=4000)this.seq=[]
    return this.lock(t,s)
  }
  private lock(t:number,s:string){
    this.pending = "";
    this.progress = 0;
    this.blocked = s;
    this.last = t;
    this.seq.push(s);
    while (
      this.seq.length &&
      !arts.some((a) => this.seq.every((v, i) => a.combo[i] === v))
    )
      this.seq.shift();
    const cast = arts.find((a) => a.combo.join() === this.seq.join());
    if (cast) {
      this.seq = [];
      this.until = t + cast.cooldown;
    }
    return cast;
  }
}
