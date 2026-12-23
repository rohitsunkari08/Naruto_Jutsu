# Combined hand recognition

The two experimental visual modes skip Hand Landmarker at inference. They consume a single RGB crop from the unmirrored camera, normalize the 224 × 224 pixels with ImageNet channel statistics, then run a frozen MobileNetV3 Small in the browser. The output is a unit-length 576-value embedding. The camera overlay is mirrored. Effects originate at the crop center. Person segmentation is still used for Paper Double.

Guided crop uses a box centered at (50%, 56%) spanning about 56% of each dimension. Auto crop uses the first nine MobileNet feature blocks and a trained convolutional head. The head predicts a 14 × 14 center heatmap, offsets, width and height for one combined region. Each predicted dimension is padded by 22% total. The brightest location wins. Below a provisional locator score of 0.35, the app uses the orange fixed guide. No annotated boxes are provided to the browser. Only positive examples were available for the locator, so it may select a face or background when no hands are present.

## Different recording groups

| Input | Accuracy | Macro F1 | Accuracy with zero or one landmark hand |
| --- | ---: | ---: | ---: |
| Full frame | 35.9% | 0.20 | 31.2% |
| Fixed guide | 35.7% | 0.18 | 31.2% |
| Padded annotation | 39.4% | 0.25 | 33.8% |
| Automatic crop | 41.0% | 0.27 | 35.7% |

Same 692 training and 398 evaluation frames in every row. Each method uses its own logistic head. The locator is trained on the training partition only. Median intersection over union was 0.542 and 61.8% of evaluation boxes reached 0.5 overlap. Auto crop produced zero recall for Horse, Ram and Snake on this split. The previous landmark baseline reached 45.0%. This rules out replacing it with the generic crop classifier as the default. For detailed recall and confusion matrices see crops.txt. The research comparison always uses predicted boxes, without the additional low-score guide fallback in the browser.

## Personal calibration proxy

Using five examples per class, 100 random draws, 200 later queries from the same recording pool, cosine nearest example and no confidence cut, the mean accuracies were 75.1% automatic, 78.1% guided, 79.7% full frame and 81.8% using annotations. On the 87 queries with fewer than two hands detected these were 73.3%, 84.5%, 86.1% and 83.5% respectively. Near duplicates and backgrounds shared between support and query images may inflate these results. No user-specific accuracy can be inferred from them. See compare.txt for variation.

After five samples in each of seven classes, visual matching in the app uses the nearest example per class. It applies a provisional softmax temperature of 1/42 and rejects cosine similarity below 0.4 as none. Calibration stores all captured embeddings. This differs from the five-example experiment. The 85% lock threshold is a score threshold, not calibrated certainty. Teach a mix of transitional poses and empty background for none. An exported version 2 file contains vectors, labels and timing. It never includes raw frames. The hands field is -1 when hand counting is disabled. Treat embeddings as private.

## Reproduction

Use the data, Python and PyTorch layout in REPORT.md, plus onnx 1.17.0. From the root run python research/crops.py then python research/compare.py in the same environment. The first writes both ONNX networks to public and the diagnostic arrays and linear heads to /tmp. Copy /tmp/automatic.json and /tmp/guided.json into public to use the new heads, then run npm run build. The model source is https://download.pytorch.org/models/mobilenet_v3_small-047dcff4.pth. Runtime files are from onnxruntime-web 1.22.0. See dist/notices. No user profile is bundled.

Browser smoke test with a simulated 640 × 640 video source and a 390 × 844 viewport loaded both crop modes. The guided run taught seven classes from repeated static photos, exported 446 training vectors and cast Cinder Bloom on replay of the same source photos. This verifies the pipeline only. Hardware speed, fresh-user accuracy and accidental cast rates remain unverified.
