/* The ride. Everything here is scrubbed by the scroll or plays once per arrival;
   only transform and opacity move. Without this file the building stands still. */
(function () {
  "use strict";
  if (!window.gsap) return;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add("motion");

  var all = function (sel, root) { return gsap.utils.toArray((root || document).querySelectorAll(sel)); };

  if (window.Lenis && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var lenis = new Lenis(); // in-page links are handled in lift.js
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
    new MutationObserver(function () {
      if (document.body.classList.contains("menu-open")) lenis.stop();
      else lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  var mm = gsap.matchMedia();

  /* Rooftop: three cloud layers drift past at different speeds */
  all(".roof .cloud").forEach(function (cloud, i) {
    gsap.to(cloud, {
      xPercent: [18, -26, 10][i], yPercent: [-30, -70, -120][i], ease: "none",
      scrollTrigger: { trigger: ".roof", start: "top top", end: "bottom top", scrub: true }
    });
  });

  /* The window we ride through. Where its glass sits, as shares of each picture
     (measured on window-closeup; the phone file is a crop of it). */
  var GLASS = {
    wide: { w: 2720, h: 1536, l: 0.2956, t: 0.0671, r: 0.6857, b: 0.9082 },
    phone: { w: 900, h: 908, l: 0.1439, t: 0.0671, r: 0.8405, b: 0.9082 }
  };
  var portal = document.querySelector(".portal");
  var winImg = portal.querySelector(".portal__win img");
  var room = portal.querySelector(".portal__room");
  var glass = portal.querySelector(".portal__glass");
  var glassImg = glass.querySelector("img");
  var sweep = portal.querySelector(".portal__sweep");
  var state = { push: 0, wipe: 0, open: 0 };

  // The glass in stage pixels, following object-fit: cover.
  var glassRect = function () {
    var W = portal.clientWidth;
    var H = portal.clientHeight;
    var g = /window-closeup-phone/.test(winImg.currentSrc) ? GLASS.phone : GLASS.wide;
    var k = Math.max(W / g.w, H / g.h);
    var x = (W - g.w * k) / 2;
    var y = (H - g.h * k) / 2;
    return { W: W, H: H, l: x + g.l * g.w * k, t: y + g.t * g.h * k, r: x + g.r * g.w * k, b: y + g.b * g.h * k };
  };
  var inset = function (l, t, r, b, W, H) {
    return "inset(" + Math.max(0, t) + "px " + Math.max(0, W - r) + "px " + Math.max(0, H - b) + "px " + Math.max(0, l) + "px)";
  };
  var renderPortal = function () {
    var g = glassRect();
    var s = 1 + 0.06 * state.push;
    var cx = (g.l + g.r) / 2;
    var cy = (g.t + g.b) / 2;
    [winImg, glassImg].forEach(function (img) {
      img.style.transformOrigin = cx + "px " + cy + "px";
      img.style.transform = "scale(" + s + ")";
    });
    // the pushed-in glass, then growing to the whole stage
    var from = { l: cx + (g.l - cx) * s, t: cy + (g.t - cy) * s, r: cx + (g.r - cx) * s, b: cy + (g.b - cy) * s };
    var mix = function (a, b) { return a + (b - a) * state.open; };
    room.style.clipPath = state.open >= 1 ? "none" : inset(mix(from.l, 0), mix(from.t, 0), mix(from.r, g.W), mix(from.b, g.H), g.W, g.H);

    // the sunset reflection slides off the pane, led by a band of light
    var edge = from.l + (from.r - from.l) * state.wipe;
    var local = g.l + (g.r - g.l) * state.wipe; // inside the scaled picture
    glass.style.visibility = state.wipe >= 1 ? "hidden" : "visible";
    glassImg.style.clipPath = inset(local, g.t, g.r, g.b, g.W, g.H);
    glass.style.clipPath = "none";
    var moving = state.wipe > 0 && state.wipe < 1;
    sweep.style.display = moving ? "block" : "none";
    if (moving) {
      var wide = (from.r - from.l) * 0.22;
      sweep.style.width = wide + "px";
      sweep.style.height = Math.min(g.H, from.b) - Math.max(0, from.t) + "px";
      sweep.style.transform = "translate(" + (edge - wide / 2) + "px," + Math.max(0, from.t) + "px)";
    }
  };
  [winImg, glassImg].forEach(function (img) { img.loading = "eager"; img.addEventListener("load", renderPortal); });
  window.addEventListener("resize", renderPortal);
  renderPortal();

  var cloudPass = function (tl, duration, at) {
    var cloud = portal.querySelector(".portal__cloud");
    tl.fromTo(cloud, { xPercent: -130, opacity: 0.9 }, { xPercent: 170, duration: duration, ease: "none", immediateRender: false }, at)
      .set(cloud, { opacity: 0 }, at + duration);
  };

  var mm = gsap.matchMedia();

  mm.add("(min-width: 821px)", function () {
    // The next floor is held at the top of the screen while the ride finishes. Its photo is the
    // one already on screen, so it is switched on at once; only its shade and text come in.
    var handOff = function (rideEl, timeline, at) {
      var floor = rideEl.nextElementSibling;
      var face = floor.classList.contains("stage") ? floor : floor.querySelector(".band");
      var shaded = face.querySelector(".stage__pin") || face;
      gsap.fromTo(face, { y: function () { return -window.innerHeight; } }, {
        y: 0, ease: "none", immediateRender: true,
        scrollTrigger: {
          trigger: rideEl,
          start: function () { return "bottom " + window.innerHeight * 2 + "px"; },
          end: "bottom bottom", scrub: true, invalidateOnRefresh: true
        }
      });
      timeline.fromTo(face, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.001 }, at)
        .fromTo(shaded, { "--shade": 0 }, { "--shade": 1, duration: 1 - at - 0.001 }, at + 0.001)
        .fromTo(shaded.querySelectorAll(".wrap"), { opacity: 0 }, { opacity: 1, duration: 1 - at - 0.001 }, at + 0.001);
    };

    // 24 to 18: down the facade at its true size, on to one window, and through its glass.
    var descent = document.querySelector(".ride--descent");
    var facade = document.getElementById("facade");
    var ride = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: descent, start: "top top", end: "bottom bottom", scrub: 0.4, invalidateOnRefresh: true, onRefresh: renderPortal },
      onUpdate: renderPortal
    });
    ride.fromTo(facade, { y: 0 }, { y: function () { return window.innerHeight / 2 - descent.clientWidth * 2 * 0.444; }, duration: 0.36, ease: "power1.inOut" }, 0)
      .to(".cloud--left", { xPercent: -80, opacity: 0, duration: 0.3 }, 0.03)
      .to(".cloud--right", { xPercent: 80, opacity: 0, duration: 0.3 }, 0.03)
      .fromTo(portal, { yPercent: 101, y: 0 }, { yPercent: 0, duration: 0.12, ease: "power2.inOut" }, 0.34)
      .fromTo(state, { push: 0 }, { push: 1, duration: 0.2 }, 0.44)
      .fromTo(state, { wipe: 0 }, { wipe: 1, duration: 0.16, ease: "power1.inOut", immediateRender: false }, 0.58)
      .fromTo(state, { open: 0 }, { open: 1, duration: 0.24, ease: "power2.inOut", immediateRender: false }, 0.65);
    cloudPass(ride, 0.3, 0.6);
    handOff(descent, ride, 0.9);

    // Lift doors: shut on one floor, a ding, open on the next.
    all(".ride--doors").forEach(function (doors) {
      var over = doors.classList.contains("ride--over");
      var at = over ? { close: 0.34, shut: 0.56, open: 0.72 } : { close: 0.03, shut: 0.38, open: 0.62 };
      var span = at.shut - at.close;
      var out = 0.96 - at.open;
      var no = Number(doors.nextElementSibling.dataset.floor);
      var left = doors.querySelector(".door--left");
      var right = doors.querySelector(".door--right");
      var shine = doors.querySelectorAll(".door__shine");
      var tl = gsap.timeline({
        defaults: { ease: "expo.inOut" },
        scrollTrigger: { trigger: doors, start: "top top", end: "bottom bottom", scrub: 0.4 },
        onUpdate: function () {
          var p = tl.progress();
          var shut = p >= at.shut - 0.04 && p <= at.open + 0.04;
          if (shut) { window.liftHold(no); doors.dataset.holding = "1"; }
          else if (doors.dataset.holding) { delete doors.dataset.holding; window.liftHold(null); }
        }
      });
      tl.fromTo(left, { xPercent: -102, x: 0 }, { xPercent: 0, duration: span }, at.close)
        .fromTo(right, { xPercent: 102, x: 0 }, { xPercent: 0, duration: span }, at.close)
        .fromTo(shine, { xPercent: -120, opacity: 1 }, { xPercent: 340, duration: span, ease: "power1.inOut" }, at.close)
        .set(doors.querySelector(".scene--to"), { opacity: 1 }, (at.shut + at.open) / 2)
        .to(left, { xPercent: -102, duration: out }, at.open)
        .to(right, { xPercent: 102, duration: out }, at.open)
        .fromTo(shine, { xPercent: 340 }, { xPercent: -120, duration: out, ease: "power1.inOut", immediateRender: false }, at.open);
      handOff(doors, tl, 0.965);
    });
  });

  /* Phones and small tablets: shorter, never pinned */
  mm.add("(max-width: 820px)", function () {
    var tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: ".ride--descent", start: "top 55%", end: "top 4%", scrub: true, onRefresh: renderPortal },
      onUpdate: renderPortal
    });
    tl.fromTo(state, { push: 0 }, { push: 1, duration: 0.3 }, 0)
      .fromTo(state, { wipe: 0 }, { wipe: 1, duration: 0.32, ease: "power1.inOut", immediateRender: false }, 0.18)
      .fromTo(state, { open: 0 }, { open: 1, duration: 0.55, ease: "power2.inOut", immediateRender: false }, 0.45);
    cloudPass(tl, 0.7, 0.2);

    all(".ride--doors").forEach(function (doors) {
      // Shut as the floor comes into view, open by the time it is read.
      var no = Number(doors.nextElementSibling.dataset.floor);
      var shine = doors.querySelectorAll(".door__shine");
      var open = gsap.timeline({
        defaults: { ease: "expo.inOut" },
        scrollTrigger: {
          trigger: doors, start: "top 70%", end: "top 8%", scrub: true,
          // the display stays on the new floor until the doors have finished
          onUpdate: function (self) { window.liftHold(self.progress > 0 && self.progress < 1 ? no : null); }
        }
      });
      open.fromTo(doors.querySelector(".door--left"), { xPercent: 0, x: 0 }, { xPercent: -102, duration: 0.8 }, 0.2)
        .fromTo(doors.querySelector(".door--right"), { xPercent: 0, x: 0 }, { xPercent: 102, duration: 0.8 }, 0.2)
        .fromTo(shine, { xPercent: 340, opacity: 1 }, { xPercent: -120, duration: 0.8, ease: "power1.inOut" }, 0.2);
    });
  });

  /* Floor scenes sit a little deeper than their content */
  all(".band, .stage__pin").forEach(function (frame) {
    gsap.fromTo(frame.querySelector(".scene img"), { yPercent: 0, scale: 1 }, {
      yPercent: 7, scale: 1.08, ease: "none",
      scrollTrigger: { trigger: frame.closest(".floor"), start: "top top", end: "+=" + window.innerHeight, scrub: true }
    });
  });

  /* Content arrives on each floor, rising a short way; it replays on the way back */
  var seen = new Map();
  all(".plate, .featured, .units, .service, .steps li, .stats li, .person, .card, .calc, .advisor, .review, .faq details, .viewing > *, .contact > *").forEach(function (el) {
    var i = seen.get(el.parentElement) || 0;
    seen.set(el.parentElement, i + 1);
    var tween = gsap.fromTo(el, { y: 34, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.7, ease: "power3.out", delay: (i % 4) * 0.08, paused: true, immediateRender: false });
    if (el.getBoundingClientRect().top < window.innerHeight) tween.progress(1);
    else tween.progress(0);
    ScrollTrigger.create({
      trigger: el, start: "top 94%",
      onEnter: function () { tween.play(); },
      onLeaveBack: function () { tween.pause(0); }
    });
    el.addEventListener("focusin", function () { tween.progress(1); });
  });

  document.addEventListener("layout-changed", function () {
    ScrollTrigger.refresh();
    all(".card").forEach(function (card) {
      if (!card.classList.contains("is-hidden")) gsap.set(card, { opacity: 1, y: 0 });
    });
  });
})();
