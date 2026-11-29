(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };


  $("year").textContent = new Date().getFullYear();

  /* Menu: drawer up to 1180px. Closed drawer is inert; while open, the rest is inert. */
  var hamburger = $("hamburger");
  var nav = $("mainNav");
  var drawerQuery = window.matchMedia("(max-width: 1180px)");
  var behind = document.querySelectorAll("main, .footer, .header .brand, .header__actions, .to-top, .skip");
  var isOpen = function () { return nav.classList.contains("is-open"); };
  var setMenu = function (open, returnFocus) {
    nav.classList.toggle("is-open", open);
    document.body.classList.toggle("menu-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    hamburger.setAttribute("aria-expanded", open ? "true" : "false");
    behind.forEach(function (el) { el.inert = open; });
    nav.inert = drawerQuery.matches && !open;
    if (open) $("navClose").focus({ preventScroll: true });
    else if (returnFocus) hamburger.focus({ preventScroll: true });
  };
  hamburger.addEventListener("click", function () { setMenu(!isOpen(), true); });
  $("navClose").addEventListener("click", function () { setMenu(false, true); });
  $("navBackdrop").addEventListener("click", function () { setMenu(false, true); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && isOpen()) setMenu(false, true);
  });
  nav.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () { if (isOpen()) setMenu(false, false); });
  });
  drawerQuery.addEventListener("change", function () { setMenu(false, false); });
  // On load only the closed drawer needs marking; a full setMenu would restyle the whole page.
  nav.inert = drawerQuery.matches;

  /* Back to top */
  var toTop = $("toTop");
  window.addEventListener("scroll", function () {
    toTop.classList.toggle("is-visible", window.scrollY > 700);
  }, { passive: true });
  toTop.addEventListener("click", function () {
    if (window.__lenis) window.__lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  });

  /* Search: the sentence filters the listing cards on this page */
  var form = $("searchForm");
  var fields = form.elements;
  var cards = document.querySelectorAll("#listingsGrid .card");
  var fold = function (text) {
    return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  };
  // Rent is asked in thousand Ft per month, sale in million Ft.
  var syncUnit = function () {
    var rent = fields.deal.value === "kiado";
    form.classList.toggle("is-rent", rent);
    fields.price.setAttribute("aria-label", rent ? "Legmagasabb bérleti díj, ezer forint havonta" : "Legmagasabb ár, millió forint");
  };
  var applySearch = function () {
    var deal = fields.deal.value;
    var type = fields.type.value;
    var place = fold(fields.loc.value);
    var max = parseFloat(fields.price.value.replace(",", ".").replace(/[^0-9.]/g, ""));
    if (deal === "kiado") max = max / 1000;
    var filtered = Boolean(deal || type || place || !isNaN(max));
    var found = 0;
    cards.forEach(function (card) {
      var tags = card.getAttribute("data-tags").split(" ");
      var text = fold(card.querySelector("h3").textContent + " " + card.querySelector(".card__loc").textContent);
      var match =
        (!deal || tags.indexOf(deal) !== -1) &&
        (!type || tags.indexOf(type) !== -1) &&
        (!place || text.indexOf(place) !== -1) &&
        (isNaN(max) || parseFloat(card.getAttribute("data-price")) <= max);
      card.classList.toggle("is-hidden", !match);
      if (match) found++;
    });
    $("listingsEmpty").hidden = found !== 0;
    $("listingsCount").textContent = filtered ? found + " találat" : "";
    $("listingsReset").hidden = !filtered;
    // Cards moved: let the motion layer re-measure.
    document.dispatchEvent(new CustomEvent("layout-changed"));
  };
  var showResults = function () {
    var target = $("ingatlanok");
    if (window.__lenis) window.__lenis.scrollTo(target);
    else target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
  };
  form.addEventListener("change", function (e) {
    if (e.target.name === "deal") { fields.price.value = ""; syncUnit(); }
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    applySearch();
    showResults();
  });
  $("listingsReset").addEventListener("click", function () {
    form.reset();
    syncUnit();
    applySearch();
  });
  // Tapping one of the three homes runs that search.
  document.querySelectorAll("[data-search-type]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      form.reset();
      syncUnit();
      fields.type.value = btn.dataset.searchType;
      fields.loc.value = btn.dataset.searchLoc;
      applySearch();
      showResults();
    });
  });
  syncUnit();

  /* Booking: no past dates */
  var date = $("bookingDate");
  var now = new Date();
  date.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  var checkDate = function () {
    var past = date.value !== "" && date.value < date.min;
    date.setCustomValidity(past ? "Kérjük, mai vagy későbbi napot válasszon." : "");
  };
  date.addEventListener("input", checkDate);
  date.addEventListener("change", checkDate);

  /* Demo forms: nothing is sent */
  document.querySelectorAll("form[data-demo]").forEach(function (f) {
    var status = f.querySelector(".form-status") || f.parentElement.querySelector(".form-status");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      f.reset();
      status.textContent = f.getAttribute("data-demo");
    });
    f.addEventListener("input", function () { status.textContent = ""; });
  });

  /* Favourite hearts */
  document.querySelectorAll(".like").forEach(function (btn) {
    btn.addEventListener("click", function () {
      btn.setAttribute("aria-pressed", btn.classList.toggle("is-liked") ? "true" : "false");
    });
  });

  /* Demo social buttons: a small pop, nothing opens */
  document.querySelectorAll(".social-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      btn.classList.remove("is-popping");
      void btn.offsetWidth;
      btn.classList.add("is-popping");
    });
    btn.addEventListener("animationend", function () { btn.classList.remove("is-popping"); });
  });

  /* Loan calculator */
  var inputs = [$("calcAmount"), $("calcYears"), $("calcRate")];
  var updateCalc = function () {
    var principal = (parseFloat(inputs[0].value) || 0) * 1000000;
    var months = (parseFloat(inputs[1].value) || 0) * 12;
    var rate = (parseFloat(inputs[2].value) || 0) / 100 / 12;
    var payment = 0;
    if (principal > 0 && months > 0) {
      payment = rate === 0 ? principal / months
        : principal * rate * Math.pow(1 + rate, months) / (Math.pow(1 + rate, months) - 1);
    }
    $("calcResult").dataset.value = Math.round(payment); // the motion layer counts up to this
    $("calcResult").textContent = Math.round(payment).toLocaleString("hu-HU") + " Ft";
  };
  inputs.forEach(function (el) { el.addEventListener("input", updateCalc); });
  // The browser may restore earlier values on reload.
  if (inputs.some(function (el) { return el.value !== el.defaultValue; })) updateCalc();

  /* FAQ: answers open and close with a smooth height change */
  if (!reduceMotion && Element.prototype.animate) {
    document.querySelectorAll(".faq details").forEach(function (item) {
      var summary = item.querySelector("summary");
      var running = null;
      var closing = false;
      summary.addEventListener("click", function (e) {
        e.preventDefault();
        var from = item.offsetHeight;
        if (running) running.cancel();
        var open = !item.open || closing;
        closing = !open;
        item.open = true;
        item.classList.toggle("is-closing", closing);
        var border = item.offsetHeight - item.clientHeight;
        var to = open ? item.offsetHeight : summary.offsetHeight + border;
        item.style.overflow = "hidden";
        running = item.animate({ height: [from + "px", to + "px"] }, { duration: 600, easing: "cubic-bezier(.215,.61,.355,1)" });
        running.onfinish = function () {
          if (closing) item.open = false;
          closing = false;
          running = null;
          item.classList.remove("is-closing");
          item.style.overflow = "";
          document.dispatchEvent(new CustomEvent("layout-changed"));
        };
      });
    });
  }

  /* Scroll motion is fetched on the first sign of a visitor, so it never delays the first view.
     The hero's own entrance is plain CSS. */
  if (!reduceMotion) {
    var signs = ["pointerdown", "pointermove", "touchstart", "wheel", "scroll", "keydown"];
    var loadMotion = function () {
      signs.forEach(function (name) { window.removeEventListener(name, loadMotion); });
      var files = ["vendor/gsap.min.js", "vendor/ScrollTrigger.min.js"];
      if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) files.push("vendor/lenis.min.js");
      files.push("js/motion.js?v=4");
      files.forEach(function (src) {
        var s = document.createElement("script");
        s.src = src;
        s.async = false; // keep order
        document.body.appendChild(s);
      });
    };
    signs.forEach(function (name) { window.addEventListener(name, loadMotion, { passive: true }); });
  }
})();
