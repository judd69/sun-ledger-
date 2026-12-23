/* SunLedger presets — every figure here is a cited range, never a point
 * promise. Sources (checked 23 Dec 2026) are listed in README "Sources"
 * and on the page. City specific-yield ranges anchor on Global Solar Atlas
 * (World Bank / Solargis) modelled values at named reference cities,
 * widened downward for real-roof losses (soiling, wiring, downtime).
 * They are planning ranges, not measurements of any user's roof. */

export const CITIES = [
  { id: "mumbai",    name: "Mumbai",    state: "Maharashtra",    yieldLow: 1420, yieldHigh: 1593, optimumTilt: 22, ghi: "5.2", netMetering: "Net metering + virtual net metering for societies (MERC, 2nd Amendment 2024); surplus settled annually Apr–Mar at MERC generic tariff (₹2.82/kWh FY26–27). Confirm with your DISCOM." },
  { id: "pune",      name: "Pune",      state: "Maharashtra",    yieldLow: 1450, yieldHigh: 1600, optimumTilt: 20, ghi: "5.3", netMetering: "Maharashtra rules as Mumbai: net + virtual net metering; annual settlement. Confirm with MSEDCL." },
  { id: "delhi",     name: "Delhi",     state: "Delhi",          yieldLow: 1370, yieldHigh: 1500, optimumTilt: 26, ghi: "4.7", netMetering: "Group + virtual net metering under DERC Guidelines 2019 (amended since). Export credit and charges change by order — confirm with your DISCOM." },
  { id: "bengaluru", name: "Bengaluru", state: "Karnataka",      yieldLow: 1420, yieldHigh: 1578, optimumTilt: 17, ghi: "5.3", netMetering: "Karnataka DSPV Regulations 2026 cover group/virtual net metering. Confirm current BESCOM practice before sizing." },
  { id: "chennai",   name: "Chennai",   state: "Tamil Nadu",     yieldLow: 1400, yieldHigh: 1550, optimumTilt: 15, ghi: "5.2", netMetering: "Net metering / net billing terms are set by TNERC and TANGEDCO practice; export value is usually below retail tariff. Confirm before sizing." },
  { id: "ahmedabad", name: "Ahmedabad", state: "Gujarat",        yieldLow: 1550, yieldHigh: 1701, optimumTilt: 23, ghi: "5.7", netMetering: "Net metering under GERC regulations; surplus at APPC of commissioning year. Virtual net metering was draft-stage in 2026 sources — confirm status." },
  { id: "jodhpur",   name: "Jodhpur",   state: "Rajasthan",      yieldLow: 1600, yieldHigh: 1746, optimumTilt: 27, ghi: "5.9", netMetering: "Net metering; virtual + group net metering permitted (RERC 3rd Amendment 2025). C&I may fall under net billing — confirm category." },
  { id: "hyderabad", name: "Hyderabad", state: "Telangana",      yieldLow: 1420, yieldHigh: 1540, optimumTilt: 19, ghi: "5.3", netMetering: "Net metering with monthly settlement in published state comparisons; transformer caps apply. Confirm with TSSPDCL." },
  { id: "kolkata",   name: "Kolkata",   state: "West Bengal",    yieldLow: 1280, yieldHigh: 1420, optimumTilt: 24, ghi: "4.6", netMetering: "State terms vary and export value is typically below retail. Confirm with CESC/WBSEDCL before sizing." },
  { id: "kochi",     name: "Kochi",     state: "Kerala",         yieldLow: 1140, yieldHigh: 1370, optimumTilt: 12, ghi: "4.4", netMetering: "Kerala has group/virtual arrangements in notified texts; monsoon yield dip is large. Confirm with KSEB." },
  { id: "lucknow",   name: "Lucknow",   state: "Uttar Pradesh",  yieldLow: 1370, yieldHigh: 1480, optimumTilt: 27, ghi: "4.9", netMetering: "Net metering up to sanctioned load in most published summaries; state top-ups have existed — verify current UPNEDA terms." },
  { id: "guwahati",  name: "Guwahati",  state: "Assam (special-category)", yieldLow: 1080, yieldHigh: 1280, optimumTilt: 26, ghi: "4.1", netMetering: "Special-category state for PM Surya Ghar CFA (higher slabs). Confirm DISCOM net-metering practice locally." },
];

