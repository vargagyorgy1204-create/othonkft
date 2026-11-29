(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* -------------------------------------------------
     Lucide icons - render every <i data-lucide="..."> placeholder.
     stroke-width:1.75 is the site-wide default; actual pixel size is
     controlled entirely by the .icon/.icon--sm/.icon--lg CSS classes
     already on each placeholder, not by attributes here.
  ------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    if (window.lucide) {
      lucide.createIcons({ attrs: { "stroke-width": 1.75 } });
    }
  });

  /* -------------------------------------------------
     Loader
  ------------------------------------------------- */
  window.addEventListener("load", function () {
    var loader = document.getElementById("loader");
    if (loader) {
      setTimeout(function () {
        loader.classList.add("is-done");
      }, 250);
    }
  });

  /* -------------------------------------------------
     Footer year
  ------------------------------------------------- */
  var yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* -------------------------------------------------
     Header: mobile nav (drawer up to 1180px, plain bar above)
     Closed drawer is inert; while open, the rest of the page is inert.
  ------------------------------------------------- */
  var hamburger = document.getElementById("hamburger");
  var mainNav = document.getElementById("mainNav");
  var navClose = document.getElementById("navClose");
  var navBackdrop = document.getElementById("navBackdrop");

  if (hamburger && mainNav && navClose && navBackdrop) {
    var drawerQuery = window.matchMedia("(max-width: 1180px)");
    var behindDrawer = document.querySelectorAll("main, .footer, .header .brand, .header__actions, .to-top");

    var setMenu = function (open, returnFocus) {
      mainNav.classList.toggle("is-open", open);
      document.body.classList.toggle("menu-open", open);
      document.body.style.overflow = open ? "hidden" : "";
      hamburger.setAttribute("aria-expanded", open ? "true" : "false");
      behindDrawer.forEach(function (el) { el.inert = open; });
      mainNav.inert = drawerQuery.matches && !open;
      if (open) navClose.focus({ preventScroll: true });
      else if (returnFocus) hamburger.focus({ preventScroll: true });
    };
    var isOpen = function () { return mainNav.classList.contains("is-open"); };

    hamburger.addEventListener("click", function () { setMenu(!isOpen(), true); });
    navClose.addEventListener("click", function () { setMenu(false, true); });
    navBackdrop.addEventListener("click", function () { setMenu(false, true); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isOpen()) setMenu(false, true);
    });
    mainNav.querySelectorAll("a").forEach(function (link) {
      link.addEventListener("click", function () { if (isOpen()) setMenu(false, false); });
    });
    drawerQuery.addEventListener("change", function () { setMenu(false, false); });
    setMenu(false, false);
  }

  /* -------------------------------------------------
     Back to top
  ------------------------------------------------- */
  var toTop = document.getElementById("toTop");
  if (toTop) {
    window.addEventListener("scroll", function () {
      if (window.scrollY > 600) toTop.classList.add("is-visible");
      else toTop.classList.remove("is-visible");
    }, { passive: true });
    toTop.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  /* -------------------------------------------------
     Scroll-reveal (IntersectionObserver)

     Variants (data-reveal): up/left/right/fade (generic content),
     eyebrow + curtain (heading pairs), rise (property/service cards,
     auto-staggered below), image (large feature photos), testi
     (testimonial block), pop (badges/CTAs, land after their parent).
  ------------------------------------------------- */
  var revealEls = document.querySelectorAll("[data-reveal]");

  // Auto-stagger card grids: index within each shared parent, capped so a
  // grid with many items never leaves the last card waiting too long.
  function capStaggerByParent(selector, delayStep, maxDelay) {
    var counts = new Map();
    document.querySelectorAll(selector).forEach(function (el) {
      var parent = el.parentElement;
      var i = counts.get(parent) || 0;
      counts.set(parent, i + 1);
      if (el.hasAttribute("data-delay")) return; // explicit delay wins
      el.setAttribute("data-delay", String(Math.min(i * delayStep, maxDelay)));
    });
  }
  capStaggerByParent('[data-reveal="rise"]', 70, 200);

  // Badges/CTAs tagged "pop" land shortly after the nearest revealing
  // ancestor so they feel like they arrive once their card/photo has landed.
  document.querySelectorAll('[data-reveal="pop"]').forEach(function (el) {
    if (el.hasAttribute("data-delay")) return; // explicit delay wins
    var host = el.closest('[data-reveal="rise"], [data-reveal="image"], [data-reveal="left"], [data-reveal="right"], [data-reveal="up"]');
    var base = host ? parseInt(host.getAttribute("data-delay") || "0", 10) : 0;
    el.setAttribute("data-delay", String(base + 420));
  });

  if ("IntersectionObserver" in window && revealEls.length) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          var el = entry.target;
          var delay = el.getAttribute("data-delay") || 0;
          setTimeout(function () {
            el.classList.add("is-visible");
            // Free the compositing layer once the transition settles —
            // will-change should not be left on indefinitely.
            el.addEventListener("transitionend", function clear() {
              el.style.willChange = "auto";
              el.removeEventListener("transitionend", clear);
            });
          }, reduceMotion ? 0 : parseInt(delay, 10));
          io.unobserve(el);
        }
      });
    }, { threshold: 0, rootMargin: "0px 0px 150px 0px" });
    revealEls.forEach(function (el) { io.observe(el); });
  } else {
    revealEls.forEach(function (el) { el.classList.add("is-visible"); });
  }

  /* -------------------------------------------------
     Hero parallax (subtle, transform only)
  ------------------------------------------------- */
  var heroBg = document.getElementById("heroBg");
  if (heroBg && !reduceMotion) {
    var ticking = false;
    window.addEventListener("scroll", function () {
      if (!ticking) {
        window.requestAnimationFrame(function () {
          var y = window.scrollY;
          if (y < window.innerHeight * 1.2) {
            heroBg.style.transform = "translateY(" + (y * 0.18) + "px) scale(1.08)";
          }
          ticking = false;
        });
        ticking = true;
      }
    }, { passive: true });
  }

  /* -------------------------------------------------
     Search card tabs (visual only)
  ------------------------------------------------- */
  document.querySelectorAll(".search-card__tabs").forEach(function (tabs) {
    var buttons = tabs.querySelectorAll(".search-card__tab");
    buttons.forEach(function (btn) {
      btn.addEventListener("click", function () {
        buttons.forEach(function (b) {
          b.classList.remove("is-active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-selected", "true");
      });
    });
  });

  /* -------------------------------------------------
     Custom-styled select dropdowns (Helyszín / Ingatlantípus /
     Árkategória). Trigger button + role="listbox" panel, synced to a
     hidden native <select> for fallback. Mouse, keyboard (Enter/Space
     to open, Up/Down to move, Enter to pick, Escape to close) and
     click-outside are all supported.
  ------------------------------------------------- */
  var openCustomSelect = null;

  function closeCustomSelect(instance, focusTrigger) {
    if (!instance || !instance.root.classList.contains("is-open")) return;
    instance.root.classList.remove("is-open");
    instance.trigger.setAttribute("aria-expanded", "false");
    instance.trigger.removeAttribute("aria-activedescendant");
    if (openCustomSelect === instance) openCustomSelect = null;
    if (focusTrigger) instance.trigger.focus();
  }

  function setActiveOption(instance, index) {
    instance.options.forEach(function (opt, i) {
      opt.classList.toggle("is-active", i === index);
    });
    instance.activeIndex = index;
    instance.trigger.setAttribute("aria-activedescendant", instance.options[index].id);
    instance.options[index].scrollIntoView({ block: "nearest" });
  }

  function chooseOption(instance, index, opts) {
    opts = opts || {};
    var option = instance.options[index];
    instance.options.forEach(function (opt) {
      opt.classList.remove("is-selected");
      opt.setAttribute("aria-selected", "false");
    });
    option.classList.add("is-selected");
    option.setAttribute("aria-selected", "true");
    instance.valueEl.textContent = option.textContent;
    if (instance.native) instance.native.selectedIndex = index;
    instance.selectedIndex = index;
    if (!opts.silent) closeCustomSelect(instance, true);
  }

  function initCustomSelects() {
    document.querySelectorAll("[data-custom-select]").forEach(function (root) {
      var trigger = root.querySelector(".custom-select__trigger");
      var panel = root.querySelector(".custom-select__panel");
      var valueEl = root.querySelector(".custom-select__value");
      var native = root.querySelector(".custom-select__native");
      var options = Array.prototype.slice.call(panel.querySelectorAll(".custom-select__option"));
      if (!trigger || !panel || !options.length) return;

      var instance = {
        root: root, trigger: trigger, panel: panel, valueEl: valueEl,
        native: native, options: options, activeIndex: 0, selectedIndex: 0
      };
      options.forEach(function (opt, i) { if (opt.classList.contains("is-selected")) instance.selectedIndex = i; });

      function open() {
        if (openCustomSelect && openCustomSelect !== instance) closeCustomSelect(openCustomSelect, false);
        root.classList.add("is-open");
        trigger.setAttribute("aria-expanded", "true");
        setActiveOption(instance, instance.selectedIndex);
        openCustomSelect = instance;
      }

      trigger.addEventListener("click", function () {
        root.classList.contains("is-open") ? closeCustomSelect(instance, false) : open();
      });

      trigger.addEventListener("keydown", function (e) {
        if (["ArrowDown", "ArrowUp", "Enter", " ", "Spacebar"].indexOf(e.key) !== -1) e.preventDefault();
        if (!root.classList.contains("is-open")) {
          if (e.key === "ArrowDown" || e.key === "ArrowUp" || e.key === "Enter" || e.key === " " || e.key === "Spacebar") open();
          return;
        }
        if (e.key === "ArrowDown") setActiveOption(instance, Math.min(instance.activeIndex + 1, options.length - 1));
        else if (e.key === "ArrowUp") setActiveOption(instance, Math.max(instance.activeIndex - 1, 0));
        else if (e.key === "Enter" || e.key === " " || e.key === "Spacebar") chooseOption(instance, instance.activeIndex);
        else if (e.key === "Escape") closeCustomSelect(instance, true);
        else if (e.key === "Tab") closeCustomSelect(instance, false);
      });

      options.forEach(function (opt, i) {
        opt.addEventListener("click", function () { chooseOption(instance, i); });
        opt.addEventListener("mouseenter", function () { setActiveOption(instance, i); });
      });

      root.__customSelectInstance = instance;
    });

    document.addEventListener("click", function (e) {
      if (openCustomSelect && !openCustomSelect.root.contains(e.target)) {
        closeCustomSelect(openCustomSelect, false);
      }
    });
    document.addEventListener("focusin", function (e) {
      if (openCustomSelect && !openCustomSelect.root.contains(e.target)) {
        closeCustomSelect(openCustomSelect, false);
      }
    });
  }
  initCustomSelects();

  /* -------------------------------------------------
     Quick search: filters the listing cards on this page
  ------------------------------------------------- */
  var searchForm = document.getElementById("searchForm");
  var listings = document.getElementById("listingsGrid");
  if (searchForm && listings) {
    var cards = listings.querySelectorAll(".card");
    var emptyMsg = document.getElementById("listingsEmpty");
    var countEl = document.getElementById("listingsCount");
    var resetBtn = document.getElementById("listingsReset");

    var fold = function (text) {
      return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
    };

    var fields = searchForm.elements;
    // Rent is asked in thousand Ft per month, sale in million Ft.
    var syncUnit = function () {
      var rent = fields.deal.value === "kiado";
      fields.price.placeholder = rent ? fields.price.dataset.rent : fields.price.dataset.sale;
      fields.price.setAttribute("aria-label", rent ? "Legmagasabb bérleti díj, ezer forint havonta" : "Legmagasabb ár, millió forint");
      searchForm.classList.toggle("is-rent", rent);
    };
    searchForm.addEventListener("change", function (e) {
      if (e.target.name === "deal") { fields.price.value = ""; syncUnit(); }
    });
    syncUnit();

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

      // The mosaic layout assumes all six cards, so filtering switches to a plain grid.
      listings.classList.toggle("is-filtered", filtered);
      emptyMsg.hidden = found !== 0;
      countEl.textContent = filtered ? found + " találat" : "";
      resetBtn.hidden = !filtered;
    };

    searchForm.addEventListener("submit", function (e) {
      e.preventDefault();
      applySearch();
      showResults();
    });
    var showResults = function () {
      var target = document.getElementById("ingatlanok");
      if (window.__lenis) window.__lenis.scrollTo(target);
      else target.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    };
    // Shortcut buttons (a kind of home) fill the form and search.
    document.querySelectorAll("[data-search-type]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        searchForm.reset();
        syncUnit();
        fields.type.value = btn.dataset.searchType;
        fields.loc.value = btn.dataset.searchLoc;
        applySearch();
        showResults();
      });
    });
    resetBtn.addEventListener("click", function () {
      searchForm.reset();
      syncUnit();
      applySearch();
    });
  }

  /* -------------------------------------------------
     Demo forms: nothing is sent, show a message instead
  ------------------------------------------------- */
  var bookingDate = document.getElementById("bookingDate");
  if (bookingDate) {
    var now = new Date();
    bookingDate.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    var checkDate = function () {
      var past = bookingDate.value !== "" && bookingDate.value < bookingDate.min;
      bookingDate.setCustomValidity(past ? "Kérjük, mai vagy későbbi napot válasszon." : "");
    };
    bookingDate.addEventListener("input", checkDate);
    bookingDate.addEventListener("change", checkDate);
  }

  document.querySelectorAll("form[data-demo]").forEach(function (form) {
    var status = form.querySelector(".form-status") || form.parentElement.querySelector(".form-status");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      form.reset();
      status.textContent = form.getAttribute("data-demo");
    });
    form.addEventListener("input", function () { status.textContent = ""; });
  });

  /* -------------------------------------------------
     Demo social buttons: a small pop, nothing opens
  ------------------------------------------------- */
  document.querySelectorAll(".social-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      btn.classList.remove("is-popping");
      void btn.offsetWidth; // restart the animation on repeated clicks
      btn.classList.add("is-popping");
    });
    btn.addEventListener("animationend", function () { btn.classList.remove("is-popping"); });
  });

  /* -------------------------------------------------
     Favourite heart toggle
  ------------------------------------------------- */
  document.querySelectorAll(".card__like, .hero-float-card__like").forEach(function (btn) {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      btn.setAttribute("aria-pressed", btn.classList.toggle("is-liked") ? "true" : "false");
    });
  });

  /* -------------------------------------------------
     Animated stat counters
  ------------------------------------------------- */
  var statEls = document.querySelectorAll(".stat__num");
  if (statEls.length) {
    var animateCount = function (el) {
      var target = parseInt(el.getAttribute("data-count"), 10) || 0;
      if (reduceMotion) {
        el.textContent = target;
        return;
      }
      var duration = 1200;
      var start = null;
      function step(ts) {
        if (start === null) start = ts;
        var progress = Math.min((ts - start) / duration, 1);
        var eased = 1 - Math.pow(1 - progress, 3); // ease-out-cubic, odometer feel
        el.textContent = Math.floor(eased * target);
        if (progress < 1) {
          requestAnimationFrame(step);
        } else {
          el.textContent = target;
        }
      }
      requestAnimationFrame(step);
    };

    if ("IntersectionObserver" in window) {
      var statIo = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            animateCount(entry.target);
            statIo.unobserve(entry.target);
          }
        });
      }, { threshold: 0.3, rootMargin: "0px 0px 100px 0px" });
      statEls.forEach(function (el) { statIo.observe(el); });
    } else {
      statEls.forEach(animateCount);
    }
  }

  /* -------------------------------------------------
     Testimonials carousel
  ------------------------------------------------- */
  var track = document.getElementById("testiTrack");
  if (track) {
    var slides = track.children.length;
    var index = 2; // Tóth Bence starts as the centered/active avatar by default
    var prevBtn = document.getElementById("testiPrev");
    var nextBtn = document.getElementById("testiNext");
    var avatarBtns = document.querySelectorAll(".avatars__item[data-index]");
    var dotBtns = document.querySelectorAll("#testiDots button[data-index]");

    function goTo(i, opts) {
      opts = opts || {};
      index = (i + slides) % slides;
      Array.prototype.forEach.call(track.children, function (slide, i2) {
        slide.classList.toggle("is-active", i2 === index);
      });
      avatarBtns.forEach(function (btn) {
        btn.classList.toggle("avatars__item--active", Number(btn.dataset.index) === index);
      });
      dotBtns.forEach(function (btn) {
        btn.classList.toggle("is-active", Number(btn.dataset.index) === index);
      });
    }
    if (prevBtn) prevBtn.addEventListener("click", function () { goTo(index - 1); });
    if (nextBtn) nextBtn.addEventListener("click", function () { goTo(index + 1); });
    avatarBtns.forEach(function (btn) {
      btn.addEventListener("click", function () { goTo(Number(btn.dataset.index)); });
    });
    dotBtns.forEach(function (btn) {
      btn.addEventListener("click", function () { goTo(Number(btn.dataset.index)); });
    });
    /* Autoplay removed per request - testimonials now only change via
       explicit prev/next/dot/avatar clicks, never on their own. */
  }

  /* -------------------------------------------------
     Loan calculator (#partnerbankok)
  ------------------------------------------------- */
  var calcAmount = document.getElementById("calcAmount");
  var calcYears = document.getElementById("calcYears");
  var calcRate = document.getElementById("calcRate");
  var calcResult = document.getElementById("calcResult");
  if (calcAmount && calcYears && calcRate && calcResult) {
    var updateCalc = function () {
      var principal = (parseFloat(calcAmount.value) || 0) * 1000000;
      var months = (parseFloat(calcYears.value) || 0) * 12;
      var monthlyRate = (parseFloat(calcRate.value) || 0) / 100 / 12;
      var payment = 0;
      if (principal > 0 && months > 0) {
        payment = monthlyRate === 0
          ? principal / months
          : principal * monthlyRate * Math.pow(1 + monthlyRate, months) / (Math.pow(1 + monthlyRate, months) - 1);
      }
      calcResult.textContent = Math.round(payment).toLocaleString("hu-HU") + " Ft";
    };
    [calcAmount, calcYears, calcRate].forEach(function (el) {
      el.addEventListener("input", updateCalc);
    });
    updateCalc();
  }

  /* -------------------------------------------------
     Final contact form: purpose chip -> step 2
  ------------------------------------------------- */
  var contactForm = document.querySelector(".contact-card");
  if (contactForm) {
    var purposeInput = document.getElementById("contactPurpose");
    var backBtn = contactForm.querySelector(".contact-card__back");
    // Chips now live on the dark contact panel, not inside the form itself.
    document.querySelectorAll(".contact-card__chip").forEach(function (chip) {
      chip.addEventListener("click", function () {
        document.querySelectorAll(".contact-card__chip").forEach(function (c) {
          c.classList.remove("is-selected");
        });
        chip.classList.add("is-selected");
        if (purposeInput) purposeInput.value = chip.dataset.purpose || "";
        contactForm.classList.add("is-step2");
      });
    });
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        contactForm.classList.remove("is-step2");
      });
    }
  }

  /* -------------------------------------------------
     FAQ chat: click a question to reveal its answer,
     with a brief "typing…" beat first.
  ------------------------------------------------- */
  document.querySelectorAll(".faq-chat__pair").forEach(function (pair) {
    var q = pair.querySelector(".faq-chat__q");
    var a = pair.querySelector(".faq-chat__a");
    if (!q || !a) return;
    q.addEventListener("click", function () {
      if (pair.classList.contains("is-typing")) return; // ignore mid-animation clicks
      if (pair.classList.contains("is-open")) {
        // Second click: close it again, answer disappears.
        pair.classList.remove("is-open", "is-answered");
        q.setAttribute("aria-expanded", "false");
        return;
      }
      q.setAttribute("aria-expanded", "true");
      pair.classList.add("is-open", "is-typing");
      setTimeout(function () {
        pair.classList.remove("is-typing");
        pair.classList.add("is-answered");
      }, reduceMotion ? 0 : 650);
    });
  });

})();
