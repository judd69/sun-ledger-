/* Ledger desk: wires inputs to the pure core model and renders every
 * output from one recompute, so hero card, chart, layout and money can
 * never disagree. Shared-scope bundle contract: core functions above. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var lang = "en", last = null;
  function fillSelect(el, items, value, label) {
    el.innerHTML = items.map(function (it) { return '<option value="' + value(it) + '">' + escapeHtml(label(it)) + "</option>"; }).join("");
  }
  fillSelect($("inCity"), CITIES, function (c) { return c.id; }, function (c) { return c.name + " · " + c.state; });
  fillSelect($("inOrientation"), ORIENTATIONS, function (o) { return o.id; }, function (o) { return o.label; });
  fillSelect($("inRoofType"), ROOF_TYPES, function (r) { return r.id; }, function (r) { return r.label; });
  $("inCity").value = "mumbai";
  var v = function (id) { return parseFloat($(id).value) || 0; };

  function compute() {
    var city = CITIES.find(function (c) { return c.id === $("inCity").value; }) || CITIES[0];
    var orientation = ORIENTATIONS.find(function (o) { return o.id === $("inOrientation").value; }) || ORIENTATIONS[0];
    var roofType = ROOF_TYPES.find(function (r) { return r.id === $("inRoofType").value; }) || ROOF_TYPES[0];
    var obstacles = []
      .concat(Array.from({ length: Math.max(0, v("inShadeLight")) }, function () { return { severity: "light" }; }))
      .concat(Array.from({ length: Math.max(0, v("inShadeMed")) }, function () { return { severity: "medium" }; }))
      .concat(Array.from({ length: Math.max(0, v("inShadeHeavy")) }, function () { return { severity: "heavy" }; }));
    var shadeLossPct = shadingLossPct(obstacles);
    var layout = panelLayout({ areaSqFt: v("inArea"), usablePct: v("inUsable"), roofType: roofType, panelWatts: PANEL.watts });
    var gen = generationRange({ kwp: layout.kwp, city: city, azimuthFactor: orientation.factor, tiltDeg: v("inTilt"), shadeLossPct: shadeLossPct });
    var score = suitabilityScore({ areaSqFt: v("inArea"), usablePct: v("inUsable"), azimuthFactor: orientation.factor, tiltDeg: v("inTilt"), city: city, shadeLossPct: shadeLossPct, roofType: roofType, roofAgeYears: v("inRoofAge") });
    var fin = financeRange({ category: $("inCategory").value, kwp: layout.kwp, houses: v("inHouses"), specialCategory: $("inSpecial").checked,
      costPerKw: v("inCostPerKw") || 60000, year1LowKwh: gen.year1LowKwh, year1HighKwh: gen.year1HighKwh,
      selfConsumptionPct: v("inSelf"), tariffPerKwh: v("inTariff"), exportPerKwh: v("inExport") });
    var warn = warningsFor({ roofType: roofType, roofAgeYears: v("inRoofAge"), shadeLossPct: shadeLossPct, kwp: layout.kwp,
      sanctionedLoadKw: v("inSanctioned"), monthlyUnits: v("inUnits"), year1HighKwh: gen.year1HighKwh });
    var co2Low = co2Avoided(gen.year1LowKwh), co2High = co2Avoided(gen.year1HighKwh);
    last = { city: city, orientation: orientation, roofType: roofType, shadeLossPct: shadeLossPct, layout: layout, gen: gen, score: score, fin: fin, warn: warn, co2Low: co2Low, co2High: co2High };
    render();
  }

  function kpi(label, value, sub) {
    return '<div class="kpi"><span>' + label + '</span><b>' + value + '</b><small>' + sub + "</small></div>";
  }

  function render() {
    var r = last, fin = r.fin;
    $("heroRoofName").textContent = $("inName").value || "Your roof";
    $("heroScore").textContent = r.score.score + " / 100 · " + r.score.grade;
    $("heroKwp").textContent = r.layout.kwp;
    $("heroLine").textContent = r.layout.panels + " panels · " + rangeNum(r.gen.year1LowKwh, r.gen.year1HighKwh) + " units in year 1 (range) · payback " + years(fin.paybackFastYears) + "–" + years(fin.paybackSlowYears) + ".";
    var maxM = Math.max.apply(null, r.gen.monthlyHigh.concat([1]));
    $("heroBars").innerHTML = r.gen.monthlyHigh.map(function (m, i) {
      return '<i style="height:' + Math.max(8, m / maxM * 100) + '%" title="' + MONTHS[i] + '"></i>';
    }).join("");
    $("scoreNum").textContent = r.score.score;
    $("scoreGrade").textContent = r.score.grade;
    $("scoreRing").style.setProperty("--p", r.score.score);
    $("scoreParts").innerHTML = Object.keys(r.score.parts).map(function (k) {
      var p = r.score.parts[k];
      return '<div class="part"><span>' + k + '</span><div class="bar"><i style="width:' + Math.round(p.value) + '%"></i></div><small>' + escapeHtml(p.why) + "</small></div>";
    }).join("");
    $("kpiGrid").innerHTML = [
      kpi("Panels that fit", r.layout.panels + " × 540 Wp", r.layout.kwp + " kWp on " + num(r.layout.usableSqFt) + " sq ft usable"),
      kpi("Year-1 generation", rangeNum(r.gen.year1LowKwh, r.gen.year1HighKwh), "kWh range · derate ×" + r.gen.derate),
      kpi("25-yr generation", rangeNum(lifetimeGeneration(r.gen.year1LowKwh), lifetimeGeneration(r.gen.year1HighKwh)), "kWh at 0.5%/yr degradation"),
      kpi("Central subsidy (est.)", inr(fin.subsidy.amount), escapeHtml(fin.subsidy.note)),
      kpi("Net cost after subsidy", inr(fin.netCost), "capex " + inr(fin.capex) + " at " + inr(v("inCostPerKw")) + "/kW"),
      kpi("Year-1 savings", rangeInr(fin.year1SavingsLow, fin.year1SavingsHigh), v("inSelf") + "% self-consumed @ " + "₹" + v("inTariff") + "/kWh"),
      kpi("Payback", years(fin.paybackFastYears) + " – " + years(fin.paybackSlowYears), "fast = high gen + 3% tariff rise; slow = low gen, flat tariff"),
      kpi("IRR / NPV@8%", pct(fin.irrLow) + "–" + pct(fin.irrHigh), "NPV " + rangeInr(fin.npvLow, fin.npvHigh)),
      kpi("CO₂ avoided", num(r.co2Low.kg) + "–" + num(r.co2High.kg) + " kg/yr", "CEA factor " + GRID_CO2_KG_PER_KWH + " kg/kWh (FY2025-26)"),
    ].join("");
    $("monthChart").innerHTML = r.gen.monthlyHigh.map(function (hi, i) {
      var lo = r.gen.monthlyLow[i];
      return '<div class="col"><div class="col-bar"><i class="hi" style="height:' + (hi / maxM * 100) + '%"></i><i class="lo" style="height:' + (lo / maxM * 100) + '%"></i></div><span>' + MONTHS[i] + "</span><small>" + num(lo) + "–" + num(hi) + "</small></div>";
    }).join("");
    var cols = Math.max(1, Math.ceil(Math.sqrt(r.layout.panels * 1.6)));
    $("layoutViz").style.setProperty("--cols", cols);
    $("layoutViz").innerHTML = Array.from({ length: Math.min(r.layout.panels, 240) }, function () { return "<i></i>"; }).join("");
    $("layoutNote").textContent = "Schematic only — " + r.layout.panels + " panels at " + r.layout.areaPerPanelM2 + " m²/panel incl. spacing (" + r.roofType.note + ") A site survey draws the real layout around tanks, parapets and access.";
    var summaryInput = { score: r.score.score, grade: r.score.grade, panels: r.layout.panels, kwp: r.layout.kwp,
      year1LowKwh: r.gen.year1LowKwh, year1HighKwh: r.gen.year1HighKwh, subsidy: fin.subsidy.amount, netCost: fin.netCost,
      paybackFastYears: fin.paybackFastYears, paybackSlowYears: fin.paybackSlowYears };
    $("summaryText").textContent = lang === "hi" ? summaryHinglish(summaryInput) : summaryEn(summaryInput);
    $("warnings").innerHTML = r.warn.map(function (w) { return '<p class="warn">⚠ ' + escapeHtml(w) + "</p>"; }).join("");
    $("assumptionList").innerHTML = [
      "City yield range " + r.city.yieldLow + "–" + r.city.yieldHigh + " kWh/kWp/yr (" + r.city.name + ", GHI ~" + r.city.ghi + " kWh/m²/day) anchored on Global Solar Atlas modelled values, widened down for real-roof losses.",
      "Orientation × tilt derate and " + r.shadeLossPct + "% shading loss combine to ×" + r.gen.derate + ". Shading: light 3%, medium 7%, heavy 14% per obstacle, combined multiplicatively, capped 40%.",
      "Monthly shape is an illustrative all-India distribution (monsoon dip); the annual range is the modelled quantity.",
      "Degradation 0.5%/yr (NREL median). Maintenance 1% of capex/yr; inverter replacement ₹6,000/kW in year 12.",
      "Payback/IRR range: low scenario = low generation + flat tariffs; high = high generation + 3%/yr tariff escalation. Fixed charges, slab effects and taxes are not modelled — your bill decides.",
      "Net metering: " + r.city.netMetering,
      "Subsidy is an eligibility estimate from MNRE slabs; the portal/DISCOM decides. You fund the full quote first; CFA arrives by DBT after commissioning.",
    ].map(function (a) { return "<li>" + escapeHtml(a) + "</li>"; }).join("");
  }

  function reportData() {
    var r = last, fin = r.fin;
    return { name: $("inName").value, assumptions: {
        City: r.city.name + " (" + r.city.state + ")", Category: $("inCategory").value,
        "Roof": v("inArea") + " sq ft, " + v("inUsable") + "% usable, " + r.roofType.label + ", " + v("inRoofAge") + " yrs",
        "Direction/tilt": r.orientation.label + " / " + v("inTilt") + "° (optimum " + r.city.optimumTilt + "°)",
        "Shading loss": r.shadeLossPct + "%", "Tariff/export": "₹" + v("inTariff") + " / ₹" + v("inExport") + " per kWh",
        "Self-consumption": v("inSelf") + "%", "Cost": inr(v("inCostPerKw")) + "/kW",
        "Net metering note": r.city.netMetering },
      result: { score: r.score.score, grade: r.score.grade, panels: r.layout.panels, kwp: r.layout.kwp,
        usableSqFt: r.layout.usableSqFt, year1LowKwh: r.gen.year1LowKwh, year1HighKwh: r.gen.year1HighKwh,
        subsidy: fin.subsidy.amount, subsidyNote: fin.subsidy.note, netCost: fin.netCost, capex: fin.capex,
        year1SavingsLow: fin.year1SavingsLow, year1SavingsHigh: fin.year1SavingsHigh,
        paybackFastYears: fin.paybackFastYears, paybackSlowYears: fin.paybackSlowYears,
        irrLow: fin.irrLow, irrHigh: fin.irrHigh, npvLow: fin.npvLow, npvHigh: fin.npvHigh,
        co2KgLow: r.co2Low.kg, co2KgHigh: r.co2High.kg, co2Factor: GRID_CO2_KG_PER_KWH, warnings: r.warn } };
  }

  function download(filename, text, type) {
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: type || "text/plain" }));
    a.download = filename; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 400);
  }
  window.SunLedger = window.SunLedger || {};
  window.SunLedger.download = download;
  window.SunLedger.currentReport = function () { var d = reportData(); return reportMarkdown(d.result, d); };
  window.SunLedger.currentName = function () { return $("inName").value || "roof"; };

  $("exportReport").addEventListener("click", function () {
    download("sunledger-report.md", window.SunLedger.currentReport(), "text/markdown");
  });
  $("langEn").addEventListener("click", function () { lang = "en"; $("langEn").classList.add("on"); $("langHi").classList.remove("on"); render(); });
  $("langHi").addEventListener("click", function () { lang = "hi"; $("langHi").classList.add("on"); $("langEn").classList.remove("on"); render(); });
  $("ledgerForm").addEventListener("input", compute);
  $("ledgerForm").addEventListener("submit", function (e) { e.preventDefault(); });
  compute();
})();
