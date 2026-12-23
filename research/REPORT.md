# How many examples are enough?

## Personal templates

MediaPipe returns 21 landmarks per detected hand. A single visible hand is represented by 63 coordinates plus 63 zeros. Wrist centering and scaling remove translation and most size changes. A pose match can still fail when camera angle, occlusion or detected hand count changes.

The table gives mean top-1 frame accuracy on the same 200 queries across 100 random draws per setting. Each class supplied 1, 3 or 5 reference frames. Six target classes and one other-seal class were used. Missed detections count as failures. These are diagnostic results before smoothing and the 0.85 lock threshold. They cannot predict complete cast rates.

|Reference frames per class|Same pool|Same pool with fallback|Different groups|Different groups with fallback|
|---|---:|---:|---:|---:|
|1|50.8%|60.8%|39.1%|40.5%|
|3|64.1%|73.5%|43.5%|42.2%|
|5|70.4%|79.2%|44.8%|42.3%|

Queries are the latter half of each class in the held-out pool. Same-pool references come from the first half, which may contain near-duplicates. Different-group references come from the training groups. Groups are inferred from timestamp gaps, not verified identities. This is an exploratory comparison on reused data. It is not an independent webcam test.

For personal calibration only, when just one hand is detected, the app also compares against each hand of the two-hand examples normalized independently. This improves same-pool matching but can increase false positives. A nearest squared distance above 1.4 maps to none. The app uses a softmax on negative distances scaled by 14. The thresholds are provisional. See few.py and project.py for experiments and their text files for standard deviations.

## Grouped prototype benchmarks

The original split has five held-out images from a single Bird burst. Of 6,142 images, four have empty labels and 127 of the other 6,138 have no detections. Of 3,604 core sign frames, 1,764 show two hands to MediaPipe. We sampled 100 thumbnails per class, inspected contact sheets and selected ranges excluding obvious transitions. This partial screen cannot guarantee precise labels. No full-resolution review of the entire archive was performed. Other seals stand in for none. Relaxed and transition examples still need collection.

The baseline uses 683 tracked training rows and 398 evaluation rows from provisional groups 08, 11 and 12, including 8 missed, 149 single-hand and 241 two-hand detections. The split ensures all six poses are represented. The 126 inputs match the supplied extraction code. This is a development benchmark, not a blind final evaluation.

|Method|Accuracy|Macro F1|
|---|---:|---:|
|MLP, baseline in app|45.0%|0.41|
|Random forest|52.0%|0.43|
|Two hands required|33.4%|0.35|
|MLP with angles|47.5%|0.45|
|MLP with tip distances|50.0%|0.47|
|MLP with palm normals|45.7%|0.44|
|Swapped order augmentation and averaging|48.0%|0.45|
|Frozen MobileNetV3 Small with linear head|36%|0.20|
|Image and landmark hybrid|53%|0.46|

The baseline missed every Horse and Snake in this split. None of the alternatives meets the public performance target. The app keeps the baseline for uncalibrated diagnostics and uses local matching after seven taught classes. Prioritize varied recordings of real signs, transitions and relaxed poses from several people. Reserve new users for final evaluation. See results.txt and mobile.txt for per-class measures and confusion matrices. Matrix rows follow the printed label order, with a final miss column for landmark tests.

## Reproduction

From the project root with Python 3.12, install research/requirements.txt. Run python research/train.py, python research/few.py and python research/project.py. The first writes the baseline weights into public and the parity fixture. Rebuild with npm run build to update dist. Run python research/features.py and npm test to compare the TypeScript implementation against Python. The included vectors let you run the experiments without downloading the original photos.

For optional image experiments, unpack the Roboflow archive into data beside the project folder, install torch 2.7.1 and torchvision 0.22.1 and place https://download.pytorch.org/models/mobilenet_v3_small-047dcff4.pth beside the project as small.pth. Run python research/mobile.py. The browser image models are described in VISUAL.md.

Browser replay requires the same photo archive, Python Playwright and Chromium. Serve dist on localhost port 8304, then run python research/replay.py from the project root. The fixture uses a canvas camera with seven static poses, then repeats the same images to exercise casting. The successful path verifies integration only. Repeated images do not test generalization. A physical laptop, phone, low-light room and moving hands remain untested. The 30 fps, p95 under 50 ms, 90% sign recall and macro F1, 85% cast success and low accidental cast targets remain unverified.

The first replay triggered Cinder Bloom and missed Paper Double on a single-hand Tiger. With the single-hand fallback the same fixture cast both. See before-fallback.txt and browser-replay.txt. All six manual effect previews opened in Chromium. A separate simulated permission denial, retry, camera overlay, local JSON export and stream shutdown check passed. Screen checks used 390 × 844 and 1366 × 810 viewports. No physical device was connected. Windows batch execution and audio quality remain unverified. The production build warns about a large JavaScript bundle.
