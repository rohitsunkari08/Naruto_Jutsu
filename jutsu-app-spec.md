# Ninja hand-sign app: build spec

## Instructions for the agent
- Build in the order under "Build order". Stop after each phase and report results.
- Follow this spec. If you see a better option, ask before changing anything.
- Keep replies short. Do not report something as working unless you ran it.

## Goal
A public, non-commercial web app for mobile and desktop. The user makes hand signs at the camera; a three-sign combo casts a jutsu whose effect plays over the live feed. Free play is the default. Optional practice and discovery are local, with no account or online leaderboard.

## Originality
Ninja theme with original jutsu names, visuals, icons and sounds. Do not copy characters, logos, signature techniques, art or audio from any franchise.

## Stack
- App: Vite, React, TypeScript, Three.js (proposed defaults)
- Tracking: MediaPipe Hand Landmarker (JS), 2 hands, in the browser
- Training: Python, OpenCV, MediaPipe
- No backend. Camera frames never leave the device.

## Signs and jutsus
Start with tiger, snake, ram, boar, dog and horse. Audit bird, monkey, dragon, hare, ox and rat too. Keep the six combos below until measurements justify changes.

| Combo | Jutsu | Effect | Anchor |
|---|---|---|---|
| snake, horse, tiger | Cinder Bloom | Fire petals burst open | hands |
| ram, boar, dog | Rain Loom | Water threads weave a net | full screen |
| dog, snake, ram | Storm Antlers | Lightning branches upward | hands |
| ram, snake, tiger | Paper Double | Your outline peels into paper copies (needs person segmentation) | body |
| boar, ram, horse | Gale Lantern | Wind gathers into a glowing lantern | between palms |
| tiger, boar, dog | Root Gate | A wooden gate grows around you, screen shakes | full screen |

Keep jutsus in one config file (name, combo, effect, sound) so they are easy to swap.

## Data and model
Data: https://universe.roboflow.com/vgu-aeaes/naruto-hand-sign (CC BY 4.0, credit the uploader), YOLOv8 export. Remove anime frames. Use `extract_landmarks.py` to make `landmarks.csv`.

- Audit all 12 classes. Log missing labels, malformed boxes, duplicates, mixed classes, and zero, one or two tracked hands. Compare full frames with padded YOLO crops. Train on full frames by default. Never assume annotated boxes are available at runtime.
- Review photos locally before training. Remove anime and mislabels. Collect relaxed poses and transitions as none. If training six signs, also map the six unused signs to none. A missing hand detection is distinct from an actual negative pose.
- Keep all copies of an original in one partition. Prefer anonymous person IDs, then recording IDs, then source names. Inspect near duplicates before splitting. Reserve unseen people for final testing and select thresholds only on validation clips.
- Baseline features are 126 values in the unmirrored frame. Multiply x and z by width and y by height. Sort by wrist x, subtract mean wrist xyz, divide all coordinates by maximum xy distance from that origin and pad the second hand with zeros if absent. Skip zero hands. Test Python and TypeScript parity within 1e-5.
- Compare strict two-hand and permissive tracking on held clips. Stress-test wrist crossings. Compare training with swapped hand blocks and averaging both orderings at inference. Test finger angles, tip distances and palm orientation separately against the baseline.
- Train a small MLP and compare a random forest on identical groups. Export the chosen MLP weights, activation, scaling, feature version and label order to JSON for TypeScript. If tracking fails, test a lightweight MobileNetV3 image classifier, then a hybrid if measurements warrant the extra cost.
- Target per-sign recall and macro F1 of at least 90% on held-out users, including missed detections as failures. Report confusion, hand count distribution, sample sizes and per-device latency. Below target, propose more data or sign changes.
- Aim for at least 85% correct complete casts, less than one accidental cast per ten minutes of ordinary movement, p95 inference under 50 ms and 30 rendered fps. Measure each separately on phone and laptop.

## Casting logic
Starting values, to be tuned:
- Smooth probabilities over 100 ms. Start at 0.85 for 300 ms, compare 250, 350 and 500 ms. Show hold progress. Reset pending holds on lost tracking.
- The same sign cannot lock again until the hands change pose.
- After each lock retain the longest suffix that starts a valid combo. Clear after 4 s without a new lock.
- A complete combo casts once. Use a configurable cooldown per effect, initially 3 s. Require release before rearming.

## Screens
1. Loading: an ink circle that tracks real model loading. Text: "An original ninja fan experience. Your camera video never leaves your device."
2. Home: "Enter the dojo" button and a camera permission note.
3. Dojo: full-screen mirrored camera, transparent Three.js layer on top, three-slot scroll for locked signs, mute button.
4. Jutsu scroll: every combo and how to make each sign.
5. Practice: positioning guide, target sign, live prediction, optional landmarks and hold indicator. Allow discovery without hiding the full reference. Store discoveries locally with a reset option.
6. Credits: dataset and sound attributions.

Transitions are an ink wipe. Keep models loaded. Request camera only on entry, suspend casting outside the dojo and stop tracks on exit. Offer explicit local screenshot download including mirrored camera and effects. Never upload captures.

Handle: permission denied, no camera, model load failure, hands out of frame.

## Visual design
A training scroll at night. The camera is the hero; everything else stays quiet.

- Colours: indigo `#141B2D`, washi `#E8DFC8`, sumi `#07080C`, seal red `#B3352B`, chakra blue `#4FB3E8`
- Fonts: Yuji Syuku (headings), Zen Kaku Gothic New (body)
- No purple gradients, glassmorphism, emoji icons or identical rounded cards
- No stock hero section, filler copy or all-caps eyebrow labels
- Motion only responds to loading, navigation or the user's hands
- One border style, spacing scale and type scale
- Original SVG icons and seals
- Respect reduced motion; check phone and desktop widths

## Sound
Sign clicks and one effect per jutsu, CC0 or self-recorded. Mute button.

## Performance
Add effect-coloured lighting with reduced-motion and low-power alternatives. Reduce particles and pixel ratio on weak devices. Target 30 fps on a mid-range phone. Mobile users need to prop up the phone.

## Build order
0. Inspect data and run tracking feasibility on all 12 signs.
1. Camera and two-hand landmark overlay. Check phone and laptop stability.
2. Review data, capture negatives and extract features.
3. Train, compare and report held-out results.
4. Browser parity, timing, combo logic and replay tests.
5. Cinder Bloom from live input through effect and sound.
6. Screens, practice, discovery, capture and audio.
7. Five remaining effects including segmentation for Paper Double.
8. Performance, accessibility, permission errors and static HTTPS deployment.
