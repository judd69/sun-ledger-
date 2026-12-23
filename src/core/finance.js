/* Pure finance model: subsidy slabs, savings, payback/IRR/NPV ranges,
 * quote sanity, CO2. Ranges in, ranges out. */
import { GRID_CO2_KG_PER_KWH, DEGRADATION_PER_YEAR } from "./presets.js";
import { clamp, round } from "./solar.js";

/* PM Surya Ghar Central Financial Assistance (MNRE guidelines, 7 Jun 2024).
 * Residential: ₹30,000/kW first 2 kW + ₹18,000 third kW, cap ₹78,000
 * (special-category states/UTs ₹33,000/₹19,800, cap ₹85,800), counted on
 * module DC capacity, part-kW pro-rata. Housing societies/RWA common
 * facilities: ₹18,000/kW (₹19,800 special) on min(capacity, 3 kW × houses,
 * 500 kW). SME/commercial: no central CFA under this scheme — state
 * incentives vary and must be verified. Scheme runs to 31 Mar 2027 in
 * current sources; eligibility is decided on the national portal/DISCOM,
 * never by this calculator. */
export function subsidy({ category, kwp, houses = 0, specialCategory = false }) {
  const k = Math.max(0, kwp);
  if (category === "society") {
    const eligibleKw = Math.min(k, 3 * Math.max(0, houses), 500);
    const rate = specialCategory ? 19800 : 18000;
    return { amount: round(eligibleKw * rate), eligibleKw: round(eligibleKw, 2),
      note: `Society common-facility CFA ₹${rate.toLocaleString("en-IN")}/kW on min(${round(k,2)} kW, 3 kW × ${houses} houses, 500 kW).` };
  }
  if (category === "sme") {
    return { amount: 0, eligibleKw: 0,
      note: "No PM Surya Ghar central CFA for commercial/SME category. State incentives, accelerated depreciation and net-billing terms vary — verify with your DISCOM/CA." };
  }
  const r1 = specialCategory ? 33000 : 30000;
  const r2 = specialCategory ? 19800 : 18000;
  const amount = Math.min(k, 2) * r1 + Math.min(Math.max(k - 2, 0), 1) * r2;
  return { amount: round(amount), eligibleKw: round(Math.min(k, 3), 2),
    note: `Residential CFA ₹${r1.toLocaleString("en-IN")}/kW (first 2 kW) + ₹${r2.toLocaleString("en-IN")}/kW (3rd kW), cap ₹${(2 * r1 + r2).toLocaleString("en-IN")}. Paid by DBT after commissioning — you fund the full quote first.` };
}

export function annualSavings({ generationKwh, selfConsumptionPct, tariffPerKwh, exportPerKwh }) {
  const self = clamp(selfConsumptionPct, 0, 100) / 100;
  return generationKwh * (self * tariffPerKwh + (1 - self) * exportPerKwh);
}

/* 25-year cashflows for one scenario. Maintenance 1% of capex/yr,
 * inverter replacement ₹6,000/kW in year 12, degradation applied to
 * generation, tariff escalation applied to value. All assumptions are
 * surfaced in the UI next to the result. */
export function cashflows({ netCost, capex, kwp, year1GenerationKwh, selfConsumptionPct, tariffPerKwh, exportPerKwh, tariffEscalation = 0, years = 25 }) {
  const flows = [-netCost];
  for (let y = 1; y <= years; y++) {
    const gen = year1GenerationKwh * (1 - DEGRADATION_PER_YEAR) ** (y - 1);
    const esc = (1 + tariffEscalation) ** (y - 1);
    const saving = annualSavings({ generationKwh: gen, selfConsumptionPct, tariffPerKwh: tariffPerKwh * esc, exportPerKwh: exportPerKwh * esc });
    let cost = capex * 0.01;
    if (y === 12) cost += 6000 * kwp;
    flows.push(saving - cost);
  }
  return flows;
}

export function npv(flows, discountRate = 0.08) {
  return flows.reduce((sum, f, i) => sum + f / (1 + discountRate) ** i, 0);
}

