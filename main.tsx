import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/yuji-syuku/latin-400.css";
import "@fontsource/zen-kaku-gothic-new/latin-500.css";
import "@fontsource/zen-kaku-gothic-new/latin-700.css";
import "./style.css";
import { Landscape } from "./Landscape";
import { arts, guide, type Art } from "./core";
import {
  Engine,
  method,
  selectMode,
  visualBank,
  type Mode,
  restore,
  resetSamples,
  initial,
  load,
  calibration,
  records,
  exportData,
} from "./engine";
import { unlock } from "./effects";
const paths = [
  "M20 4Q35 19 20 35Q5 19 20 4ZM5 17Q23 17 20 35Q37 32 35 14Q28 14 24 18",
  "M4 14Q12 6 20 14T36 14M4 21Q12 13 20 21T36 21M4 28Q12 20 20 28T36 28",
  "M23 3L9 23H19L16 37L31 16H21ZM12 7L6 15M29 33L35 25",
  "M7 11L25 5L32 28L14 35ZM12 14L32 9L35 31L18 34Z",
  "M10 11Q20 3 30 11Q37 21 30 29Q20 37 10 29Q3 19 10 11ZM13 10H27M13 30H27M20 30V37M20 10V4",
  "M4 8Q20 12 36 8M8 16H32M13 10L11 34M27 10L29 34M20 10V16",
];
function Seal({ i = 0 }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      width="36"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path d={paths[i]} />
    </svg>
  );
}
function read() {
  try {
    return JSON.parse(localStorage.getItem("discoveries") || "[]") as number[];
  } catch {
    return [];
  }
}
function save(v: number[]) {
  try {
    localStorage.setItem("discoveries", JSON.stringify(v));
  } catch {}
}
function App() {
  const [page, go] = useState("home"),
    [progress, set] = useState(100),
    [attempt, retryLoad] = useState(0),
    [found, discover] = useState(read),
    [art, choose] = useState<Art>();
  const [choice, chooseMode] = useState<Mode>(method);
  const [mute, silence] = useState(false);
  const exit = () => go(page === "preview" ? "scroll" : "home");
  function enter(target: "play" | "practice") {
    set(0)
    go(target)
  }
  useEffect(() => {
    if (page !== "play" && page !== "practice") return
    let active = true
    load(value => { if (active) set(value) }, page === "play").catch(err => {
      if (active) { console.error(err); set(-1) }
    })
    return () => { active = false }
  }, [page, attempt])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") exit();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [page]);
  if ((page === "practice" || page === "play") && progress < 100)
    return (
      <main className="loader">
        {progress < 0 ? (
          <>
            <h2>Model loading failed</h2>
            <p>Check your connection or choose another recognition mode.</p>
            <button onClick={() => { set(0); retryLoad(n => n + 1) }}>Try again</button>
            <button onClick={() => { unlock(); go("tap") }}>Play without camera</button>
          </>
        ) : (
          <>
            <svg viewBox="0 0 100 100" width="100">
              <circle
                cx="50"
                cy="50"
                r="44"
                pathLength="100"
                fill="none"
                stroke="#b3352b"
                strokeWidth="6"
                strokeDasharray={progress + " 100"}
              />
            </svg>
            <span role="status">Loading models · {progress}%</span>
            <p>
              An original ninja fan experience. Your camera video never leaves
              your device.
            </p>
          </>
        )}
        <button onClick={exit}>← Home</button>
      </main>
    );
  return (
    <main>
      <Landscape />
      {["home", "scroll", "credits"].includes(page) ? (
        <div className={"sheet " + page} key={page}>
          <header>
            <button className="brand" onClick={() => go("home")}>
              <span>
                <Seal i={5} />
              </span>
              Sealcraft
            </button>
            <nav>
              {page === "home" ? (
                <>
                  <button onClick={() => go("scroll")}>Jutsu scroll</button>
                  <button onClick={() => go("credits")}>Credits</button>
                </>
              ) : (
                <button onClick={exit}>← Home</button>
              )}
            </nav>
          </header>
          {page === "home" ? (
            <>
              <article>
                <h1>
                  The night
                  <br />
                  dojo<span>.</span>
                </h1>
                <p>
                  Form three hand signs to cast a jutsu.
                  <br />
                  Discover six techniques under the moon.
                </p>
                <div className="row">
                  <button
                    className="primary"
                    onClick={() => {
                      unlock();
                      enter("play");
                    }}
                  >
                    Enter the dojo <b>→</b>
                  </button>
                  <button
                    className="link"
                    onClick={() => {
                      unlock();
                      enter("practice");
                    }}
                  >
                    Practice
                  </button>
                </div>
                <button className="link" onClick={()=>{unlock();go("tap")}}>Play without camera →</button>
                <label className="mode">
                  Recognition{" "}
                  <select
                    value={choice}
                    onChange={(e) => {
                      const m = e.target.value as Mode;
                      if (
                        m !== method &&
                        records.length &&
                        !confirm(
                          "Changing modes clears this tab’s samples. Export first if you want to keep them.",
                        )
                      )
                        return;
                      selectMode(m);
                      chooseMode(m);
                    }}
                  >
                    <option value="landmarks">Landmarks</option>
                    <option value="guided">Guided crop</option>
                    <option value="automatic">Auto crop</option>
                  </select>
                </label>
                <small>
                  {choice !== "landmarks" && (
                    <>
                      Optional calibration is available in Practice.
                      <br />
                    </>
                  )}
                  Camera video stays on this device.
                  <br />
                  On a phone, prop it up so both hands are free.
                </small>
              </article>
              <footer>
                <button onClick={() => go("scroll")}>
                  View all techniques ↗︎
                </button>
                <span>{found.length} / 6 discovered</span>
              </footer>
            </>
          ) : page === "scroll" ? (
            <section>
              <h2>Jutsu scroll</h2>
              <p>
                Hold each sign for a third of a second. Change pose before
                repeating. Preview any technique without a camera.
              </p>
              {arts.map((a) => (
                <div className="tech" key={a.name}>
                  <span style={{ color: a.color }}>
                    <Seal i={a.effect} />
                  </span>
                  <div>
                    <h3>
                      {a.name}
                      {found.includes(a.effect) ? " ✓" : ""}
                    </h3>
                    <small>{a.combo.join("  →  ")}</small>
                  </div>
                  <button
                    onClick={() => {
                      unlock();
                      choose(a);
                      go("preview");
                    }}
                    aria-label={"Preview " + a.name}
                  >
                    Preview ↗︎
                  </button>
                </div>
              ))}
              <h3>Hand signs</h3>
              {Object.entries(guide).map(([s, v]) => (
                <p key={s}>
                  <b>{s}</b> · {v}
                </p>
              ))}
              <button
                className="link"
                onClick={() => {
                  save([]);
                  discover([]);
                }}
              >
                Reset discoveries
              </button>
            </section>
          ) : (
            <section>
              <h2>Credits</h2>
              <p>
                Original procedural artwork and synthesized audio created for
                Sealcraft.
              </p>
              <p>
                Training images from{" "}
                <a href="https://universe.roboflow.com/vgu-aeaes/naruto-hand-sign/dataset/3">
                  vgu · Naruto Hand Sign v3
                </a>
                , licensed under{" "}
                <a href="https://creativecommons.org/licenses/by/4.0/">
                  CC BY 4.0
                </a>
                . Selected, grouped and converted to landmarks for experimental
                classification.
              </p>
              <p>
                Google MediaPipe Hand Landmarker and Selfie Segmenter. Three.js,
                React and Vite. Yuji Syuku and Zen Kaku Gothic New via
                Fontsource.
              </p>
              <p>
                Only discoveries are saved automatically. Practice samples stay
                in memory until you clear them or reload. Exporting saves
                landmarks or image features locally. Image mode uses MobileNetV3
                Small and ONNX Runtime Web.
              </p>
            </section>
          )}
        </div>
      ) : (
        <Studio
          key={page}
          preview={page === "preview" ? art : undefined}
          manual={page==="tap"} practice={page === "practice"}
          exit={exit}
          mute={mute}
          silence={silence}
          discover={(a) =>
            discover((old) => {
              const next = [...new Set([...old, a.effect])];
              save(next);
              return next;
            })
          }
        />
      )}
    </main>
  );
}
function Studio({manual,
  practice,
  preview,
  exit,
  discover,
  mute,
  silence,
}: {
  manual:boolean;practice: boolean;
  preview?: Art;
  exit: () => void;
  discover: (a: Art) => void;
  mute: boolean;
  silence: (v: boolean) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    gl = useRef<HTMLCanvasElement>(null),
    engine = useRef<Engine | null>(null);
  const [s, set] = useState(initial),
    [error, fail] = useState(""),
    [target, aim] = useState("snake"),
    [lines, show] = useState(practice || method === "guided"),
    [key, retry] = useState(0);
  useEffect(() => {
    const e = (engine.current = new Engine(canvas.current!, gl.current!));
    e.manual=manual;e.practice = practice;
    e.mute = mute;
    e.overlay = lines;
    function stop(message: string) {
      e.stop();
      fail(message);
    }
    e.run(set, stop, discover, preview).catch((err) => {
      if (!e.gone)
        stop(
          err.name === "NotAllowedError"
            ? "Camera blocked. Allow camera access in site settings."
            : err.name === "NotFoundError"
              ? "No camera found. Connect a camera."
              : err.name === "NotReadableError"
                ? "Close other apps using your camera."
                : err.message,
        );
    });
    const hide = () => e.stop();
    window.addEventListener("pagehide", hide);
    return () => {
      window.removeEventListener("pagehide", hide);
      e.stop();
    };
  }, [key]);
  const picker = useRef<HTMLInputElement>(null);
  const [busy, markBusy] = useState(false);
  const current = s.prompt || target;
  async function openProfile(file: File) {
    const e = engine.current!;
    markBusy(true);
    try {
      const n = await restore(file);
      e.result = n + " samples restored. Choose Test all to check fresh poses.";
    } catch {
      e.result =
        "Could not load profile. Choose the same mode as your export. Older landmark files need Landmarks mode.";
    } finally {
      markBusy(false);
    }
  }
  function record(mode: string) {
    const start = performance.now() + 1500;
    engine.current!.record = { target, mode, start, stop: start + 3000 };
  }
  return (
    <div className={practice ? "studio learn" : "studio"}>
      <canvas ref={canvas} />
      <canvas ref={gl} hidden />
      <header>
        <button onClick={exit}>← {preview ? "Scroll" : "Exit"}</button>
        {!preview && !manual && (
          <button
            aria-pressed={lines}
            onClick={() => {
              engine.current!.overlay = !lines;
              show(!lines);
            }}
          >
            {method === "landmarks" ? "Landmarks" : "Box"}{" "}
            {lines ? "on" : "off"}
          </button>
        )}
        <button
          onClick={() => {
            unlock();
            engine.current!.mute = !mute;
            silence(!mute);
          }}
        >
          {mute ? "Unmute" : "Mute"}
        </button>
        {!preview && !error && !manual && (
          <button onClick={() => engine.current!.snapshot()}>Save photo</button>
        )}
      </header>
      {error ? (
        <div className="panel" role="alert">
          {error}
          <button
            className="primary"
            onClick={() => {
              fail("");
              retry(key + 1);
            }}
          >
            Try again
          </button>
        </div>
      ) : preview ? (
        <div className="panel">
          <h2>{preview.name}</h2>
          <p>{preview.combo.join(" → ")}</p>
          <button onClick={() => retry(key + 1)}>Replay ↻</button>
        </div>
      ) : (
        <>
          {!manual&&<div className="metrics">
            {method === "landmarks"
              ? s.count + " hands"
              : method === "guided"
                ? "Guided crop"
                : "Auto crop"}{" "}
            · {s.fps} fps · {s.ms} ms
          </div>}
          {practice && method === "landmarks" && <div className="frame" />}
          <div className="panel">
            <strong aria-live="polite">
              {manual?(s.cast||"Tap three signs"):s.sample ? s.stage+" · "+current : s.cast ||
                (!s.name
                  ? method === "landmarks"
                    ? "Waiting for camera…"
                    : "Starting visual model…"
                  : !s.count && method === "landmarks"
                    ? "Bring your hands into view"
                    : s.name + " · " + Math.round(s.score * 100) + "%")}
            </strong>
            {!practice ? (
              <>
                {!manual&&<progress aria-label="Sign hold" value={s.progress} max="1" />}
                <div className="slots">
                  {[0, 1, 2].map((i) => (
                    <span key={i}>{s.slots[i] || "◇"}</span>
                  ))}
                </div>
                <small>
                  {s.remaining
                    ? "Cooling down · " + (s.remaining / 1000).toFixed(1) + "s"
                    : s.slots.length ? arts.filter(a=>s.slots.every((value,i)=>value===a.combo[i])).map(a=>a.name+" → "+a.combo[s.slots.length]).join("  ·  ") : "Try Snake → Horse → Tiger"}
                </small>
                {manual&&<div className="tapgrid">{Object.keys(guide).map(sign=><button disabled={s.remaining>0} key={sign} onClick={()=>{unlock();engine.current?.tap(sign)}}>{sign}</button>)}</div>}
              </>
            ) : (
              <>
                <div className="row">
                  <select
                    aria-label="Target sign"
                    disabled={!!s.sample}
                    value={current}
                    onChange={(e) => aim(e.target.value)}
                  >
                    {[...Object.keys(guide), "none"].map((k) => (
                      <option key={k}>{k}</option>
                    ))}
                  </select>
                  <span>
                    {s.sample ||
                      "Taught " +
                        s.ready +
                        "/7 · " +
                        ((method === "landmarks" ? calibration : visualBank)[
                          current
                        ]?.length || 0) +
                        " frames"}
                  </span>
                </div>
                <small>
                  {guide[current as keyof typeof guide] ||
                    "Relax your hands and move between poses."}
                </small>
                <input
                  hidden
                  type="file"
                  accept=".json,application/json"
                  ref={picker}
                  onChange={(ev) => {
                    const file = ev.target.files?.[0];
                    ev.target.value = "";
                    if (file) void openProfile(file);
                  }}
                />
                <div className="row">
                  {s.sample ? (
                    <>
                      <b
                        aria-live="polite"
                        style={{
                          textTransform: "capitalize",
                          color: "#4fb3e8",
                        }}
                      >
                        {current}
                      </b>
                      <button onClick={() => engine.current!.cancel()}>
                        Stop
                      </button>
                    </>
                  ) : (
                    <>
                      {method!=="landmarks"&&s.ready<7&&<button style={{background:"#b3352b"}} disabled={busy||!s.name} onClick={()=>engine.current!.testAll("teach",true)}>Teach &amp; test</button>}
                      {!records.length && (
                        <button
                          disabled={busy}
                          onClick={() => picker.current?.click()}
                        >
                          Import profile
                        </button>
                      )}
                      {method !== "landmarks" && s.ready < 7 && (
                        <button
                          disabled={busy}
                          onClick={() => engine.current!.testAll("teach")}
                        >
                          Teach all
                        </button>
                      )}
                      {s.ready === 7 && (
                        <button
                          style={{ background: "#b3352b" }}
                          onClick={() => engine.current!.testAll()}
                        >
                          Test all
                        </button>
                      )}
                      <button disabled={busy} onClick={() => record("teach")}>
                        Teach 3s
                      </button>
                      <button disabled={busy} onClick={() => record("test")}>
                        Test 3s
                      </button>
                      {!!records.length && (
                        <>
                          <button onClick={exportData}>Export</button>
                          <button
                            onClick={() => {
                              if (
                                confirm(
                                  "Clear all Teach and Test samples from this tab?",
                                )
                              ) {
                                resetSamples();
                                engine.current!.result = "";
                              }
                            }}
                          >
                            Clear
                          </button>
                        </>
                      )}
                    </>
                  )}
                </div>
                <small>
                  {s.sample
                    ? "Keep your hands inside the guide. Change pose during the countdown."
                    : s.result ||
                      "Choose Teach & test in a crop mode for two rounds. Exports contain features, never camera images."}
                </small>
              </>
            )}
          </div>
        </>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
