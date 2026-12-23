# SunLedger — Rooftop Solar Intelligence

**Your roof already earns sunlight. Nobody shows the ledger.**

SunLedger is an independent, open-source rooftop solar intelligence ledger for
Indian homes, housing societies and SMEs. Installer calculators end in a phone
number and a point estimate; SunLedger does the whole ledger in your browser —
with every assumption printed next to every number.

Built by **Jude Davies**, B.Tech CSE (AI & ML), Atlas SkillTech University,
Mumbai (Batch of 2028). MIT licensed. No installer commissions, no savings
guarantees, no account, no data leaving your device.

> Repository note: this project currently lives at
> `github.com/judd69/sun-ledger-` (trailing hyphen — a naming accident to be
> renamed to `sun-ledger` when GitHub allows). Links below use the current name.

## What it does

- **Roof suitability scorer** — area, orientation, tilt vs city optimum,
  shading-obstacle loss model, roof type/age, city solar-yield presets, with a
  visible score breakdown.
- **Generation ranges, not point promises** — year-1 and 25-year kWh ranges,
  monthly chart with monsoon dip, 0.5%/yr degradation.
- **Panel layout estimator** — how many 540 Wp panels fit, with spacing
  assumptions by roof type, plus a schematic grid.
- **PM Surya Ghar subsidy maths** — residential slabs (₹30,000/kW first 2 kW,
  ₹18,000 third kW, cap ₹78,000; special-category ₹85,800), society
  common-facility CFA (₹18,000/kW, 3 kW/house, 500 kW caps), SME = no central
  CFA stated plainly.
- **Payback / IRR / NPV ranges** — low scenario (low generation, flat tariffs)
  vs high scenario (high generation, 3%/yr tariff escalation), maintenance and
  inverter replacement included.
- **State net-metering caveats** — net / virtual / group net metering notes per
  city preset, with DISCOM confirmation flagged.
- **Society/SME portfolio ranking** — import a CSV of roofs, aggregate kWp,
  generation, subsidy and net cost, export the ranked sheet.
- **Installer quote sanity checker** — any quote placed against published
  ₹/kW benchmark bands, with what to interrogate.
- **CO₂ avoided** at the CEA grid factor (0.675 kg/kWh, FY2025-26).
- **Report export** (Markdown), **offline packet queue** (localStorage → JSON
  sync export), **Hinglish summary toggle** (summary only; UI stays English),
  FAQ and a go-live checklist.

Demo inputs and sample CSVs are **fictional and labelled**. The hero image is
an AI-generated illustration, captioned as such on the page.

## Run it

Zero dependencies. Node ≥ 20 for build/tests; the site itself is static.

```sh
npm run build     # bundle src/ -> dist/
npm run check     # dist freshness + tests + syntax check
npm run serve     # http://localhost:4173
```

Deploy: GitHub Pages, branch `main`, folder `/` (committed `dist/` means no
build step on the host).

## Structure

```
index.html            page shell
src/core/             pure model (presets, solar, finance, csv, pricing, text) — unit-tested ES modules
src/js/               UI modules (motion, ledger, portfolio, field-kit)
src/styles/           layered CSS (tokens → hero → desk → tables → responsive)
src/assets/hero.js    hero image as data-URI module (UTF-8-only push path; see docs/ARCHITECTURE.md)
scripts/build.mjs     zero-dep bundler (+ --check)
scripts/serve.mjs     zero-dep static server
tests/                node:test — core maths, CSV, pricing, honest-claims guardrails, smoke
examples/             fictional CSVs + sync packet
docs/                 ARCHITECTURE, DEVELOPMENT, PRIVACY, ROADMAP, CI
```

## Model honesty

- City yield ranges anchor on Global Solar Atlas (World Bank/Solargis)
  modelled specific-yield values at named reference cities, widened downward
  for real-roof losses. They are planning ranges, not measurements.
- Monthly distribution is an illustrative all-India shape (monsoon dip); the
  annual range is the modelled quantity.
- Suitability weights are a published judgement call (see
  `docs/ARCHITECTURE.md`), not a measurement.
- Fixed charges, tariff slabs and taxes are not modelled. Your bill decides.
- Subsidy output is an eligibility estimate; the PM Surya Ghar portal and
  your DISCOM decide.

## Sources (checked 23 Dec 2026)

- ISMA residential rooftop report (~132 GW potential vs ~17 GW installed,
  residential; sensitivity 111–153 GW) via pv-magazine, 17 Sep 2026:
  https://www.pv-magazine.com/2026/09/17/india-could-add-9-15-gw-of-residential-rooftop-solar-annually-through-2030-isma/
- PM Surya Ghar CFA slabs, MNRE guidelines 7 Jun 2024, summarised:
  https://ziwake.com/blog/pm-surya-ghar-subsidy-amount
- City specific yield / GHI, Global Solar Atlas values:
  https://qbitsenergy.com/blog/solar-irradiance-data-india-statewise/
- CEA grid emission factor 0.675 kg CO₂/kWh FY2025-26 (v22.0):
  https://zerocarbon.org.in/india-grid-emission-factor
- Net / virtual / group net metering state variation:
  https://www.solnceenergy.com/blog/net-metering-vs-net-billing-vs-gross-metering
- Degradation 0.5%/yr median (Jordan & Kurtz, NREL):
  https://qbitsenergy.com/blog/solar-inverter-payback-period/
- Installer ₹/kW benchmark ranges, 2026 EPC comparison:
  https://gosolarindex.in/blog/top-residential-solar-epc-companies-india-2026
- Competitors: SolarSquare calculator
  (https://www.solarsquare.in/solar-calculator/), Freyr Energy calculator
  (https://freyrenergy.com/freyr-solar-calculator-here-is-how-you-can-save-big-with-solar/);
  PVWatts (NREL) and Google Project Sunroof scope from public tool descriptions.

## Pricing (proposed)

Free ledger forever; Society ₹999/month; SME/Installer desk ₹2,999/month.
The model runs client-side on static hosting, so the free tier costs almost
nothing to operate; paid tiers would fund portfolio workflow and support.
No installer commissions — independence is the product.

## Licence

MIT © 2026 Jude Davies. See `LICENSE`.
