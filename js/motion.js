/* One motion system: "homes rising from the ground line".
   - [data-rise] items rise out of their baseline, with one ease and duration.
   - [data-parallax] photos drift at slightly different speeds.
   - Rises replay when you come back to them.
   Reduced motion, or no JavaScript: everything simply stands still. */
(function () {
  "use strict";
  if (!window.gsap || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);
  document.documentElement.classList.add("motion");

  var EASE = "power3.out";
  var DURATION = 0.8;
  var STEP = 0.09;

  // Smooth scrolling only for mouse users; touch keeps native scrolling.
  if (window.Lenis && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var lenis = new Lenis({ anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
    new MutationObserver(function () {
      if (document.body.classList.contains("menu-open")) lenis.stop();
      else lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  // Rise: clipped at its own baseline, moving up into place. The negative
  // insets in the end state keep focus rings from being cut off.
  var seen = new Map();
  gsap.utils.toArray("[data-rise]").forEach(function (el) {
    var i = seen.get(el.parentElement) || 0;
    seen.set(el.parentElement, i + 1);
    gsap.fromTo(el,
      { y: 40, clipPath: "inset(100% -24px 0px -24px)" },
      {
        y: 0, clipPath: "inset(-24px -24px -24px -24px)",
        duration: DURATION, ease: EASE, delay: (i % 4) * STEP,
        scrollTrigger: { trigger: el, start: "top 96%", end: "bottom 4%", toggleActions: "play none restart reset" }
      });
  });

  // Parallax: three speeds, never more than the spare 6% of the photo.
  gsap.utils.toArray("[data-parallax]").forEach(function (frame, i) {
    var photo = frame.querySelector("img");
    if (!photo) return;
    var shift = [2.5, 4, 5][i % 3];
    gsap.fromTo(photo, { yPercent: -shift }, {
      yPercent: shift, ease: "none",
      scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true }
    });
  });

  // Keyboard users must never land on something still below its ground line.
  document.addEventListener("focusin", function (e) {
    var host = e.target.closest("[data-rise]");
    if (!host) return;
    gsap.getTweensOf(host).forEach(function (t) { t.progress(1); });
  });

  document.addEventListener("layout-changed", function () { ScrollTrigger.refresh(); });
  window.addEventListener("load", function () { ScrollTrigger.refresh(); });
})();
