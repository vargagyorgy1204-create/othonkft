(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  // Layout position, ignoring the transforms the ride applies while it moves.
  var pageTop = function (el) {
    var y = 0;
    for (; el; el = el.offsetParent) y += el.offsetTop;
    return y;
  };
  var scrollToEl = function (el) {
    var y = Math.max(0, pageTop(el) - (parseFloat(getComputedStyle(el).scrollMarginTop) || 0));
    if (window.__lenis) window.__lenis.scrollTo(y);
    else window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
  };
  document.addEventListener("click", function (e) {
    var link = e.target.closest('a[href^="#"]');
    var target = link && document.getElementById(link.getAttribute("href").slice(1));
    if (!target) return;
    e.preventDefault();
    // after the menu has released the page
    requestAnimationFrame(function () {
      scrollToEl(target);
      history.replaceState(null, "", "#" + target.id);
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
    });
  });

  $("year").textContent = new Date().getFullYear();

  /* ---------------- floor menu (indicator and burger open the same panel) */
  var menu = $("floorMenu");
  var openers = [$("lift"), $("burger")];
  var behind = all("main, .footer, .top, .skip");
  var opener = null;
  var setMenu = function (open, returnFocus) {
    document.body.classList.toggle("menu-open", open);
    document.body.style.overflow = open ? "hidden" : "";
    menu.inert = !open;
    behind.forEach(function (el) { el.inert = open; });
    openers.forEach(function (b) { b.setAttribute("aria-expanded", open ? "true" : "false"); });
    if (open) $("floorClose").focus({ preventScroll: true });
    else if (returnFocus && opener) opener.focus({ preventScroll: true });
  };
  openers.forEach(function (btn) {
    btn.addEventListener("click", function () { opener = btn; setMenu(true); });
  });
  $("floorClose").addEventListener("click", function () { setMenu(false, true); });
  $("floorBackdrop").addEventListener("click", function () { setMenu(false, true); });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && document.body.classList.contains("menu-open")) setMenu(false, true);
  });
  all("a", menu).forEach(function (link) {
    link.addEventListener("click", function () { setMenu(false, false); });
  });

  /* ---------------- floor indicator: 24 down to 0 with the scroll */
  var floors = all("[data-floor]").map(function (el) {
    return { el: el, no: Number(el.dataset.floor), name: "" };
  });
  all("a[data-go]", menu).forEach(function (a) {
    floors.forEach(function (f) { if (f.no === Number(a.dataset.go)) { f.name = a.querySelector("span").textContent; f.link = a; } });
  });
  var lift = $("lift");
  var segments = all(".seg", lift);
  var shown = 24;
  var atFloor = floors[0];
  var lastY = window.scrollY;
  var moving = null;
  var show = function (n) {
    var text = String(n);
    segments[0].dataset.d = text.length > 1 ? text[0] : "";
    segments[1].dataset.d = text[text.length - 1];
  };
  var ding = function () {
    lift.classList.add("is-ding");
    clearTimeout(ding.timer);
    ding.timer = setTimeout(function () { lift.classList.remove("is-ding"); }, 900);
  };
  var measure = function () {
    var vh = window.innerHeight;
    var y = window.scrollY;
    var number = floors[floors.length - 1].no;
    var current = floors[floors.length - 1];
    // A floor "holds" while its section fills the screen; between two floors the display counts.
    for (var i = 0; i < floors.length; i++) {
      var top = pageTop(floors[i].el);
      var start = top - vh * 0.35;
      var end = top + floors[i].el.offsetHeight - vh * 0.75;
      // floors overlap during a ride: let go before the next one arrives
      if (i < floors.length - 1) end = Math.min(end, pageTop(floors[i + 1].el) - vh * 0.5);
      if (y < start && i > 0) {
        var before = floors[i - 1];
        var from = Math.min(pageTop(before.el) + before.el.offsetHeight - vh * 0.75, top - vh * 0.5);
        var part = Math.min(1, Math.max(0, (y - from) / Math.max(1, start - from)));
        number = Math.round(before.no + (floors[i].no - before.no) * part);
        current = part < 0.5 ? before : floors[i];
        break;
      }
      if (y <= end || i === floors.length - 1) { number = floors[i].no; current = floors[i]; break; }
    }
    if (held !== null) {
      number = held;
      floors.forEach(function (f) { if (f.no === held) current = f; });
    }
    if (number !== shown) { shown = number; show(number); }
    if (current !== atFloor) {
      atFloor = current;
      $("liftName").textContent = current.name;
      floors.forEach(function (f) { f.link.setAttribute("aria-current", f === current ? "true" : "false"); });
    }
    if (held === null && number === current.no && current.dinged !== true) {
      floors.forEach(function (f) { f.dinged = false; });
      current.dinged = true;
      ding();
    }
    if (y !== lastY) {
      lift.classList.toggle("is-up", y < lastY);
      lift.classList.add("is-moving");
      clearTimeout(moving);
      moving = setTimeout(function () { lift.classList.remove("is-moving"); }, 220);
      lastY = y;
    }
  };
  // While the doors are shut the display already shows the next floor, and dings.
  var held = null;
  window.liftHold = function (no) {
    if (no === held) return;
    held = no;
    measure();
    if (no === null) return;
    floors.forEach(function (f) { f.dinged = f.no === no; });
    ding();
  };
  var queued = false;
  var onScroll = function () {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; measure(); });
  };
  floors[0].dinged = true;
  floors[0].link.setAttribute("aria-current", "true");
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  if (window.scrollY > 0) onScroll();

  /* ---------------- search: the sentence filters the listing cards */
  var form = $("searchForm");
  var fields = form.elements;
  var cards = all("#listingsGrid .card");
  var fold = function (text) {
    return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  };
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
    if (deal === "kiado") max = max / 1000; // rent is asked in thousand Ft
    var filtered = Boolean(deal || type || place || !isNaN(max));
    var found = 0;
    cards.forEach(function (card) {
      var tags = card.getAttribute("data-tags").split(" ");
      var text = fold(card.querySelector(".card__title").textContent + " " + card.querySelector(".card__loc").textContent);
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
    document.dispatchEvent(new CustomEvent("layout-changed"));
  };
  form.addEventListener("change", function (e) {
    if (e.target.name === "deal") { fields.price.value = ""; syncUnit(); }
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    applySearch();
    scrollToEl($("ingatlanok"));
  });
  $("listingsReset").addEventListener("click", function () {
    form.reset();
    syncUnit();
    applySearch();
  });
  syncUnit();

  /* ---------------- booking: no past dates */
  var date = $("bookingDate");
  var now = new Date();
  date.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  var checkDate = function () {
    var past = date.value !== "" && date.value < date.min;
    date.setCustomValidity(past ? "Kérjük, mai vagy későbbi napot válasszon." : "");
  };
  date.addEventListener("input", checkDate);
  date.addEventListener("change", checkDate);

  /* ---------------- demo forms, hearts, social buttons */
  all("form[data-demo]").forEach(function (f) {
    var status = f.querySelector(".form-status") || f.parentElement.querySelector(".form-status");
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      f.reset();
      status.textContent = f.getAttribute("data-demo");
    });
    f.addEventListener("input", function () { status.textContent = ""; });
  });
  all(".like").forEach(function (btn) {
    btn.addEventListener("click", function () {
      btn.setAttribute("aria-pressed", btn.classList.toggle("is-liked") ? "true" : "false");
    });
  });
  all(".social-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      btn.classList.remove("is-popping");
      void btn.offsetWidth;
      btn.classList.add("is-popping");
    });
    btn.addEventListener("animationend", function () { btn.classList.remove("is-popping"); });
  });

  /* ---------------- loan calculator */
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
    $("calcResult").textContent = Math.round(payment).toLocaleString("hu-HU") + " Ft";
  };
  inputs.forEach(function (el) { el.addEventListener("input", updateCalc); });
  if (inputs.some(function (el) { return el.value !== el.defaultValue; })) updateCalc();

  /* ---------------- FAQ: answers open with a smooth height change */
  if (!reduceMotion && Element.prototype.animate) {
    all(".faq details").forEach(function (item) {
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

  /* ---------------- reduced motion: simple fades, still scenes */
  var CONTENT = ".plate, .featured, .units, .service, .steps li, .person, .card, .calc, .advisor, .review, .faq details, .viewing > *, .contact > *";
  if (reduceMotion) {
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { entry.target.classList.add("is-in"); io.unobserve(entry.target); }
        });
      });
      all(CONTENT).forEach(function (el) {
        if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add("fade"); io.observe(el); }
      });
      // Instead of doors, the next floor fades in quickly.
      all("#f18 .stage__pin, #f12 .band, #f8 .band, #f1 .stage__pin, #f0 .band").forEach(function (el) {
        el.classList.add("fade", "fade--quick");
        io.observe(el);
      });
      io.observe(document.querySelector(".ride--descent"));
    }
    return;
  }

  /* ---------------- motion is fetched on the first sign of a visitor */
  var signs = ["pointerdown", "pointermove", "touchstart", "wheel", "scroll", "keydown"];
  var loadMotion = function () {
    signs.forEach(function (name) { window.removeEventListener(name, loadMotion); });
    var files = ["vendor/gsap.min.js", "vendor/ScrollTrigger.min.js"];
    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) files.push("vendor/lenis.min.js");
    files.push("js/lift-motion.js?v=6");
    files.forEach(function (src) {
      var s = document.createElement("script");
      s.src = src;
      s.async = false;
      document.body.appendChild(s);
    });
  };
  signs.forEach(function (name) { window.addEventListener(name, loadMotion, { passive: true }); });
  if (window.scrollY > 0) loadMotion();
})();
