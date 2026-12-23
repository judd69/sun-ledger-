/* CSV import for society/SME roof portfolios. Deliberately small,
 * dependency-free RFC-4180-ish parser: quoted fields, embedded commas,
 * CRLF. Bad rows are reported, never silently dropped. */
import { CITIES, ORIENTATIONS, ROOF_TYPES, PANEL } from "./presets.js";
import { panelLayout, generationRange, suitabilityScore, shadingLossPct } from "./solar.js";
import { financeRange } from "./finance.js";

export function parseCsv(text) {
  const rows = [];
  let row = [], field = "", inQuotes = false;
  const src = String(text || "").replace(/^\uFEFF/, "");
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (inQuotes) {
      if (c === '"') { if (src[i + 1] === '"') { field += '"'; i++; } else inQuotes = false; }
      else field += c;
    } else if (c === '"') inQuotes = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else field += c;
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  if (!rows.length) return { headers: [], records: [] };
  const headers = rows[0].map((h) => h.trim().toLowerCase().replace(/\s+/g, "_"));
  const records = rows.slice(1).map((r) => {
    const rec = {};
    headers.forEach((h, i) => { rec[h] = (r[i] ?? "").trim(); });
    return rec;
  });
  return { headers, records };
}

const numVal = (v, fallback) => { const n = parseFloat(String(v ?? "").replace(/[₹,]/g, "")); return Number.isFinite(n) ? n : fallback; };
const findCity = (v) => CITIES.find((c) => c.id === String(v || "").toLowerCase() || c.name.toLowerCase() === String(v || "").toLowerCase()) || CITIES[0];
const findOrientation = (v) => ORIENTATIONS.find((o) => o.id === String(v || "S").toUpperCase()) || ORIENTATIONS[0];

/* Expected columns (see examples/):
 * name,city,area_sqft,usable_pct,orientation,tilt_deg,shade_obstacles,
 * roof_type,roof_age_years,monthly_units,tariff_per_kwh,category,houses,
 * sanctioned_load_kw,cost_per_kw,self_consumption_pct,export_per_kwh
 * Only name + area_sqft are required; the rest default transparently. */
export function analyseRoofs(records) {
  const roofs = [], errors = [];
  records.forEach((r, idx) => {
    const name = r.name || `Roof ${idx + 1}`;
    const area = numVal(r.area_sqft, NaN);
    if (!Number.isFinite(area) || area <= 0) { errors.push(`Row ${idx + 2} (${name}): area_sqft missing or not a positive number — skipped.`); return; }
    const city = findCity(r.city);
    const orientation = findOrientation(r.orientation);
    const roofType = ROOF_TYPES.find((t) => t.id === String(r.roof_type || "rcc").toLowerCase()) || ROOF_TYPES[0];
    const usablePct = numVal(r.usable_pct, 65);
    const tiltDeg = numVal(r.tilt_deg, city.optimumTilt);
    const obstacles = Array.from({ length: Math.max(0, Math.round(numVal(r.shade_obstacles, 0))) }, () => ({ severity: "medium" }));
    const shadeLossPct = shadingLossPct(obstacles);
    const layout = panelLayout({ areaSqFt: area, usablePct, roofType, panelWatts: PANEL.watts });
    const gen = generationRange({ kwp: layout.kwp, city, azimuthFactor: orientation.factor, tiltDeg, shadeLossPct });
    const score = suitabilityScore({ areaSqFt: area, usablePct, azimuthFactor: orientation.factor, tiltDeg, city, shadeLossPct, roofType, roofAgeYears: numVal(r.roof_age_years, 5) });
    const category = ["residential", "society", "sme"].includes(String(r.category || "").toLowerCase()) ? String(r.category).toLowerCase() : "society";
    const fin = financeRange({
      category, kwp: layout.kwp, houses: numVal(r.houses, 0), specialCategory: /special/.test(city.state),
      costPerKw: numVal(r.cost_per_kw, 60000), year1LowKwh: gen.year1LowKwh, year1HighKwh: gen.year1HighKwh,
      selfConsumptionPct: numVal(r.self_consumption_pct, 70), tariffPerKwh: numVal(r.tariff_per_kwh, 8), exportPerKwh: numVal(r.export_per_kwh, 2.8),
    });
    roofs.push({ name, city: city.name, category, areaSqFt: area, panels: layout.panels, kwp: layout.kwp,
      score: score.score, grade: score.grade, shadeLossPct,
      year1LowKwh: gen.year1LowKwh, year1HighKwh: gen.year1HighKwh,
      netCost: fin.netCost, subsidy: fin.subsidy.amount,
      paybackFastYears: fin.paybackFastYears, paybackSlowYears: fin.paybackSlowYears,
      monthlyUnits: numVal(r.monthly_units, 0) });
  });
  roofs.sort((a, b) => b.score - a.score || b.kwp - a.kwp);
  const totals = roofs.reduce((t, r) => ({
    roofs: t.roofs + 1, kwp: +(t.kwp + r.kwp).toFixed(2), panels: t.panels + r.panels,
    year1LowKwh: t.year1LowKwh + r.year1LowKwh, year1HighKwh: t.year1HighKwh + r.year1HighKwh,
    netCost: t.netCost + r.netCost, subsidy: t.subsidy + r.subsidy,
  }), { roofs: 0, kwp: 0, panels: 0, year1LowKwh: 0, year1HighKwh: 0, netCost: 0, subsidy: 0 });
  return { roofs, errors, totals };
}

export function roofsToCsv(roofs) {
  const head = "rank,name,city,category,area_sqft,panels,kwp,score,grade,shade_loss_pct,year1_kwh_low,year1_kwh_high,subsidy_inr,net_cost_inr,payback_fast_years,payback_slow_years";
  const esc = (v) => /[",\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : String(v);
  const lines = roofs.map((r, i) => [i + 1, r.name, r.city, r.category, r.areaSqFt, r.panels, r.kwp, r.score, r.grade, r.shadeLossPct,
    r.year1LowKwh, r.year1HighKwh, r.subsidy, r.netCost, r.paybackFastYears ?? "", r.paybackSlowYears ?? ""].map(esc).join(","));
  return [head, ...lines].join("\n") + "\n";
}