export const ORIENTATIONS = [
  { id: "S",  label: "South",            factor: 1.00 },
  { id: "SE", label: "South-east",       factor: 0.96 },
  { id: "SW", label: "South-west",       factor: 0.96 },
  { id: "E",  label: "East",             factor: 0.86 },
  { id: "W",  label: "West",             factor: 0.86 },
  { id: "NE", label: "North-east",       factor: 0.72 },
  { id: "NW", label: "North-west",       factor: 0.72 },
  { id: "N",  label: "North",            factor: 0.60 },
];

export const ROOF_TYPES = [
  { id: "rcc",     label: "RCC flat terrace",   score: 100, areaPerPanelM2: 3.2, note: "Walkways + row spacing included in area/panel." },
  { id: "pitched", label: "Pitched / sloped",   score: 88,  areaPerPanelM2: 2.4, note: "Flush mount; orientation and tilt are fixed by the slope." },
  { id: "metal",   label: "Metal sheet shed",   score: 76,  areaPerPanelM2: 2.6, note: "Check sheet age, purlin strength and corrosion first." },
  { id: "asbestos",label: "Asbestos / fragile", score: 30,  areaPerPanelM2: 3.2, note: "Do not mount without structural replacement advice." },
];

export const PANEL = { watts: 540, label: "540 Wp module (typical current residential class)" };

/* Illustrative all-India seasonal shape (monsoon dip Jun–Sep).
 * Sums to 1.000. The annual total comes from the city yield range;
 * this only distributes it across months. Labelled illustrative in UI. */
export const MONTH_WEIGHTS = [0.088, 0.085, 0.098, 0.095, 0.098, 0.078, 0.068, 0.072, 0.078, 0.086, 0.080, 0.074];
export const MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

/* CEA CO2 Baseline Database: FY2025-26 weighted average 0.675 kg CO2/kWh
 * (v22.0, Aug 2026); FY2024-25 was 0.710 (v21.0). National average,
 * generation-weighted, excludes T&D losses. */
export const GRID_CO2_KG_PER_KWH = 0.675;

/* Median module degradation 0.5%/yr (Jordan & Kurtz, NREL analytical review). */
export const DEGRADATION_PER_YEAR = 0.005;

/* Indicative turnkey benchmark ranges (₹/kW, before subsidy), Dec 2026
 * published installer comparisons: small residential roughly ₹60k–75k/kW;
 * larger society/SME roofs typically lower per kW. Ranges, not quotes. */
export const QUOTE_BENCHMARKS = [
  { id: "residential", label: "Home (1–10 kW)",        lowPerKw: 55000, highPerKw: 75000 },
  { id: "society",     label: "Housing society (10–100 kW)", lowPerKw: 48000, highPerKw: 65000 },
  { id: "sme",         label: "SME / commercial (10–500 kW)", lowPerKw: 45000, highPerKw: 62000 },
];

export const SOURCES = [
  { label: "ISMA residential rooftop report via pv-magazine, 17 Sep 2026 — ~132 GW potential vs ~17 GW installed (residential)", url: "https://www.pv-magazine.com/2026/09/17/india-could-add-9-15-gw-of-residential-rooftop-solar-annually-through-2030-isma/" },
  { label: "PM Surya Ghar CFA slabs — MNRE guidelines 7 Jun 2024, summarised with slab table", url: "https://ziwake.com/blog/pm-surya-ghar-subsidy-amount" },
  { label: "City specific yield / GHI — Global Solar Atlas (World Bank/Solargis) values via state irradiance guide", url: "https://qbitsenergy.com/blog/solar-irradiance-data-india-statewise/" },
  { label: "CEA grid emission factor 0.675 kg CO2/kWh FY2025-26 (v22.0)", url: "https://zerocarbon.org.in/india-grid-emission-factor" },
  { label: "Net / virtual / group net metering state variation", url: "https://www.solnceenergy.com/blog/net-metering-vs-net-billing-vs-gross-metering" },
  { label: "Degradation 0.5%/yr median — Jordan & Kurtz (NREL), via payback methodology", url: "https://qbitsenergy.com/blog/solar-inverter-payback-period/" },
  { label: "Installer price ranges ₹/kW — 2026 residential EPC comparison", url: "https://gosolarindex.in/blog/top-residential-solar-epc-companies-india-2026" },
  { label: "SolarSquare calculator (competitor)", url: "https://www.solarsquare.in/solar-calculator/" },
  { label: "Freyr Energy calculator (competitor)", url: "https://freyrenergy.com/freyr-solar-calculator-here-is-how-you-can-save-big-with-solar/" },
];
