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

  /* The window we ride into, as a share of the facade photograph */
  var WINDOW_X = 0.516;
  var WINDOW_Y = 0.444;

  mm.add("(min-width: 821px)", function () {
    var descent = document.querySelector(".ride--descent");
    var facade = document.getElementById("facade");
    var width = function () { return descent.clientWidth; };
    var winX = function () { return width() * WINDOW_X; };
    var winY = function () { return width() * 2 * WINDOW_Y; };

    // 24 to 18: the camera slides down the facade, clouds part, then in through one window.
    // The next floor is held at the top of the screen while the ride finishes, then takes over.
    var handOff = function (rideEl, timeline) {
      var floor = rideEl.nextElementSibling;
      var face = floor.classList.contains("stage") ? floor : floor.querySelector(".band");
      gsap.fromTo(face, { y: function () { return -window.innerHeight; } }, {
        y: 0, ease: "none", immediateRender: true,
        scrollTrigger: {
          trigger: rideEl,
          start: function () { return "bottom " + window.innerHeight * 2 + "px"; },
          end: "bottom bottom", scrub: true, invalidateOnRefresh: true
        }
      });
      timeline.fromTo(face, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.05 }, 0.97);
    };

    var ride = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: descent, start: "top top", end: "bottom bottom", scrub: 0.4, invalidateOnRefresh: true }
    });
    gsap.set(facade, { transformOrigin: function () { return winX() + "px " + winY() + "px"; } });
    ride.fromTo(facade, { x: 0, y: 0, scale: 1 }, { y: function () { return window.innerHeight / 2 - winY(); }, duration: 0.55, ease: "power1.inOut" }, 0)
      .to(".cloud--left", { xPercent: -80, opacity: 0, duration: 0.45 }, 0.05)
      .to(".cloud--right", { xPercent: 80, opacity: 0, duration: 0.45 }, 0.05)
      .to(facade, { scale: 7, x: function () { return width() / 2 - winX(); }, duration: 0.33, ease: "power2.in" }, 0.55)
      .fromTo(descent.querySelector(".scene--to"), { opacity: 0, scale: 1.12 }, { opacity: 1, scale: 1, duration: 0.2 }, 0.78);
    handOff(descent, ride);

    // Lift doors: they close on one floor and open on the next (about 0.8 s of scrolling).
    all(".ride--doors").forEach(function (doors) {
      var tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: { trigger: doors, start: "top top", end: "bottom bottom", scrub: 0.4 }
      });
      // Over a held floor the doors wait first, so the floor can be read.
      var over = doors.classList.contains("ride--over");
      var at = over ? { close: 0.36, swap: 0.62, open: 0.66, span: 0.26 } : { close: 0.05, swap: 0.5, open: 0.55, span: 0.4 };
      tl.fromTo(doors.querySelector(".door--left"), { xPercent: -101, x: 0 }, { xPercent: 0, duration: at.span }, at.close)
        .fromTo(doors.querySelector(".door--right"), { xPercent: 101, x: 0 }, { xPercent: 0, duration: at.span }, at.close)
        .set(doors.querySelector(".scene--to"), { opacity: 1 }, at.swap)
        .to(doors.querySelector(".door--left"), { xPercent: -101, duration: at.span }, at.open)
        .to(doors.querySelector(".door--right"), { xPercent: 101, duration: at.span }, at.open);
      handOff(doors, tl);
    });
  });

  /* Phones and small tablets: the same story, shorter and never pinned */
  mm.add("(max-width: 820px)", function () {
    var descent = document.querySelector(".ride--descent");
    var facade = document.getElementById("facade");
    var strip = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: { trigger: descent, start: "top bottom", end: "bottom top", scrub: true, invalidateOnRefresh: true }
    });
    strip.fromTo(facade, { y: 0 }, { y: function () { return -descent.clientWidth * 2 * 0.36; }, duration: 1 }, 0)
      .to(".cloud--left", { xPercent: -60, duration: 0.6 }, 0.2)
      .to(".cloud--right", { xPercent: 60, duration: 0.6 }, 0.2);

    all(".ride--doors").forEach(function (doors) {
      // Closed as the floor comes into view, open by the time it is read.
      var tl = gsap.timeline({
        defaults: { ease: "power2.inOut" },
        scrollTrigger: { trigger: doors, start: "top 65%", end: "top 12%", scrub: true }
      });
      tl.fromTo(doors.querySelector(".door--left"), { xPercent: 0, x: 0 }, { xPercent: -101 }, 0)
        .fromTo(doors.querySelector(".door--right"), { xPercent: 0, x: 0 }, { xPercent: 101 }, 0);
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
