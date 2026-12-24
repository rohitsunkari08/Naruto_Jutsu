# Playing Sealcraft

Select Enter the dojo for camera play. Practice and calibration are optional. The recognition model is experimental. After a sign locks, look below the slots for possible next signs. The app pauses classification during the three-second cast cooldown so the live feed and effects can use that processing time. The crop or hand anchor stays at its last position during the effect.

Choose Play without camera to use six on-screen buttons instead. Tap Snake, Horse and Tiger to cast Cinder Bloom. Try the other recipes from the Jutsu scroll. Tap play uses the same four-second sequence timeout and three-second cooldown. It leaves camera discoveries unchanged. Paper Double uses paper fragments in this mode.

## Try the combined-hand model

1. Guided crop is selected by default. Choose Practice. Keep both hands together inside the blue box. Move the camera if your fingertips or wrists are cut off. No separate left and right hands need to be detected.
2. Choose Teach & test. Follow the large target name through seven teaching prompts. For none, relax your hands and move them out of the box. The app begins a separate test round automatically. Allow 77 seconds for both rounds and stay on this tab.
3. During the Test round, form each pose again. Make fresh poses, with small changes of position. Export to save both teaching and testing features locally. Exit and choose Enter the dojo in the same tab. Try Snake → Horse → Tiger.
4. For a moving box, save your current export before switching to Auto crop on Home. Repeat teaching and testing for this mode. Its blue box follows a learned region, switching to an orange guide for a low locator score. It can drift to faces or clothing. The Box toggle only hides the drawing.
5. For a future session, select the same mode and import its JSON. The previous landmark-only JSON works in Landmarks mode. It has no image content to convert. Visual profiles contain private numerical image features and timing, never raw photos. The camera runs locally.

Both visual modes are experiments. The generic model is weak on several signs. Use personal teaching before trying combos. No physical webcam performance claim is made. See ../research/VISUAL.md for the benchmark. Tap play and previews skip model downloads. Practice loads only the selected recognizer. Camera play additionally loads the person segmenter for Paper Double. If model setup fails, retry, return home or switch to tap play.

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
