import {
  match,
  clearBank,
  teach,
  parseProfile,
  targets,
} from "../templates.ts";
import { Chain } from "../core.ts";
import fs from "node:fs";
import assert from "node:assert/strict";
const a = parseProfile(JSON.parse(fs.readFileSync(process.argv[2])));
assert.throws(() =>
  parseProfile({ version: 1, records: [{ ...a[0], target: "unknown" }] }),
);
for (const target of targets) {
  const clips = [
    ...new Set(a.filter((r) => r.target === target).map((r) => r.clip)),
  ];
  if (clips.length < 2) continue;
  let correct = 0,
    all = 0,
    conf = 0,
    locked = 0,
    wrong = 0;
  for (const clip of clips) {
    clearBank();
    for (const r of a)
      if (r.clip !== clip && r.vector) teach(r.target, r.vector, r.hands);
    let chain = new Chain(),
      hit = false,
      other = false;
    for (const r of a.filter((r) => r.clip === clip)) {
      const prev = chain.last;
      const [n, s] = chain.update(
        r.t,
        r.vector ? match(r.vector, targets) : [],
        targets,
      );
      all++;
      if (n === target) {
        correct++;
        if (s >= 0.85) conf++;
      }
      if (prev !== chain.last) {
        if (n === target) hit = true;
        else other = true;
      }
    }
    if (hit) locked++;
    if (other) wrong++;
  }
  console.log({
    target,
    all,
    correct,
    conf,
    locked,
    wrong,
    clips: clips.length,
  });
}
