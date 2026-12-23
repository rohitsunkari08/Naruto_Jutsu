# Sealcraft • Free play

## Start on Windows

Extract the entire ZIP. Double-click Start-Windows.bat with Python 3.10+ installed, or run python launch.py in this folder. The launcher opens the local website and serves only dist on 127.0.0.1. Leave the window open. Stop with Ctrl+C. No npm installation is needed to play. Double-clicking index.html directly will fail because browsers restrict model loading from local files.

Open Jutsu scroll → Preview for any of the six visual effects without a camera. Paper Double uses fragments for this preview. During play it uses a segmented snapshot if available. Audio is synthesized. The mute button also works before entering play by opening a preview and muting it.

## Play immediately

Select Enter the dojo for camera play. Practice and calibration are optional. The recognition model is experimental. After a sign locks, look below the slots for possible next signs. The app pauses classification during the three-second cast cooldown so the live feed and effects can use that processing time. The crop or hand anchor stays at its last position during the effect.

Choose Play without camera to use six on-screen buttons instead. Tap Snake, Horse and Tiger to cast Cinder Bloom. Try the other recipes from the Jutsu scroll. Tap play uses the same four-second sequence timeout and three-second cooldown. It leaves camera discoveries unchanged. Paper Double uses paper fragments in this mode.

## Try the combined-hand model

1. Guided crop is selected by default. Choose Practice. Keep both hands together inside the blue box. Move the camera if your fingertips or wrists are cut off. No separate left and right hands need to be detected.
2. Choose Teach & test. Follow the large target name through seven teaching prompts. For none, relax your hands and move them out of the box. The app begins a separate test round automatically. Allow 77 seconds for both rounds and stay on this tab.
3. During the Test round, form each pose again. Make fresh poses, with small changes of position. Export to save both teaching and testing features locally. Exit and choose Enter the dojo in the same tab. Try Snake → Horse → Tiger.
4. For a moving box, save your current export before switching to Auto crop on Home. Repeat teaching and testing for this mode. Its blue box follows a learned region, switching to an orange guide for a low locator score. It can drift to faces or clothing. The Box toggle only hides the drawing.
5. For a future session, select the same mode and import its JSON. The previous landmark-only JSON works in Landmarks mode. It has no image content to convert. Visual profiles contain private numerical image features and timing, never raw photos. The camera runs locally.

Both visual modes are experiments. The generic model is weak on several signs. Use personal teaching before trying combos. No physical webcam performance claim is made. See research/VISUAL.md for the benchmark. The application still loads MediaPipe for the existing mode and person segmentation. Visual sign classification runs independently of hand landmarks.

## Reuse a previous landmark export

Select Landmarks on Home, then open Practice. Click Import profile and choose the JSON export from your previous session. The app reads Teach clips only. It restores the original normalized landmarks and reconstructs single-hand templates locally. It ignores any old Test clips. The ZIP contains no personal calibration or camera footage.

Once the counter reaches 7/7, press Test all. Follow the blue sign name, which is the requested pose. The large title names the requested pose during recording. You have 2.5 seconds to prepare each pose, followed by 3 seconds to hold it. For none, move your hands casually without forming a sign. Leave the tab visible throughout. After seven prompts, choose Export. A complete run takes about 39 seconds. The new file includes Teach and fresh Test rows. Clear or reload removes all unsaved samples.

To replay repeated signs with each clip held out from the template bank, use Node 24 and run node research/check-profile.mjs your-export.json. Results describe repeated Teach clips only. A lock requires the same pose at 85% confidence for 300 ms. No frame from the held-out clip is added to the bank.

## Manual teaching in Landmarks mode

1. Choose Practice. Allow camera access. Keep wrists and fingers visible against an uncluttered background. Prop up your phone. The dotted guide is a positioning hint.
2. Select Snake. Click Teach 3s, use the 1.5 second countdown to form the sign, then hold it while moving slightly. Repeat for Horse, Tiger, Ram, Boar and Dog. Choose none and show relaxed hands and transitions. Keep hands visible for none. If a class has fewer than five detected frames, repeat it. Multiple takes add samples.
3. At 7/7 the app automatically switches from the experimental MLP to a nearest-example classifier. It stays active after Exit in this tab. Clear or reload resets the calibration. If detections flicker, try an extra take with a small change in wrist angle. Large changes in lighting, pose or camera placement may require reteaching.
4. For a useful check, drop your hands, change position, then repeat each pose with Test 3s. This does not teach the model. The result counts confident frame matches including tracking misses in the denominator. Confidence is a score, not measured accuracy.
5. Exit and choose Enter the dojo. Try Snake → Horse → Tiger. Hold each pose steadily until a slot fills. A confident change of pose releases a lock. A 4 second pause clears the sequence. A cast triggers a 3 second cooldown. Use Save photo during a cast for a local JPEG.
6. To share measurements, use Export in Practice. The JSON contains normalized hand coordinates, pose labels, predictions, camera timing and confidence. No images, video or sound are included. Treat hand data as personal. You can keep it local and run python research/score.py your-export.json for a summary. Clear removes in-memory samples, including test data. Local discoveries persist separately until reset in the scroll.

For an independent test, use a fresh tab and Test before any teaching. Repeat with several people and on both devices. Check each sign, wrist crossings, idle movement, false casts and complete sequences separately. Record at least 10 minutes of ordinary movement for accidental cast checks. Results from adjacent frames can look deceptively good.

## Source and build

Node 22.18+ or 24. Run npm ci, npm test and npm run build. Use npm run dev for development. The compiled dist folder is ready for a static host serving WASM with application/wasm. Publish only dist after validation. For a phone use HTTPS, since a LAN HTTP address cannot request the camera. No server receives video. Front camera support depends on the device and browser.

core.ts contains technique definitions, normalization, inference and the sequence state machine. engine.ts owns camera, capture and calibration. effects.ts draws the six effects with canvas, optional Three.js particles and Web Audio. See research/REPORT.md for the experiment and limitations. The project specification is included.

## Attribution

vgu, Naruto Hand Sign v3, https://universe.roboflow.com/vgu-aeaes/naruto-hand-sign/dataset/3 under https://creativecommons.org/licenses/by/4.0/. Images were sampled, grouped, cropped for comparisons and converted to normalized landmarks. The six other signs provide proxy negatives. Source photos are excluded.

Google MediaPipe Tasks Vision, hand_landmarker float16 v1 and selfie_segmenter float16. Original art and procedural audio. React, Three.js, Yuji Syuku and Zen Kaku Gothic New. See dist/notices. Model sources are https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task and https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_segmenter/float16/latest/selfie_segmenter.tflite.

## Scoring test clips

With Node 24, run node research/test-clips.mjs path-to-export.json. The report includes latest and pooled results, counts tracking losses as errors, and replays the 300 ms lock rule separately on each recorded test. It cannot infer complete casts or what happened between prompts.
