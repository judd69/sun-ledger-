import { test } from "node:test";
import assert from "node:assert/strict";
import { CITIES, ORIENTATIONS, ROOF_TYPES, PANEL, MONTH_WEIGHTS, QUOTE_BENCHMARKS, GRID_CO2_KG_PER_KWH } from "../src/core/presets.js";
import { orientationFactor, tiltFactor, shadingLossPct, panelLayout, generationRange, generationInYear, lifetimeGeneration, suitabilityScore, warningsFor } from "../src/core/solar.js";
import { subsidy, annualSavings, cashflows, npv, irr, paybackYears, financeRange, quoteCheck, co2Avoided } from "../src/core/finance.js";
import { parseCsv, analyseRoofs, roofsToCsv } from "../src/core/csv.js";
import { PLANS } from "../src/core/pricing.js";
import { inr, summaryEn, summaryHinglish, reportMarkdown, escapeHtml } from "../src/core/text.js";

const mumbai = CITIES.find((c) => c.id === "mumbai");
const rcc = ROOF_TYPES.find((r) => r.id === "rcc");

test("month weights sum to 1 and monsoon dips", () => {
  assert.ok(Math.abs(MONTH_WEIGHTS.reduce((a, b) => a + b, 0) - 1) < 1e-9);
  assert.ok(MONTH_WEIGHTS[6] < MONTH_WEIGHTS[2], "July < March");
});

test("every city preset is a sane range with a net-metering note", () => {
  for (const c of CITIES) {
    assert.ok(c.yieldLow > 900 && c.yieldLow < c.yieldHigh && c.yieldHigh < 1900, c.id);
    assert.ok(c.netMetering.length > 40, c.id);
  }
});

test("orientation factor: south full, north penalised, flat roof forgiving", () => {
  assert.equal(orientationFactor(1, 20), 1);
  assert.ok(orientationFactor(0.6, 20) < 0.65);
  assert.ok(orientationFactor(0.6, 0) === 1);
  assert.ok(orientationFactor(0.86, 10) > orientationFactor(0.86, 25));
});

test("tilt factor peaks at optimum", () => {
  assert.equal(tiltFactor(22, 22), 1);
  assert.ok(tiltFactor(0, 22) < 1 && tiltFactor(0, 22) > 0.85);
  assert.ok(tiltFactor(45, 15) >= 0.82);
});

test("shading loss combines multiplicatively and caps at 40", () => {
  assert.equal(shadingLossPct([]), 0);
  assert.ok(Math.abs(shadingLossPct([{ severity: "medium" }]) - 7) < 0.01);
  const many = Array.from({ length: 30 }, () => ({ severity: "heavy" }));
  assert.equal(shadingLossPct(many), 40);
  const two = shadingLossPct([{ severity: "heavy" }, { severity: "heavy" }]);
  assert.ok(two < 28 && two > 14, "not simply additive");
});

test("panel layout respects usable area and roof type", () => {
  const l = panelLayout({ areaSqFt: 2400, usablePct: 62, roofType: rcc, panelWatts: PANEL.watts });
  assert.ok(l.panels > 30 && l.panels < 60);
  assert.ok(Math.abs(l.kwp - l.panels * 0.54) < 0.01);
  assert.equal(panelLayout({ areaSqFt: 0, usablePct: 62, roofType: rcc, panelWatts: 540 }).panels, 0);
});

test("generation range is ordered and monthly sums match annual", () => {
  const g = generationRange({ kwp: 5, city: mumbai, azimuthFactor: 1, tiltDeg: 22, shadeLossPct: 0 });
  assert.ok(g.year1LowKwh < g.year1HighKwh);
  assert.ok(Math.abs(g.monthlyHigh.reduce((a, b) => a + b, 0) - g.year1HighKwh) < 15);
  const shaded = generationRange({ kwp: 5, city: mumbai, azimuthFactor: 1, tiltDeg: 22, shadeLossPct: 20 });
  assert.ok(shaded.year1HighKwh < g.year1HighKwh * 0.85);
});

test("degradation and lifetime generation", () => {
  assert.equal(generationInYear(1000, 1), 1000);
  assert.ok(Math.abs(generationInYear(1000, 11) - 1000 * 0.995 ** 10) < 0.01);
  const life = lifetimeGeneration(1000, 25);
  assert.ok(life > 22000 && life < 25000);
});

