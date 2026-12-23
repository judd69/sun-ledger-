/* Proposed pricing — a product decision, labelled "proposed" in the UI.
 * Logic: the intelligence layer is static/client-side, so operating cost
 * is near-zero (static hosting + no per-user compute). Pricing therefore
 * charges for portfolio workflow and support, not for arithmetic.
 * No margins are claimed anywhere. */
export const PLANS = [
  { id: "ledger", name: "Ledger", priceInr: 0, period: "forever", tagline: "One roof, full honesty.",
    features: ["Suitability score + generation range", "PM Surya Ghar subsidy + payback/IRR ranges", "Quote sanity checker", "Report export, works offline", "No account, no phone number"] },
  { id: "society", name: "Society", priceInr: 999, period: "per month", tagline: "Every wing, ranked.",
    features: ["CSV portfolio up to 50 roofs", "Aggregation totals + ranked export", "Virtual/group net-metering notes by state", "Committee-ready report pack", "Hinglish summary for resident groups"] },
  { id: "sme", name: "SME / Installer desk", priceInr: 2999, period: "per month", tagline: "Quotes you can defend.",
    features: ["Unlimited roof portfolios", "Quote benchmarking across vendors", "Assumption audit trail on every report", "Offline field packets + sync queue", "Priority support"] },
];
export const PRICING_NOTE = "Proposed pricing. SunLedger runs client-side on static hosting, so the free tier costs almost nothing to operate; paid tiers fund portfolio workflow and support. No installer commissions — the ledger stays independent.";
