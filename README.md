# Sealcraft

Cast six original ninja techniques by forming three hand signs in front of your camera or tapping the signs on screen. Sealcraft runs locally in a browser using React, TypeScript, Three.js, MediaPipe and ONNX Runtime Web.

**Status** · Working alpha. Camera recognition is experimental, particularly when fingers overlap. Tap play works without camera permission or calibration.

## Run locally

Install [Node.js 24](https://nodejs.org/) with npm. From the repository root, run

```sh
npm ci
npm run dev
```

Open the local address Vite prints. On Windows you can instead double-click **Start-Windows.bat** after installing Node. The launcher installs dependencies on first use and opens the app on localhost. Stop it with Ctrl+C.

No API keys, environment variables, Python installation or training dataset are needed to play. The first dependency installation requires an internet connection. Use localhost or HTTPS for camera access.

## First cast

Select **Play without camera** and tap **Snake → Horse → Tiger** to cast Cinder Bloom. For camera play, choose **Enter the dojo** and keep both hands inside the guide. Practice lets you teach personal examples. See the [play guide](docs/PLAYING.md) for calibration and exports.

| Technique | Hand signs, in order |
| --- | --- |
| Cinder Bloom | Snake → Horse → Tiger |
| Rain Loom | Ram → Boar → Dog |
| Storm Antlers | Dog → Snake → Ram |
| Paper Double | Ram → Snake → Tiger |
| Gale Lantern | Boar → Ram → Horse |
| Root Gate | Tiger → Boar → Dog |

## Development and release

| Command | Purpose |
| --- | --- |
| `npm test` | Check feature parity, gesture timing, tap input and combos |
| `npm run typecheck` | Check TypeScript without creating a build |
| `npm run build` | Type-check and create the static site in `dist/` |
| `node scripts/check-build.mjs` | Check the production models and browser runtimes |
| `npm run preview` | Serve the last production build locally |

Deploy only the contents of `dist/` to a static HTTPS host that serves WebAssembly as `application/wasm`. The optional `python launch.py` launcher serves a previously built site on localhost. Running it directly from a fresh clone requires a build first.

The npm scripts copy MediaPipe and ONNX runtime files from the locked dependencies before development and production builds. Git tracks the inference models in `public/`. Keep those files when cloning or packaging the source.

## Project map

| Files | Responsibility |
| --- | --- |
| `main.tsx`, `Landscape.tsx`, `style.css` | Screens, navigation and artwork |
| `core.ts`, `templates.ts` | Techniques, timing, landmark features and matching |
| `engine.ts`, `visual.ts` | Camera loop, calibration and image inference |
| `effects.ts` | Effects and synthesized audio |
| `public/` | Models, classifier weights and third-party notices |
| `research/` | Optional Python experiments, benchmark data and test fixtures |

Read the [project specification](jutsu-app-spec.md), [landmark results](research/REPORT.md) and [visual benchmark](research/VISUAL.md). For changes, see [Contributing](CONTRIBUTING.md).

## Privacy and attribution

Camera frames are processed on the device. Discoveries persist locally. Exports can contain personal landmark coordinates or image features. Keep exports, screenshots and recordings outside Git. The included benchmark tables come from the public research dataset.

Training data comes from [vgu’s Naruto Hand Sign v3](https://universe.roboflow.com/vgu-aeaes/naruto-hand-sign/dataset/3), licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Images were sampled, grouped, cropped and converted to features. Source photos are excluded.

Model sources include Google MediaPipe [Hand Landmarker](https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task) and [Selfie Segmenter](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite), and [MobileNetV3 Small](https://download.pytorch.org/models/mobilenet_v3_small-047dcff4.pth). Fonts are Yuji Syuku and Zen Kaku Gothic New. See [third-party notices](public/notices/).