test("suitability score: great roof beats poor roof, breakdown present", () => {
  const great = suitabilityScore({ areaSqFt: 3000, usablePct: 75, azimuthFactor: 1, tiltDeg: 22, city: mumbai, shadeLossPct: 0, roofType: rcc, roofAgeYears: 3 });
  const poor = suitabilityScore({ areaSqFt: 300, usablePct: 40, azimuthFactor: 0.6, tiltDeg: 35, city: CITIES.at(-1), shadeLossPct: 30, roofType: ROOF_TYPES.at(-1), roofAgeYears: 30 });
  assert.ok(great.score > 80 && poor.score < 45);
  assert.equal(Object.keys(great.parts).length, 5);
});

test("warnings fire for asbestos, old roof, sanctioned-load breach, oversizing", () => {
  const w = warningsFor({ roofType: ROOF_TYPES.at(-1), roofAgeYears: 25, shadeLossPct: 20, kwp: 12, sanctionedLoadKw: 10, monthlyUnits: 500, year1HighKwh: 18000 });
  assert.ok(w.length >= 4);
  assert.equal(warningsFor({ roofType: rcc, roofAgeYears: 3, shadeLossPct: 2, kwp: 3, sanctionedLoadKw: 10, monthlyUnits: 400, year1HighKwh: 4500 }).length, 0);
});

test("PM Surya Ghar residential slabs incl. part-kW and cap", () => {
  assert.equal(subsidy({ category: "residential", kwp: 1 }).amount, 30000);
  assert.equal(subsidy({ category: "residential", kwp: 2 }).amount, 60000);
  assert.equal(subsidy({ category: "residential", kwp: 2.5 }).amount, 69000);
  assert.equal(subsidy({ category: "residential", kwp: 3 }).amount, 78000);
  assert.equal(subsidy({ category: "residential", kwp: 10 }).amount, 78000);
  assert.equal(subsidy({ category: "residential", kwp: 3, specialCategory: true }).amount, 85800);
});

test("society CFA caps at 3 kW/house and 500 kW; SME gets none centrally", () => {
  assert.equal(subsidy({ category: "society", kwp: 100, houses: 20 }).amount, 60 * 18000);
  assert.equal(subsidy({ category: "society", kwp: 900, houses: 400 }).amount, 500 * 18000);
  assert.equal(subsidy({ category: "society", kwp: 30, houses: 48 }).amount, 30 * 18000);
  assert.equal(subsidy({ category: "sme", kwp: 100 }).amount, 0);
});

test("annual savings blends self-consumption and export value", () => {
  assert.equal(annualSavings({ generationKwh: 1000, selfConsumptionPct: 100, tariffPerKwh: 9, exportPerKwh: 3 }), 9000);
  assert.equal(annualSavings({ generationKwh: 1000, selfConsumptionPct: 0, tariffPerKwh: 9, exportPerKwh: 3 }), 3000);
  assert.equal(annualSavings({ generationKwh: 1000, selfConsumptionPct: 50, tariffPerKwh: 9, exportPerKwh: 3 }), 6000);
});

test("cashflows, NPV, IRR, payback behave and fail honestly", () => {
  const flows = cashflows({ netCost: 100000, capex: 180000, kwp: 3, year1GenerationKwh: 4500, selfConsumptionPct: 80, tariffPerKwh: 9, exportPerKwh: 3 });
  assert.equal(flows.length, 26);
  assert.equal(flows[0], -100000);
  assert.ok(npv(flows, 0) > 0);
  const r = irr(flows); assert.ok(r > 0.1 && r < 1);
  const pb = paybackYears(flows); assert.ok(pb > 2 && pb < 6);
  const bad = cashflows({ netCost: 500000, capex: 500000, kwp: 3, year1GenerationKwh: 1000, selfConsumptionPct: 20, tariffPerKwh: 4, exportPerKwh: 2 });
  assert.equal(paybackYears(bad), null);
  assert.ok(irr(bad) === null || irr(bad) < 0);
});

test("finance range: fast payback <= slow, subsidy applied", () => {
  const f = financeRange({ category: "residential", kwp: 3, houses: 0, specialCategory: false, costPerKw: 65000,
    year1LowKwh: 4200, year1HighKwh: 4700, selfConsumptionPct: 75, tariffPerKwh: 9, exportPerKwh: 2.82 });
  assert.equal(f.capex, 195000); assert.equal(f.subsidy.amount, 78000); assert.equal(f.netCost, 117000);
  assert.ok(f.paybackFastYears <= f.paybackSlowYears);
  assert.ok(f.irrLow <= f.irrHigh && f.npvLow <= f.npvHigh);
  assert.ok(f.year1SavingsLow < f.year1SavingsHigh);
});

