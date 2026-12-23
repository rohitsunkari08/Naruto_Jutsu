import { vector, guide } from "./core.ts";
export const targets = [...Object.keys(guide), "none"];
export const calibration: Record<string, number[][]> = {};
const projected: Record<string, number[][]> = {};
export function clearBank() {
  for (const map of [calibration, projected])
    for (const key of Object.keys(map)) delete map[key];
}
export function teach(target: string, x: number[], hands: number) {
  (calibration[target] ??= []).push(x);
  if (hands === 2)
    for (const offset of [0, 63]) {
      const hand = Array.from({ length: 21 }, (_, j) => {
        const i = offset + j * 3;
        return { x: x[i], y: x[i + 1], z: x[i + 2] };
      });
      const one = vector([hand], 1, 1);
      if (one) (projected[target] ??= []).push(one);
    }
}
export function parseProfile(data: any) {
  if (
    data?.version !== 1 ||
    !Array.isArray(data.records) ||
    data.records.length > 15000
  )
    throw Error("Select a Sealcraft JSON export.");
  const rows = data.records
    .filter((r: any) => r?.mode === "teach")
    .map((r: any) => {
      if (
        !targets.includes(r.target) ||
        ![0, 1, 2].includes(r.hands) ||
        ![r.clip, r.t, r.ms, r.fps, r.confidence].every(Number.isFinite) ||
        typeof r.guess !== "string" ||
        r.guess.length > 30
      )
        throw Error("Invalid Teach record.");
      const v = r.vector;
      if (
        r.hands === 0
          ? v !== null
          : !Array.isArray(v) ||
            v.length !== 126 ||
            !v.every((n: any) => Number.isFinite(n) && Math.abs(n) < 100)
      )
        throw Error("Invalid landmark vector.");
      return {
        mode: "teach",
        clip: r.clip,
        target: r.target,
        t: r.t,
        ms: r.ms,
        fps: r.fps,
        confidence: r.confidence,
        guess: r.guess,
        personal: r.personal === true,
        hands: r.hands,
        vector: v,
      };
    });
  if (!rows.length) throw Error("No Teach clips found.");
  return rows;
}
export function match(x: number[], labels: string[]) {
  const single = x.slice(63).every((v) => v === 0);
  const distances = labels.map((label) => {
    let best = Infinity;
    function scan(bank: number[][]) {
      for (const r of bank) {
        let d = 0;
        for (let i = 0; i < 126 && d < best; i++) d += (x[i] - r[i]) ** 2;
        if (d < best) best = d;
      }
    }
    scan(calibration[label]);
    if (single && projected[label]) scan(projected[label]);
    return best;
  });
  const best = Math.min(...distances);
  if (best > 1.4) return labels.map((s) => +(s === "none"));
  const weights = distances.map((d) => Math.exp((best - d) * 14)),
    total = weights.reduce((a, b) => a + b);
  return weights.map((v) => v / total);
}
