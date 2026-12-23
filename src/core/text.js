/* Formatting + summary text. English is the UI language; Hinglish exists
 * only as a summary/alert toggle, never as a whole-screen translation. */
export const inr = (v) => "₹" + Math.round(v).toLocaleString("en-IN");
export const num = (v) => Math.round(v).toLocaleString("en-IN");
export const rangeInr = (lo, hi) => `${inr(lo)}–${inr(hi)}`;
export const rangeNum = (lo, hi, unit = "") => `${num(lo)}–${num(hi)}${unit}`;
export const years = (v) => v === null || v === undefined ? "beyond 25 yrs" : `${v} yrs`;
export const pct = (v) => v === null || v === undefined ? "—" : `${(v * 100).toFixed(1)}%`;
export const escapeHtml = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function summaryEn(r) {
  return `Your roof scores ${r.score}/100 (${r.grade}). About ${r.panels} panels (${r.kwp} kWp) fit. ` +
    `Expected generation is roughly ${rangeNum(r.year1LowKwh, r.year1HighKwh)} units in year 1 — a range, because weather, dust and downtime are real. ` +
    `After an estimated subsidy of ${inr(r.subsidy)}, net cost is about ${inr(r.netCost)}, with payback in roughly ${years(r.paybackFastYears)} to ${years(r.paybackSlowYears)} depending on generation and tariff movement. ` +
    `These are planning estimates with assumptions shown, not a savings guarantee. Get a site survey and itemised quotes before signing.`;
}

export function summaryHinglish(r) {
  return `Aapki chhat ka score hai ${r.score}/100 (${r.grade}). Lagbhag ${r.panels} panel (${r.kwp} kWp) fit honge. ` +
    `Pehle saal mein takreeban ${rangeNum(r.year1LowKwh, r.year1HighKwh)} unit bijli banne ka andaaza hai — ye ek range hai, pakki guarantee nahi, kyunki mausam aur dhool ka asar padta hai. ` +
    `Anumaanit subsidy ${inr(r.subsidy)} ke baad kharcha lagbhag ${inr(r.netCost)} padega, aur paisa wapas aane mein takreeban ${years(r.paybackFastYears)} se ${years(r.paybackSlowYears)} lag sakte hain. ` +
    `Sign karne se pehle site survey aur item-wise quote zaroor lein.`;
}

export function reportMarkdown(r, inputs) {
  const lines = [
    `# SunLedger roof report — ${inputs.name || "Unnamed roof"}`,
    ``,
    `Generated ${new Date().toISOString().slice(0, 10)} · Planning estimate, not a quote or savings guarantee.`,
    ``,
    `## Result`,
    `- Suitability: **${r.score}/100 (${r.grade})**`,
    `- Layout: ${r.panels} × 540 Wp panels = **${r.kwp} kWp** on ${num(r.usableSqFt)} sq ft usable`,
    `- Year-1 generation: **${rangeNum(r.year1LowKwh, r.year1HighKwh)} kWh** (range)`,
    `- Estimated central subsidy: **${inr(r.subsidy)}** — ${r.subsidyNote}`,
    `- Net cost after subsidy: **${inr(r.netCost)}** (capex ${inr(r.capex)})`,
    `- Year-1 savings: **${rangeInr(r.year1SavingsLow, r.year1SavingsHigh)}**`,
    `- Payback: **${years(r.paybackFastYears)} – ${years(r.paybackSlowYears)}** · IRR ${pct(r.irrLow)}–${pct(r.irrHigh)} · NPV@8% ${rangeInr(r.npvLow, r.npvHigh)}`,
    `- CO2 avoided: ~${num(r.co2KgLow)}–${num(r.co2KgHigh)} kg/yr at CEA factor ${r.co2Factor} kg/kWh`,
    ``,
    `## Assumptions (audit these)`,
    ...Object.entries(inputs.assumptions || {}).map(([k, v]) => `- ${k}: ${v}`),
    ``,
    `## Warnings`,
    ...(r.warnings.length ? r.warnings.map((w) => `- ${w}`) : ["- None from the model. A site survey can still find problems software cannot."]),
    ``,
    `## Next steps`,
    `1. Confirm sanctioned load and net-metering terms with your DISCOM.`,
    `2. Apply on the PM Surya Ghar national portal (residential/society) before paying a vendor in full.`,
    `3. Collect at least two itemised quotes; run each through the quote checker.`,
    `4. Verify ALMM-listed modules, inverter warranty, structure and waterproofing in writing.`,
  ];
  return lines.join("\n") + "\n";
}
