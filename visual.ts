import * as ort from "onnxruntime-web/wasm";
import { targets } from "./templates";
export type Mode = "landmarks" | "guided" | "automatic";
export type Box = { x: number; y: number; w: number; h: number; score: number };
let encoder: ort.InferenceSession, locator: ort.InferenceSession;
ort.env.wasm.numThreads = 1;
ort.env.wasm.wasmPaths = {
  mjs: new URL("./assets/ort-wasm-simd-threaded.mjs", document.baseURI).href,
  wasm: new URL("./ort-wasm-simd-threaded.wasm", document.baseURI).href,
};
const work = document.createElement("canvas");
work.width = work.height = 224;
const ctx = work.getContext("2d", { willReadFrequently: true })!;
const source = document.createElement("canvas");
const src = source.getContext("2d")!;
export const visualBank: Record<string, number[][]> = {};
let classifier: { labels: string[]; weights: number[][]; bias: number[] };
export async function prepare(mode: Mode) {
  if (mode === "landmarks") return;
  if (!encoder)
    encoder = await ort.InferenceSession.create("./encode.onnx", {
      executionProviders: ["wasm"],
    });
  if (mode === "automatic" && !locator)
    locator = await ort.InferenceSession.create("./locate.onnx", {
      executionProviders: ["wasm"],
    });
  classifier = await fetch("./" + mode + ".json").then((r) => r.json());
}
function tensor(left = 0, top = 0, width = 1, height = 1) {
  const w = source.width,
    h = source.height;
  ctx.drawImage(
    source,
    left * w,
    top * h,
    width * w,
    height * h,
    0,
    0,
    224,
    224,
  );
  const rgba = ctx.getImageData(0, 0, 224, 224).data,
    n = 224 * 224;
  const x = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    x[i] = (rgba[i * 4] / 255 - 0.485) / 0.229;
    x[i + n] = (rgba[i * 4 + 1] / 255 - 0.456) / 0.224;
    x[i + 2 * n] = (rgba[i * 4 + 2] / 255 - 0.406) / 0.225;
  }
  return new ort.Tensor("float32", x, [1, 3, 224, 224]);
}
const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));
export async function capture(video: HTMLVideoElement, mode: Mode) {
  if (
    source.width !== video.videoWidth ||
    source.height !== video.videoHeight
  ) {
    source.width = video.videoWidth;
    source.height = video.videoHeight;
  }
  src.drawImage(video, 0, 0);
  let x = 0.5,
    y = 0.56,
    w = 0.46,
    h = 0.46,
    score = 1;
  if (mode === "automatic") {
    const z = (await locator.run({ image: tensor() })).regions
      .data as Float32Array;
    let k = 0;
    for (let i = 1; i < 196; i++) if (z[i] > z[k]) k = i;
    score = sigmoid(z[k]);
    if (score >= 0.35) {
      x = ((k % 14) + 0.5) / 14 + z[k + 196] / 5;
      y = (Math.floor(k / 14) + 0.5) / 14 + z[k + 392] / 5;
      w = sigmoid(z[k + 588]);
      h = sigmoid(z[k + 784]);
    }
  }
  const left = Math.max(0, Math.min(0.95, x - w * 0.61)),
    top = Math.max(0, Math.min(0.95, y - h * 0.61));
  const width = Math.max(0.04, Math.min(1, x + w * 0.61) - left),
    height = Math.max(0.04, Math.min(1, y + h * 0.61) - top);
  const box = { x: left, y: top, w: width, h: height, score };
  const a = (await encoder.run({ image: tensor(left, top, width, height) }))
    .embedding.data as Float32Array;
  const norm = Math.hypot(...a) || 1;
  return { box, embedding: Array.from(a, (v) => v / norm) };
}
export function ready() {
  return targets.every((s) => visualBank[s]?.length >= 5);
}
export function probabilities(x: number[], labels: string[]) {
  const dot = (r: number[]) => r.reduce((s, v, i) => s + v * x[i], 0);
  const personal = ready();
  const scores = labels.map((s) => {
    if (personal) return Math.max(...visualBank[s].map(dot));
    const i = classifier.labels.indexOf(s);
    return dot(classifier.weights[i]) + classifier.bias[i];
  });
  const best = Math.max(...scores);
  if (personal && best < 0.4) return labels.map((s) => +(s === "none"));
  const weights = scores.map((v) => Math.exp((v - best) * (personal ? 42 : 1)));
  const sum = weights.reduce((a, b) => a + b);
  return weights.map((v) => v / sum);
}
