/* Quote checker, offline packet queue, pricing, checklist, FAQ, sources. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  $("qCategory").innerHTML = QUOTE_BENCHMARKS.map(function (b) {
    return '<option value="' + b.id + '">' + escapeHtml(b.label) + " · " + inr(b.lowPerKw) + "–" + inr(b.highPerKw) + "/kW</option>";
  }).join("");
  function quote() {
    var bench = QUOTE_BENCHMARKS.find(function (b) { return b.id === $("qCategory").value; }) || QUOTE_BENCHMARKS[0];
    var out = quoteCheck({ quoteRupees: parseFloat($("qQuote").value) || 0, kwp: parseFloat($("qKwp").value) || 0, benchmark: bench });
    $("quoteOut").innerHTML = out
      ? '<div class="quote-verdict"><b>' + inr(out.perKw) + "/kW</b><span>" + (out.vsMidPct >= 0 ? "+" : "") + out.vsMidPct + "% vs band midpoint</span></div>" +
        "<h3>" + escapeHtml(out.verdict) + "</h3><p>" + escapeHtml(out.detail) + "</p>" +
        '<p class="hint">Benchmark: published 2026 installer comparisons, before subsidy. GST treatment, structure type and AMC bundling move real quotes — demand line items.</p>'
      : "<p>Enter a quote and system size.</p>";
  }
  ["qQuote", "qKwp", "qCategory"].forEach(function (id) { $(id).addEventListener("input", quote); });
  quote();

  /* Offline queue: localStorage packets, exported as a sync JSON. */
  var KEY = "sunledger.packets.v1";
  function packets() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function save(list) { try { localStorage.setItem(KEY, JSON.stringify(list)); } catch (e) { /* storage full/blocked: queue stays in-memory for the session */ } renderQueue(); }
  function renderQueue() {
    var list = packets();
    $("queueStatus").textContent = list.length + (list.length === 1 ? " packet" : " packets");
    var sync = $("syncStatus");
    if (sync) sync.textContent = (navigator.onLine ? "● online" : "○ offline") + " · queue " + list.length;
    $("queueList").innerHTML = list.length
      ? list.map(function (p, i) { return "<li><span>" + escapeHtml(p.name) + "</span><small>" + escapeHtml(p.queuedAt) + '</small><button type="button" data-drop="' + i + '" aria-label="Remove packet">×</button></li>'; }).join("")
      : '<li class="empty">Queue is empty. Generate a report above and queue it before heading to the terrace.</li>';
    $("queueList").querySelectorAll("[data-drop]").forEach(function (btn) {
      btn.addEventListener("click", function () { var l = packets(); l.splice(Number(btn.dataset.drop), 1); save(l); });
    });
  }
  $("queuePacket").addEventListener("click", function () {
    var list = packets();
    list.push({ name: window.SunLedger.currentName(), queuedAt: new Date().toISOString(), reportMarkdown: window.SunLedger.currentReport() });
    save(list);
    $("queueStatus").scrollIntoView({ behavior: "smooth", block: "center" });
  });
  $("exportQueue").addEventListener("click", function () {
    window.SunLedger.download("sunledger-sync-packets.json", JSON.stringify({ exportedAt: new Date().toISOString(), packets: packets() }, null, 2), "application/json");
  });
  $("clearQueue").addEventListener("click", function () { save([]); });
  window.addEventListener("online", renderQueue);
  window.addEventListener("offline", renderQueue);
  renderQueue();

  $("pricingNote").textContent = PRICING_NOTE;
  $("plans").innerHTML = PLANS.map(function (p, i) {
    return '<article class="plan' + (i === 1 ? " featured" : "") + '"><h3>' + escapeHtml(p.name) + '</h3><p class="tag">' + escapeHtml(p.tagline) + "</p>" +
      '<div class="price">' + (p.priceInr === 0 ? "₹0" : inr(p.priceInr)) + "<small> " + escapeHtml(p.period) + "</small></div><ul>" +
      p.features.map(function (f) { return "<li>" + escapeHtml(f) + "</li>"; }).join("") + "</ul></article>";
  }).join("");

  var CHECKS = [
    "Confirm sanctioned load / contract demand headroom with your DISCOM",
    "Verify net, virtual or group net-metering terms for your state and category",
    "Apply on the PM Surya Ghar national portal before paying a vendor in full (home/society)",
    "Collect at least two itemised quotes and run each through the quote checker",
    "Verify ALMM-listed modules, inverter brand and warranty years in writing",
    "Structural + waterproofing sign-off for the terrace, especially if 12+ years old",
    "Written scope: structure gauge, cabling, earthing, lightning protection, DISCOM fees, GST lines",
    "Commissioning, net-meter installation and subsidy DBT tracking after go-live",
  ];
  $("checklist").innerHTML = CHECKS.map(function (c, i) {
    return '<li><label><input type="checkbox" data-check="' + i + '"> <span>' + escapeHtml(c) + "</span></label></li>";
  }).join("");
  $("checklist").addEventListener("change", function () {
    var done = $("checklist").querySelectorAll("input:checked").length;
    $("checkProgress").textContent = done + " / " + CHECKS.length;
  });

  var FAQ = [
    ["Is the subsidy guaranteed if SunLedger shows it?", "No. SunLedger applies the published MNRE slabs to your inputs. Eligibility, vendor empanelment, DISCOM approval and DBT release are decided on the PM Surya Ghar portal and by your DISCOM. Treat the figure as a planning estimate and verify before paying."],
    ["Why a range instead of one savings number?", "Because generation depends on weather, dust, downtime and shading, and savings depend on tariff slabs, fixed charges and how much you self-consume. A single number hides all of that. The range shows the low case (flat tariffs) and high case (3%/yr tariff rise) so a committee can decide with eyes open."],
    ["How much roof does 1 kW need?", "Roughly 90–110 sq ft of usable, shadow-free area per kWp on a flat RCC terrace once walkways and row spacing are included. SunLedger models 3.2 m² per 540 Wp panel on RCC, less for flush pitched roofs."],
    ["Society common load vs individual flats — which subsidy?", "Housing societies/RWAs get ₹18,000/kW for common facilities, capped at 3 kW per house and 500 kW total. Individual homes get the residential slabs up to ₹78,000. Virtual/group net metering can share one plant across flats where the state allows it — check your state note in the ledger."],
    ["What if my quote is far below the benchmark?", "Interrogate scope before celebrating: module ALMM listing, inverter brand, structure thickness, whether net-metering and DISCOM charges are included, and how GST is itemised. Cheap quotes often exclude exactly the items that matter in year 6."],
    ["Does SunLedger sell panels or take commissions?", "No. It is an independent, open-source ledger. That independence is the product: the maths has no reason to flatter a vendor."],
    ["Where does my data go?", "Nowhere. The model runs in your browser; queued packets sit in localStorage on your device until you export them. There is no account and no analytics in this build."],
  ];
  $("faqList").innerHTML = FAQ.map(function (f) {
    return "<details><summary>" + escapeHtml(f[0]) + "</summary><p>" + escapeHtml(f[1]) + "</p></details>";
  }).join("");
  $("sourceList").innerHTML = SOURCES.map(function (s) {
    return '<li><a href="' + s.url + '" target="_blank" rel="noopener">' + escapeHtml(s.label) + "</a></li>";
  }).join("");
})();
