import {
  prepare,
  capture,
  probabilities,
  visualBank,
  ready,
  type Mode,
  type Box,
} from "./visual";
export { visualBank, type Mode };
export let method: Mode = "guided";
export function selectMode(next: Mode) {
  if (next !== method) {
    resetSamples();
    method = next;
  }
}
import {
  calibration,
  clearBank,
  match,
  teach,
  parseProfile,
  targets,
} from "./templates";
export { calibration };
import {
  HandLandmarker,
  FilesetResolver,
  ImageSegmenter,
} from "@mediapipe/tasks-vision";
import { Chain, vector, predict, type Art, type Model, type P } from "./core";
import { sparks, paint, tone, quiet } from "./effects";
let hands: HandLandmarker, person: ImageSegmenter, model: Model;
// Serialize setup when someone exits a loading screen and changes modes.
let pending = Promise.resolve()
export function load(progress: (n: number) => void, play: boolean) {
  const selected = method
  const task = pending.then(async () => {
    progress(10)
    if (selected === "landmarks") {
      if (!hands) {
        const files = await FilesetResolver.forVisionTasks("./wasm")
        const response = await fetch("./model.json")
        if (!response.ok) throw Error("Landmark weights unavailable")
        model = await response.json()
        progress(30)
        hands = await HandLandmarker.createFromOptions(files, {
          baseOptions: { modelAssetPath: "./hand_landmarker.task" },
          runningMode: "VIDEO", numHands: 2, minHandDetectionConfidence: .4,
        })
      }
    } else {
      await prepare(selected)
    }
    progress(80)
    if (play && !person) {
      try {
        const files = await FilesetResolver.forVisionTasks("./wasm")
        person = await ImageSegmenter.createFromOptions(files, {
          baseOptions: { modelAssetPath: "./person.tflite" },
          runningMode: "VIDEO", outputConfidenceMasks: true, outputCategoryMask: false,
        })
      } catch {
        console.warn("Segmentation unavailable. Using paper fragments.")
      }
    }
    progress(100)
  })
  pending = task.catch(() => {})
  return task
}
type Row = {
  clip: number;
  personal: boolean;
  target: string;
  mode: string;
  t: number;
  vector: number[] | null;
  hands: number;
  guess: string;
  confidence: number;
  ms: number;
  fps: number;
};
export const records: Row[] = [];
export function resetSamples() {
  clearBank();
  for (const key of Object.keys(visualBank)) delete visualBank[key];
  records.length = 0;
}
export async function restore(file: File) {
  if (file.size > 50000000) throw Error("File too large.");
  const data = JSON.parse(await file.text());
  if (method !== "landmarks") {
    if (
      data.version !== 2 ||
      method !== data.method ||
      records.length ||
      !Array.isArray(data.records) ||
      data.records.length > 10000
    )
      throw Error("Profile mismatch");
    const rows: Row[] = data.records.filter((r: Row) => r.mode === "teach");
    if (
      !rows.length ||
      rows.some(
        (r) =>
          !targets.includes(r.target) ||
          !Number.isFinite(r.clip) ||
          !Array.isArray(r.vector) ||
          r.vector.length !== 576 ||
          r.vector.some((v) => !Number.isFinite(v)) ||
          Math.abs(Math.hypot(...r.vector) - 1) > 0.01,
      )
    )
      throw Error("Invalid embedding");
    for (const r of rows) {
      records.push({ ...r, clip: -Math.abs(r.clip) - 1 });
      (visualBank[r.target] ??= []).push(r.vector!);
    }
    return rows.length;
  }
  const rows: Row[] = parseProfile(data);
  if (records.length)
    throw Error("Export and clear existing samples before importing.");
  for (const r of rows) {
    records.push({ ...r, clip: -Math.abs(r.clip) - 1 });
    if (r.vector) teach(r.target, r.vector, r.hands);
  }
  return rows.filter((r) => r.vector).length;
}
function classify(x: number[]) {
  return model.labels.every((s) => calibration[s]?.length >= 5)
    ? match(x, model.labels)
    : predict(model, x);
}
export function download(url: string, name: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
}
export function exportData() {
  const url = URL.createObjectURL(
    new Blob(
      [
        JSON.stringify({
          version: method === "landmarks" ? 1 : 2,
          method,
          records,
        }),
      ],
      {
        type: "application/json",
      },
    ),
  );
  download(url, "Sealcraft-" + method+"-" + Date.now() + ".json");
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
export const initial = {
  name: "",
  score: 0,
  count: 0,
  slots: [] as string[],
  progress: 0,
  fps: 0,
  ms: 0,
  remaining: 0,
  cast: "",
  sample: "",
  stage: "",
  prompt: "",
  ready: 0,
  result: "",
};
export class Engine {
  video = document.createElement("video");
  chain = new Chain();
  active?: Art;
  start = 0;
  mask: HTMLCanvasElement | null = null;
  stream?: MediaStream;
  raf = 0;
  gone = false;
  private muted = false;
  get mute() {
    return this.muted;
  }
  set mute(value: boolean) {
    this.muted = value;
    if (value) quiet();
  }
  overlay = false;
  practice = false;
  manual=false
  tap(sign:string){
    const t=performance.now()
    if(!this.manual||this.gone||t<this.chain.until)return
    const cast=this.chain.tap(t,sign)
    if(cast)this.trigger(cast,t)
    else if(!this.mute)tone()
  }
  result = "";
  queue: string[] = [];
  guided = false;
  combined=false
  roundStart=0
  cancel() {
    this.combined=false
    this.record = undefined;
    this.queue = [];
    this.guided = false;
    this.result = "Stopped. Completed samples remain in this tab.";
  }
  lesson = "test";
  testAll(mode = "test", combined=false) {
    this.combined=combined
    this.roundStart=records.length
    this.lesson = mode;
    this.queue = [...targets];
    this.guided = true;
    this.advance();
  }
  advance() {
    const target = this.queue.shift();
    if (!target) {
      if(this.combined&&this.lesson==="teach"&&ready()){
        this.testAll("test",true)
        return
      }
      this.combined=false
      this.guided = false;
      this.result =
        this.lesson === "teach"
          ? "Teaching finished. Check 7/7, then choose Test all."
          : "Test finished. Choose Export to save your results.";
      if(this.lesson==="test"){
        const batch=records.slice(this.roundStart).filter(r=>r.mode==="test")
        const hits=batch.filter(r=>r.guess===r.target).length
        this.result=batch.length? "Test finished · "+hits+"/"+batch.length+" frames matched ("+Math.round(100*hits/batch.length)+"%). Choose Export.":"No frames captured. Retry Test all."
      }
      return;
    }
    const start = performance.now() + 2500;
    this.record = { target, mode: this.lesson, start, stop: start + 3000 };
  }
  record?: { target: string; mode: string; start: number; stop: number };
  canvas: HTMLCanvasElement;
  fx: ReturnType<typeof sparks>;
  gl: HTMLCanvasElement;
  constructor(canvas: HTMLCanvasElement, gl: HTMLCanvasElement) {
    this.canvas = canvas;
    this.gl = gl;
    this.fx = sparks(gl);
  }
  stop() {
    quiet();
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.stream?.getTracks().forEach((t) => t.stop());
    this.video.srcObject = null;
    this.fx.dispose();
  }
  snapshot() {
    const out = document.createElement("canvas");
    out.width = this.canvas.width;
    out.height = this.canvas.height;
    const c = out.getContext("2d")!;
    c.drawImage(this.canvas, 0, 0);
    if (!this.gl.hidden) c.drawImage(this.gl, 0, 0);
    download(
      out.toDataURL("image/jpeg", 0.94),
      "Sealcraft-" + method+"-" + Date.now() + ".jpg",
    );
  }
  trigger(a: Art, t: number) {
    this.active = a;
    this.start = t;
    this.mask = null;
    if (!this.mute) tone(a);
  }
  async run(
    update: (s: typeof initial) => void,
    fail: (s: string) => void,
    discover: (a: Art) => void,
    preview?: Art,
  ) {
    const video = this.video,
      canvas = this.canvas,
      gl = this.gl,
      c = canvas.getContext("2d")!;
    const visual = method !== "landmarks";
    const labels = visual || preview || this.manual ? targets : model.labels;
    let region: Box | undefined;
    if (!preview&&!this.manual) {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error("Use HTTPS or localhost in a browser with camera access.");
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 960 },
          height: { ideal: 720 },
        },
        audio: false,
      });
      if (this.gone) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      this.stream = stream;
      stream.getVideoTracks()[0].onended = () => {
        if (!this.gone)
          fail("Camera disconnected. Reconnect it and try again.");
      };
      video.muted = true;
      video.playsInline = true;
      video.srcObject = stream;
      await video.play();
      if (this.gone) return;
    } else if(preview)this.trigger(preview, performance.now());
    const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let low = navigator.hardwareConcurrency <= 4,
      last = -1,
      prev = 0,
      report = 0,
      frames = 0,
      fps = 0,
      ms = 0,
      clock = performance.now(),
      points: P[][] = [],
      name = "",
      score = 0;
    const frame = async () => {
      if (this.gone) return;
      const t = performance.now();
      if (document.hidden) {
        this.chain = new Chain();
        if (this.record) this.cancel();
        this.raf = requestAnimationFrame(frame);
        return;
      }
      const rect = canvas.getBoundingClientRect(),
        ratio = Math.min(
          low ? 1 : 1.5,
          devicePixelRatio,
          1440 / Math.max(rect.width, rect.height),
        );
      const w = Math.max(1, Math.round(rect.width * ratio)),
        h = Math.max(1, Math.round(rect.height * ratio));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      } else c.clearRect(0, 0, w, h);
      const vw = video.videoWidth || w,
        vh = video.videoHeight || h,
        scale = this.practice
          ? Math.min(w / vw, h / vh)
          : Math.max(w / vw, h / vh),
        dw = vw * scale,
        dh = vh * scale,
        dx = (w - dw) / 2,
        dy = (h - dh) / 2;
      const px = (p: P) => w - dx - p.x * dw,
        py = (p: P) => dy + p.y * dh;
      if (!preview && video.readyState >= 2) {
        c.save();
        c.translate(w, 0);
        c.scale(-1, 1);
        if (this.active?.effect === 5 && !reduce && t - this.start < 650)
          c.translate(4 * Math.sin(t), 3 * Math.cos(t * 0.3));
        c.drawImage(video, dx, dy, dw, dh);
        c.restore();
        if ((this.practice||t>=this.chain.until) && video.currentTime !== last && t - prev > 32) {
          if (t - prev > 450) this.chain.update(t, [], labels);
          prev = t;
          last = video.currentTime;
          let x: number[] | null;
          if (visual) {
            const res = await capture(video, method);
            if (this.gone) return;
            region = res.box;
            x = res.embedding;
          } else {
            points = hands.detectForVideo(video, t).landmarks;
            x = vector(points, vw, vh);
          }
          const p = x
            ? visual
              ? probabilities(x, labels)
              : classify(x)
            : [];
          const ch = this.chain,
            old = ch.last;
          const [n, s, a] = ch.update(t, p, labels);
          name = n;
          score = s;
          if (!this.practice && old !== ch.last && !this.mute && !a) tone();
          if (a && !this.practice) {
            this.trigger(a, t);
            discover(a);
          }
          ms = performance.now() - t;
          if (this.record && t >= this.record.start) {
            const { target, mode, start, stop } = this.record;
            if (t <= stop) {
              records.push({
                clip: start,
                personal: visual
                  ? ready()
                  : labels.every((s) => calibration[s]?.length >= 5),
                target,
                mode,
                t: t - start,
                vector: x,
                hands: visual ? -1 : points.length,
                guess: name,
                confidence: s,
                ms,
                fps,
              });
              if (mode === "teach" && x) {
                if (visual) (visualBank[target] ??= []).push(x);
                else teach(target, x, points.length);
              }
            } else {
              const batch = records.filter((r) => r.clip === start);
              const n = batch.filter((r) => r.vector).length;
              this.result =
                mode === "teach"
                  ? n >= 5
                    ? "Added " + n + " samples for " + target
                    : "Too few detections. Try again."
                  : batch.filter(
                      (r) => r.guess === target && r.confidence >= 0.85,
                    ).length +
                    " / " +
                    batch.length +
                    " confident matches for " +
                    target +
                    " · " +
                    (batch.length - n) +
                    " missed";
              this.record = undefined;
              if (this.guided) this.advance();
            }
          }
        }
        if (!this.active && this.overlay && region) {
          c.strokeStyle = region.score < 0.35 ? "#ffa366" : "#4fb3e8";
          c.lineWidth = 3;
          c.strokeRect(
            w - dx - (region.x + region.w) * dw,
            dy + region.y * dh,
            region.w * dw,
            region.h * dh,
          );
        }
        if (!this.active && this.overlay)
          for (const hand of points) {
            c.strokeStyle = "#4fb3e8";
            c.fillStyle = "#fff3bf";
            c.lineWidth = 2;
            for (const { start, end } of HandLandmarker.HAND_CONNECTIONS) {
              c.beginPath();
              c.moveTo(px(hand[start]), py(hand[start]));
              c.lineTo(px(hand[end]), py(hand[end]));
              c.stroke();
            }
            for (const p of hand) {
              c.beginPath();
              c.arc(px(p), py(p), 3, 0, 7);
              c.fill();
            }
          }
      }
      gl.hidden = true;
      if (this.active) {
        const a = this.active,
          u = Math.min(1, (t - this.start) / 2500);
        const palms = points.map((hand) => hand[9]);
        const x = palms.length
          ? palms.reduce((v, p) => v + px(p), 0) / palms.length
          : region
            ? w - dx - (region.x + region.w / 2) * dw
            : w / 2;
        const y = palms.length
          ? palms.reduce((v, p) => v + py(p), 0) / palms.length
          : region
            ? dy + (region.y + region.h / 2) * dh
            : h * 0.54;
        if (
          !this.manual && a.effect === 3 &&
          !this.mask &&
          person &&
          !preview &&
          video.readyState >= 2
        ) {
          try {
            person.segmentForVideo(video, t, (res) => {
              const m = res.confidenceMasks![0],
                arr = m.getAsFloat32Array(),
                tmp = document.createElement("canvas");
              tmp.width = m.width;
              tmp.height = m.height;
              const ctx = tmp.getContext("2d")!,
                im = ctx.createImageData(tmp.width, tmp.height);
              for (let i = 0; i < arr.length; i++)
                im.data.set([246, 229, 190, arr[i] > 0.55 ? 230 : 0], 4 * i);
              ctx.putImageData(im, 0, 0);
              this.mask = document.createElement("canvas");
              this.mask.width = w;
              this.mask.height = h;
              const mc = this.mask.getContext("2d")!;
              mc.translate(w, 0);
              mc.scale(-1, 1);
              mc.drawImage(tmp, dx, dy, dw, dh);
            });
          } catch {
            console.warn("Using paper fragments");
          }
        }
        paint(c, a, u, x, y, this.mask, reduce, low);
        if (!reduce) {
          gl.hidden = false;
          this.fx.draw(w, h, x, y, u, a.color, low);
        }
        if (u >= 1) this.active = undefined;
      }
      frames++;
      if (t - clock >= 1000) {
        fps = Math.round((frames * 1000) / (t - clock));
        frames = 0;
        clock = t;
        if (fps < 25) low = true;
      }
      if (t - report > 70) {
        if(t-this.chain.last>=4000)this.chain.seq=[]
        report = t;
        const rec = this.record;
        update({
          result: this.result,
          name,
          score,
          count: points.length,
          slots: [...this.chain.seq],
          progress: this.chain.progress,
          fps,
          ms: Math.round(ms),
          remaining: Math.max(0, this.chain.until - t),
          cast: this.active?.name || "",
          ready: labels.filter(
            (s) => (visual ? visualBank : calibration)[s]?.length >= 5,
          ).length,
          stage: rec ? (rec.mode==="teach"?"Teach":"Test")+(this.guided?" · "+(7-this.queue.length)+"/7":"") : "",
          prompt: rec?.target || "",
          sample: rec
            ? t < rec.start
              ? "Get ready · " + Math.ceil((rec.start - t) / 1000) + "s"
              : "Recording " +
                Math.max(0, (rec.stop - t) / 1000).toFixed(1) +
                "s"
            : "",
        });
      }
      if (!preview || this.active) this.raf = requestAnimationFrame(safe);
    };
    const safe = () => {
      try {
        void frame().catch((err) => {
          if (!this.gone) {
            console.error(err);
            fail("Tracking stopped. Retry or select Landmarks on Home.");
          }
        });
      } catch (e) {
        console.error(e);
        fail("Tracking stopped. Reload the dojo to try again.");
      }
    };
    safe();
  }
}
