/* Motion system: masked hero, staggered reveals, marquee ticker,
 * magnetic buttons, scroll progress. One rAF owner; everything
 * degrades under prefers-reduced-motion. */
(function () {
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var ticker = document.getElementById("ticker");
  if (ticker) {
    var items = ["~132 GW residential potential vs ~17 GW installed (ISMA, Sep 2026)",
      "PM Surya Ghar: ₹30,000/kW first 2 kW · ₹18,000 third kW · cap ₹78,000",
      "Ranges, not promises", "No installer commissions", "Your data stays in this tab",
      "Society CFA ₹18,000/kW for common facilities", "Check the ₹/kW before you sign"];
    var html = items.map(function (t) { return "<span>" + t + "</span><i>◆</i>"; }).join("");
    ticker.innerHTML = html + html;
    if (reduced) ticker.style.animation = "none";
  }
  document.body.classList.add("ready");
  var io = "IntersectionObserver" in window ? new IntersectionObserver(function (entries) {
    entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 }) : null;
  document.querySelectorAll(".reveal").forEach(function (el, i) {
    el.style.transitionDelay = reduced ? "0ms" : Math.min(i % 4, 3) * 70 + "ms";
    if (io && !reduced) io.observe(el); else el.classList.add("in");
  });
  /* Safety: content must never stay hidden if IO/scroll never fires. */
  setTimeout(function () { document.querySelectorAll(".reveal:not(.in)").forEach(function (el) { el.classList.add("in"); }); }, 4000);
  var progress = document.getElementById("scrollProgress");
  var ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var h = document.documentElement;
      var max = h.scrollHeight - h.clientHeight;
      if (progress) progress.style.transform = "scaleX(" + (max > 0 ? h.scrollTop / max : 0) + ")";
      ticking = false;
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
  if (!reduced && window.matchMedia("(hover:hover) and (pointer:fine)").matches) {
    document.querySelectorAll(".magnetic").forEach(function (el) {
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        el.style.transform = "translate(" + ((e.clientX - r.left) / r.width - 0.5) * 6 + "px," + ((e.clientY - r.top) / r.height - 0.5) * 4 + "px)";
      });
      el.addEventListener("pointerleave", function () { el.style.transform = ""; });
    });
  }
  var clock = document.getElementById("clock");
  function tickClock() {
    if (!clock) return;
    clock.textContent = new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false }) + " IST";
  }
  tickClock(); setInterval(tickClock, 30000);
})();
