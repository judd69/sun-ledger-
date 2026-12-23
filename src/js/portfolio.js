/* Society/SME portfolio: CSV in, ranked aggregation out. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var SAMPLE = [
    "name,city,area_sqft,usable_pct,orientation,tilt_deg,shade_obstacles,roof_type,roof_age_years,monthly_units,tariff_per_kwh,category,houses,sanctioned_load_kw,cost_per_kw,self_consumption_pct,export_per_kwh",
    "Wing A terrace (fictional),mumbai,3200,64,S,18,2,rcc,9,5200,9.5,society,48,70,58000,74,2.82",
    "Wing B terrace (fictional),mumbai,2600,58,SW,18,4,rcc,12,4100,9.5,society,40,60,58000,70,2.82",
    "Clubhouse roof (fictional),mumbai,1400,70,S,15,1,rcc,6,1800,10.2,society,48,35,60000,82,2.82",
    "Warehouse shed (fictional),pune,9000,78,S,12,0,metal,7,9500,8.8,sme,0,120,52000,88,2.8",
    "Old annexe (fictional),mumbai,1100,45,NE,20,5,rcc,24,900,9.5,society,24,25,62000,60,2.82",
  ].join("\n");
  var lastRoofs = [];
  $("csvInput").value = SAMPLE;

  function run() {
    var parsed = parseCsv($("csvInput").value);
    var out = analyseRoofs(parsed.records);
    lastRoofs = out.roofs;
    var t = out.totals;
    $("portfolioStatus").textContent = t.roofs + " roofs ranked" + (out.errors.length ? " · " + out.errors.length + " row errors" : "");
    $("csvErrors").innerHTML = out.errors.map(function (e) { return '<p class="warn">⚠ ' + escapeHtml(e) + "</p>"; }).join("");
    function kpi(label, value, sub) { return '<div class="kpi"><span>' + label + "</span><b>" + value + "</b><small>" + sub + "</small></div>"; }
    $("portfolioTotals").innerHTML = [
      kpi("Aggregate capacity", t.kwp + " kWp", t.panels + " panels across " + t.roofs + " roofs"),
      kpi("Year-1 generation", rangeNum(t.year1LowKwh, t.year1HighKwh), "kWh range"),
      kpi("Estimated subsidy", inr(t.subsidy), "central CFA only; portal decides"),
      kpi("Net cost", inr(t.netCost), "after estimated subsidy"),
    ].join("");
    $("rankTable").querySelector("tbody").innerHTML = out.roofs.map(function (r, i) {
      return "<tr><td>" + (i + 1) + "</td><td><strong>" + escapeHtml(r.name) + "</strong><br><small>" + escapeHtml(r.city) + " · " + r.category + "</small></td>" +
        '<td><span class="score-pill">' + r.score + "</span><br><small>" + escapeHtml(r.grade) + "</small></td>" +
        "<td>" + r.kwp + "</td><td>" + rangeNum(r.year1LowKwh, r.year1HighKwh) + "</td><td>" + inr(r.netCost) + "</td>" +
        "<td>" + years(r.paybackFastYears) + "–" + years(r.paybackSlowYears) + "</td></tr>";
    }).join("") || '<tr><td colspan="7">No valid roofs yet — check the CSV.</td></tr>';
  }
  $("runCsv").addEventListener("click", run);
  $("csvFile").addEventListener("change", function () {
    var f = $("csvFile").files[0]; if (!f) return;
    f.text().then(function (text) { $("csvInput").value = text; run(); });
  });
  $("exportCsv").addEventListener("click", function () {
    window.SunLedger.download("sunledger-ranked-roofs.csv", roofsToCsv(lastRoofs), "text/csv");
  });
  run();
})();
