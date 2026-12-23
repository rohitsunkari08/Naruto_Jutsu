import { Chain, arts, predict, vector } from "./core.ts";
import assert from "node:assert/strict";
import fs from "node:fs";
const read = (p) => JSON.parse(fs.readFileSync(p));
const model = read("public/model.json");
let error = 0;
for (const [x, y] of read("research/parity.json"))
  predict(model, x).forEach(
    (p, i) => (error = Math.max(error, Math.abs(p - y[i]))),
  );
console.log("Maximum probability error", error);
assert(error < 1e-5);
for (const [hands, w, h, y] of read("research/features.json"))
  vector(hands, w, h).forEach((p, i) => assert(Math.abs(p - y[i]) < 1e-5));
for (const hold of [250, 300, 350, 500])
  for (const a of arts) {
    const c = new Chain();
    c.hold = hold;
    let t = 0,
      casts = [];
    for (const sign of a.combo) {
      for (let i = 0; i < 25; i++, t += 33) {
        const hit = c.update(
          t,
          model.labels.map((v) => +(v === sign)),
          model.labels,
        )[2];
        if (hit) casts.push(hit);
      }
    }
    assert.deepEqual(casts, [a]);
    assert(c.until > t);
    c.step(t, "snake");
    assert.equal(c.pending, "");
  }
let c = new Chain();
for (const [t, s] of [
  [0, "snake"],
  [250, ""],
  [300, "snake"],
  [450, "snake"],
])
  c.step(t, s);
assert.equal(c.seq.length, 0);
c.step(610, "snake");
c.step(1100, "snake");
c.step(1500, "snake");
assert.deepEqual(c.seq, ["snake"]);
c.step(1600, "dog");
c.step(1950, "dog");
assert.deepEqual(c.seq, ["dog"]);
c.step(5950, "");
assert.deepEqual(c.seq, []);
console.log(
  "Feature parity, 24 combo replays, release, cooldown, tracking loss, suffix and timeout passed",
);
for (const art of arts){
 const chain=new Chain()
 const hits=art.combo.map((s,i)=>chain.tap(500*i,s))
 assert.equal(hits[2],art)
 chain.tap(2500,'snake')
 assert.deepEqual(chain.seq,[])
 chain.tap(4500,'snake');chain.tap(8700,'horse')
 assert.deepEqual(chain.seq,[])
}
console.log('All six tap combos, cooldowns and timeout passed')

// Check drawing parameters at the beginning, peak and end of each effect.
const {paint, unlock, tone, quiet} = await import("./effects.ts")
function drawTrace(art, time, reduced, low, mask) {
  const trace = []
  let depth = 0
  const canvas = {width: 390, height: 844}
  const ctx = new Proxy({canvas}, {
    get(obj, key) {
      if (key in obj) return obj[key]
      return (...args) => {
        for (const arg of args) if (typeof arg === "number") assert(Number.isFinite(arg))
        if (key === "save") depth++
        if (key === "restore") assert(--depth >= 0)
        if (key === "ellipse") assert(args[2] >= 0 && args[3] >= 0)
        trace.push([key, ...args])
        if (key.startsWith("create")) return {addColorStop() {}}
      }
    },
  })
  paint(ctx, art, time, 195, 420, mask ? canvas : null, reduced, low)
  assert.equal(depth, 0)
  return trace
}
for (const art of arts) {
  for (const t of [0, .1, .5, .95, 1]) {
    for (const low of [true, false]) drawTrace(art, t, false, low, false)
  }
  assert.deepEqual(drawTrace(art,.25,true,false,false),drawTrace(art,.75,true,false,false))
}
assert(drawTrace(arts[3],.5,false,false,true).some(([op])=>op==="drawImage"))
console.log("Effect bounds, reduced motion and paper mask checks passed")

// A mute must cancel scheduled voices as well as those already playing.
const scheduled = new Set()
function audioNode(){
  const param={setValueAtTime(){},exponentialRampToValueAtTime(){}}
  return {
    gain:param,frequency:param,Q:{},connect(dest){return dest},
    start(){scheduled.add(this)},stop(time){if(time===undefined)scheduled.delete(this)},
  }
}
globalThis.AudioContext=class{
  currentTime=1
  sampleRate=8000
  async resume(){}
  createOscillator=audioNode
  createBufferSource=audioNode
  createGain=audioNode
  createBiquadFilter=audioNode
  createBuffer(_,size){return {getChannelData:()=>new Float32Array(size)}}
}
unlock()
for (const art of [...arts,undefined]) {
  tone(art)
  assert(scheduled.size>0)
  quiet()
  assert.equal(scheduled.size,0)
}
delete globalThis.AudioContext
console.log("Mute cancels current and scheduled sounds")