test("quote checker bands", () => {
  const bench = QUOTE_BENCHMARKS[0];
  assert.match(quoteCheck({ quoteRupees: 195000, kwp: 3, benchmark: bench }).verdict, /Inside/);
  assert.match(quoteCheck({ quoteRupees: 90000, kwp: 3, benchmark: bench }).verdict, /Suspiciously cheap/);
  assert.match(quoteCheck({ quoteRupees: 240000, kwp: 3, benchmark: bench }).verdict, /Premium/);
  assert.match(quoteCheck({ quoteRupees: 330000, kwp: 3, benchmark: bench }).verdict, /Far above/);
  assert.equal(quoteCheck({ quoteRupees: 0, kwp: 3, benchmark: bench }), null);
});

test("CO2 uses CEA factor", () => {
  assert.equal(GRID_CO2_KG_PER_KWH, 0.675);
  assert.equal(co2Avoided(10000).kg, 6750);
});

test("CSV parser handles quotes, commas, CRLF, BOM", () => {
  const { records } = parseCsv("\uFEFFname,area_sqft,note\r\n\"Wing A, north\",2400,\"said \"\"hi\"\"\"\r\nWing B,1800,ok\r\n");
  assert.equal(records.length, 2);
  assert.equal(records[0].name, "Wing A, north");
  assert.equal(records[0].note, 'said "hi"');
});

test("portfolio analysis ranks, aggregates and reports bad rows", () => {
  const csv = ["name,city,area_sqft,category,houses",
    "Good roof,mumbai,3200,society,48",
    "Tiny shaded roof,guwahati,400,society,10",
    "Broken row,mumbai,,society,10"].join("\n");
  const out = analyseRoofs(parseCsv(csv).records);
  assert.equal(out.roofs.length, 2);
  assert.equal(out.errors.length, 1);
  assert.equal(out.roofs[0].name, "Good roof");
  assert.ok(out.totals.kwp > 0 && out.totals.year1HighKwh > out.totals.year1LowKwh);
  const exported = roofsToCsv(out.roofs);
  assert.match(exported, /^rank,name,city/);
  assert.equal(exported.trim().split("\n").length, 3);
});

test("pricing: free tier exists, no margin claims in plan text", () => {
  assert.equal(PLANS[0].priceInr, 0);
  for (const p of PLANS) assert.ok(!/margin|profit/i.test(p.features.join(" ")));
});

test("summaries are ranges with a no-guarantee line, both languages", () => {
  const r = { score: 82, grade: "Excellent", panels: 40, kwp: 21.6, year1LowKwh: 30000, year1HighKwh: 34000,
    subsidy: 388800, netCost: 860000, paybackFastYears: 4.1, paybackSlowYears: 5.6 };
  assert.match(summaryEn(r), /not a savings guarantee/);
  assert.match(summaryEn(r), /30,000–34,000/);
  assert.match(summaryHinglish(r), /guarantee nahi/);
  assert.match(inr(78000), /₹78,000/);
  assert.equal(escapeHtml("<b>&"), "&lt;b&gt;&amp;");
});

test("report markdown carries assumptions, warnings and next steps", () => {
  const md = reportMarkdown(
    { score: 70, grade: "Good", panels: 6, kwp: 3.24, usableSqFt: 500, year1LowKwh: 4500, year1HighKwh: 5100,
      subsidy: 78000, subsidyNote: "slabs", netCost: 120000, capex: 198000, year1SavingsLow: 32000, year1SavingsHigh: 37000,
      paybackFastYears: 3.4, paybackSlowYears: 4.2, irrLow: 0.2, irrHigh: 0.26, npvLow: 90000, npvHigh: 140000,
      co2KgLow: 3038, co2KgHigh: 3443, co2Factor: 0.675, warnings: ["Check sanctioned load."] },
    { name: "Test roof", assumptions: { City: "Mumbai" } });
  assert.match(md, /not a quote or savings guarantee/);
  assert.match(md, /Assumptions/); assert.match(md, /Check sanctioned load/); assert.match(md, /Next steps/);
});
