# Contributing to Sealcraft

Use Node.js 24 and install the pinned dependencies with `npm ci`. Create a branch from the current main branch. Keep each change focused and include any regression tests.

## Before submitting

```sh
npm test
npm run build
node scripts/check-build.mjs
git status --short
```

For UI changes, check a phone-sized viewport and a desktop viewport. Try Snake → Horse → Tiger with the tap controls. If camera handling changed, verify permission denial, exit and camera shutdown. Describe simulated and physical device tests separately.

Keep personal profiles, secrets, recordings and original datasets outside Git. The ignore rules cover the default export names. Check renamed files before staging. Keep the lockfile with dependency updates and retain model notices when changing assets.

## Optional research

The browser tests use tracked fixtures. Python is only needed to rerun research. Use Python 3.12 in a virtual environment with `research/requirements.txt`. Run `python -m unittest discover -s research` from the root for the audit tests. See [the research report](research/REPORT.md) before training, as the training script replaces model weights.

To regenerate the original dataset audit, extract the v3 YOLO archive under `research/data/` so that `research/data/data.yaml` exists. From `research/`, run `python measure.py` then `python report.py`. Outputs go to the ignored `research/result/` directory. Review changes before replacing tracked benchmark tables. To review photos locally, run `python review.py data result/audit.csv`.

Use `node research/test-clips.mjs path-to-export.json` to inspect a private test locally. Share aggregate results without attaching the export.
