# Architecture

## Shape
Static site, zero dependencies, committed `dist/`. GitHub Pages serves
branch `main`, folder `/`, with no build step on the host.

- `src/core/` — pure ES modules: `presets` (cited ranges), `solar`
  (layout, generation, score), `finance` (subsidy, payback/IRR/NPV, quote
  check, CO2), `csv` (parse + portfolio ranking), `pricing`, `text`
  (formatting, EN/Hinglish summaries, report). No DOM. Unit-tested.
- `src/js/` — UI modules in a shared-scope bundle: `motion`, `ledger`,
  `portfolio`, `field-kit`. One recompute renders hero card, chart,
  layout and money together so they cannot disagree.
- `src/styles/` — layered CSS: tokens/base, hero, desk, tables/plans,
  responsive/motion. One easing family; reduced-motion fallbacks.
- `scripts/build.mjs` — concatenates modules in manifest order, stripping
  single-line imports and `export` keywords from core. The inline contract
  (top-level function/const/var exports only) is enforced by smoke tests.

## Model decisions (published judgement calls)
- Suitability weights: area 20, sun 20, direction 20, shade 20, roof 20.
- Shading: light 3%, medium 7%, heavy 14% per obstacle, multiplicative,
  capped at 40% (beyond that: re-site the array).
- Orientation factor blends toward 1 on near-flat arrays; tilt loss
  ~0.4%/degree from city optimum, capped.
- Finance range: low = low generation + flat tariffs; high = high
  generation + 3%/yr escalation. Maintenance 1% capex/yr, inverter
  replacement Rs 6,000/kW in year 12, degradation 0.5%/yr.
- City yields anchor on Global Solar Atlas modelled values, widened down.

## Hero image
AI-generated illustration, labelled on the page. Stored as a data-URI
module (`src/assets/hero.js`) because this repo is pushed through a
UTF-8-only connector. Replace with `assets/hero.webp` + plain `<img src>`
when binary commits are available, and remove it from the bundle manifest.

## Known limits
No satellite roof detection, no hourly simulation (PVWatts/PVsyst class),
no tariff-slab/fixed-charge modelling, monthly shape is illustrative.
See ROADMAP.
