/* Pure solar model. No DOM, no globals beyond presets passed in.
 * Every output is a range or carries its assumptions — SunLedger never
 * prints a single-point savings promise. */
import { MONTH_WEIGHTS, DEGRADATION_PER_YEAR } from "./presets.js";

export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const round = (v, d = 0) => { const f = 10 ** d; return Math.round(v * f) / f; };

/* Orientation matters less on a near-flat array. Blend the azimuth factor
 * toward 1 as tilt approaches 0 (flat RCC terraces can also re-orient
 * frames south, which the UI notes). */
export function orientationFactor(azimuthFactor, tiltDeg) {
  const t = clamp(tiltDeg, 0, 45);
  const weight = clamp(t / 20, 0, 1); // full azimuth effect by 20° tilt
  return round(1 - (1 - azimuthFactor) * weight, 4);
}

/* ~0.4% loss per degree away from optimum tilt, capped. Planning-grade
 * approximation consistent with PVWatts/PVGIS orientation sensitivity. */
export function tiltFactor(tiltDeg, optimumTiltDeg) {
  const dev = Math.abs(clamp(tiltDeg, 0, 60) - optimumTiltDeg);
  return round(clamp(1 - 0.004 * dev, 0.82, 1), 4);
}

/* Shading loss model: each obstacle (tank, parapet, neighbouring block,
 * tree, lift room) contributes by severity class; losses combine
 * multiplicatively so they can never exceed 100%, then cap at 40%
 * (beyond that the honest answer is "re-site the array"). */
export const SHADE_SEVERITY = { light: 0.03, medium: 0.07, heavy: 0.14 };
export function shadingLossPct(obstacles) {
  let remaining = 1;
  for (const o of obstacles || []) {
    const s = SHADE_SEVERITY[o.severity] ?? SHADE_SEVERITY.medium;
    remaining *= 1 - s;
  }
  return round(clamp((1 - remaining) * 100, 0, 40), 1);
}

export function panelLayout({ areaSqFt, usablePct, roofType, panelWatts }) {
  const usableSqFt = Math.max(0, areaSqFt) * clamp(usablePct, 0, 100) / 100;
  const usableM2 = usableSqFt * 0.092903;
  const panels = Math.floor(usableM2 / roofType.areaPerPanelM2);
  return {
    usableSqFt: round(usableSqFt),
    usableM2: round(usableM2, 1),
    panels,
    kwp: round(panels * panelWatts / 1000, 2),
    areaPerPanelM2: roofType.areaPerPanelM2,
  };
}

/* Year-1 generation range. City yield range already spans weather/model
 * uncertainty; orientation, tilt and shading derate both ends equally. */
export function generationRange({ kwp, city, azimuthFactor, tiltDeg, shadeLossPct }) {
  const derate = orientationFactor(azimuthFactor, tiltDeg)
    * tiltFactor(tiltDeg, city.optimumTilt)
    * (1 - clamp(shadeLossPct, 0, 60) / 100);
  const low = kwp * city.yieldLow * derate;
  const high = kwp * city.yieldHigh * derate;
  return {
    derate: round(derate, 4),
    year1LowKwh: round(low),
    year1HighKwh: round(high),
    monthlyLow: MONTH_WEIGHTS.map((w) => round(low * w)),
    monthlyHigh: MONTH_WEIGHTS.map((w) => round(high * w)),
  };
}

export function generationInYear(year1Kwh, year, degradation = DEGRADATION_PER_YEAR) {
  if (year < 1) return 0;
  return year1Kwh * (1 - degradation) ** (year - 1);
}

export function lifetimeGeneration(year1Kwh, years = 25, degradation = DEGRADATION_PER_YEAR) {
  let total = 0;
  for (let y = 1; y <= years; y++) total += generationInYear(year1Kwh, y, degradation);
  return round(total);
}

/* Suitability score 0–100 with a visible breakdown. Weights are a
 * published judgement call (docs/ARCHITECTURE.md), not a measurement. */
export function suitabilityScore({ areaSqFt, usablePct, azimuthFactor, tiltDeg, city, shadeLossPct, roofType, roofAgeYears }) {
  const usable = areaSqFt * clamp(usablePct, 0, 100) / 100;
  const parts = {
    area:      { weight: 20, value: clamp(usable / 600, 0, 1) * 100, why: `${round(usable)} sq ft usable (600+ sq ft scores full)` },
    sun:       { weight: 20, value: clamp((city.yieldHigh - 1050) / 700, 0, 1) * 100, why: `${city.name} yield range ${city.yieldLow}–${city.yieldHigh} kWh/kWp/yr` },
    direction: { weight: 20, value: orientationFactor(azimuthFactor, tiltDeg) * tiltFactor(tiltDeg, city.optimumTilt) * 100, why: `orientation × tilt vs ${city.optimumTilt}° optimum` },
    shade:     { weight: 20, value: clamp(100 - shadeLossPct * 2.5, 0, 100), why: `${shadeLossPct}% modelled shading loss` },
    roof:      { weight: 20, value: clamp(roofType.score - Math.max(0, roofAgeYears - 10) * 2, 0, 100), why: `${roofType.label}, ${roofAgeYears} yrs old` },
  };
  let score = 0;
  for (const p of Object.values(parts)) score += p.value * p.weight / 100;
  score = round(clamp(score, 0, 100));
  const grade = score >= 80 ? "Excellent" : score >= 65 ? "Good" : score >= 50 ? "Workable" : score >= 35 ? "Difficult" : "Poor — fix roof/shade first";
  return { score, grade, parts };
}

export function warningsFor({ roofType, roofAgeYears, shadeLossPct, kwp, sanctionedLoadKw, monthlyUnits, year1HighKwh }) {
  const w = [];
  if (roofType.id === "asbestos") w.push("Fragile/asbestos roof: do not mount panels without structural replacement advice from a licensed engineer.");
  if (roofAgeYears >= 20) w.push("Roof is 20+ years old: waterproofing/structural check before a 25-year asset goes on it.");
  else if (roofAgeYears >= 12) w.push("Roof age 12+ years: get waterproofing inspected; re-roofing later means paying to remove and refit panels.");
  if (shadeLossPct >= 15) w.push(`Shading loss modelled at ${shadeLossPct}% — re-siting rows away from obstacles usually beats adding panels.`);
  if (sanctionedLoadKw > 0 && kwp > sanctionedLoadKw) w.push(`Array ${kwp} kWp exceeds sanctioned load ${sanctionedLoadKw} kW — most DISCOMs cap inverter AC capacity at sanctioned load/contract demand. Enhance load or downsize.`);
  if (monthlyUnits > 0 && year1HighKwh > monthlyUnits * 12 * 1.3) w.push("Generation range exceeds ~130% of annual consumption — surplus export is usually paid well below retail tariff, so a smaller system may pay back faster.");
  return w;
}