/* IRR by bisection. Returns null when cashflows never turn positive —
 * the honest answer for a bad roof at a bad price. */
export function irr(flows) {
  if (flows.length < 2 || flows[0] >= 0) return null;
  let lo = -0.9, hi = 5;
  if (npv(flows, hi) > 0) return hi;
  if (npv(flows, lo) < 0) return null;
  for (let i = 0; i < 200; i++) {
    const mid = (lo + hi) / 2;
    if (npv(flows, mid) > 0) lo = mid; else hi = mid;
  }
  return round((lo + hi) / 2, 4);
}

export function paybackYears(flows) {
  let cumulative = flows[0];
  for (let y = 1; y < flows.length; y++) {
    const prev = cumulative;
    cumulative += flows[y];
    if (cumulative >= 0) return round((y - 1) + (flows[y] === 0 ? 0 : -prev / flows[y]), 1);
  }
  return null; // does not pay back inside the horizon
}

/* Full range model: low scenario = low generation, 0% tariff escalation;
 * high scenario = high generation, 3% escalation. Payback range is
 * [high-scenario payback, low-scenario payback]. */
export function financeRange(input) {
  const capex = input.kwp * input.costPerKw;
  const sub = subsidy(input);
  const netCost = Math.max(0, capex - sub.amount);
  const lowFlows = cashflows({ ...input, netCost, capex, year1GenerationKwh: input.year1LowKwh, tariffEscalation: 0 });
  const highFlows = cashflows({ ...input, netCost, capex, year1GenerationKwh: input.year1HighKwh, tariffEscalation: 0.03 });
  const saveLow = annualSavings({ generationKwh: input.year1LowKwh, selfConsumptionPct: input.selfConsumptionPct, tariffPerKwh: input.tariffPerKwh, exportPerKwh: input.exportPerKwh });
  const saveHigh = annualSavings({ generationKwh: input.year1HighKwh, selfConsumptionPct: input.selfConsumptionPct, tariffPerKwh: input.tariffPerKwh, exportPerKwh: input.exportPerKwh });
  return {
    capex: round(capex), subsidy: sub, netCost: round(netCost),
    year1SavingsLow: round(saveLow), year1SavingsHigh: round(saveHigh),
    paybackFastYears: paybackYears(highFlows),
    paybackSlowYears: paybackYears(lowFlows),
    irrLow: irr(lowFlows), irrHigh: irr(highFlows),
    npvLow: round(npv(lowFlows)), npvHigh: round(npv(highFlows)),
    lowFlows, highFlows,
  };
}

export function quoteCheck({ quoteRupees, kwp, benchmark }) {
  if (!(kwp > 0) || !(quoteRupees > 0)) return null;
  const perKw = quoteRupees / kwp;
  const mid = (benchmark.lowPerKw + benchmark.highPerKw) / 2;
  let verdict, detail;
  if (perKw < benchmark.lowPerKw * 0.85) {
    verdict = "Suspiciously cheap — interrogate scope";
    detail = "Well below the published benchmark band. Check: ALMM-listed modules? inverter brand/warranty? structure gauge? net-metering + DISCOM fees included? GST treatment itemised?";
  } else if (perKw <= benchmark.highPerKw) {
    verdict = "Inside the published benchmark band";
    detail = "Price alone looks sane. Still compare module/inverter datasheets, structure, warranties and what is excluded.";
  } else if (perKw <= benchmark.highPerKw * 1.2) {
    verdict = "Premium — make them justify it";
    detail = "Above the band. Elevated structures, microinverters, premium modules or bundled AMC can justify a premium — get each priced as a line item.";
  } else {
    verdict = "Far above benchmark — get competing quotes";
    detail = "More than 20% above the top of the published band for this category. Do not sign without at least two itemised competing quotes.";
  }
  return { perKw: round(perKw), benchmark, vsMidPct: round((perKw / mid - 1) * 100), verdict, detail };
}

export function co2Avoided(generationKwh, factor = GRID_CO2_KG_PER_KWH) {
  return { kg: round(generationKwh * factor), tonnes: round(generationKwh * factor / 1000, 2), factor };
}
