# Machine Learning Universe 🌌

<p align="center"><img src="logo.svg" width="160" alt="Machine Learning Universe logo"></p>

An interactive visual learning platform that teaches machine learning from
absolute beginner to advanced — explore a 3D universe of **10 category
planets** and **145 algorithms**, each with a hands-on laboratory.

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)

## Download & install

Grab the latest installer from the
[Releases](../../releases) page:

- **Windows:** `Machine-Learning-Universe-Setup-<version>.exe` (NSIS installer)
- **macOS:** `Machine-Learning-Universe-<version>-arm64.dmg` (Apple Silicon,
  e.g. M1/M2/M3) or `-x64.dmg` (Intel)

> Builds are currently **unsigned**. On macOS, first launch may need
> right-click → **Open**. On Windows, SmartScreen may ask you to confirm
> **More info → Run anyway**. Code signing can be added later with Apple
> Developer / Windows certificates in CI secrets.

## What's inside

- **3D Universe** — drag to orbit, scroll/pinch to zoom, click a planet;
  full 2D navigation cards as an accessible alternative.
- **145 algorithm labs** across supervised, unsupervised, semi-supervised,
  reinforcement and deep learning, time-series, anomaly detection,
  recommender systems, Bayesian models and evolutionary optimisation.
  Every lab: simple-language explanation, real-world analogy, when to
  use/avoid, strengths/limitations, interactive simulation with
  play/step/reset/parameter/noise/sample controls, maths in
  Beginner/Intermediate/Advanced levels, copyable Python
  (scikit-learn / PyTorch / statsmodels), a quick-check quiz, notes and
  bookmarks.
- **Model Comparison Lab** — real models trained in-app on the same split,
  MAE/RMSE/R²/accuracy explained in plain language.
- **Dataset Playground** — clearly-labelled synthetic datasets plus your
  own CSV upload (processed locally, never uploaded), scatter view,
  80/20 split training.
- **Financial ML Lab** — synthetic market simulation with indicators
  (SMA/EMA/RSI/MACD/ATR), walk-forward evaluation, transaction costs and
  slippage, equity/drawdown/Sharpe/Sortino/Calmar. **Education only — not
  financial advice, and simulated results do not guarantee real returns.**
- **Progress** — completed labs, bookmarks, quiz scores and flashcards,
  stored locally on your device. Light/dark mode, responsive layout.

Simulations run locally in the app (JavaScript). Python snippets are
provided to copy and run on your own machine, e.g.:

```bash
pip install scikit-learn pandas numpy matplotlib
```

## Run from source

Requires Node.js 20+.

```bash
npm install
npm start          # launch the Electron app
npm test           # smoke tests: registry, uniqueness, math, config, workflow
npm run test:headless  # Electron QA: clicks every view/control (use xvfb-run on Linux)
```

You can also open `src/index.html` directly in a browser — the app is a
self-contained static web app wrapped by Electron.

## Build installers

```bash
npm run dist:win    # Windows .exe (NSIS) — run on Windows, or Linux+Wine
npm run dist:mac    # macOS .dmg (arm64 + x64) — must run on macOS
npm run dist:linux  # Linux AppImage
```

## Releasing (GitHub Actions)

Push a version tag and CI builds both installers on native runners and
attaches them to a GitHub Release:

```bash
git tag v1.0.0
git push origin v1.0.0
```

See `.github/workflows/release.yml`. You can also trigger it manually from
the Actions tab (`workflow_dispatch`) to get build artifacts without a
release.

## Project layout

```
main.js                     Electron main process (sandboxed, no Node in renderer)
src/index.html              App shell
src/styles.css              Premium glass space UI, light/dark, responsive
src/app.js                  Universe, labs, simulations, compare/dataset/finance
src/data.js                 Generated registry: 145 algorithms, 10 categories
scripts/generate_data.py    Regenerates src/data.js (unique text per algorithm)
scripts/smoke_test.js       Counts, uniqueness and file checks
```

Regenerate the algorithm registry after editing the generator:

```bash
python3 scripts/generate_data.py
```

## License

MIT — see [LICENSE](LICENSE).
