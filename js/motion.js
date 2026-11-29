/* Hero motion. Everything rests in its final state without this file,
   and nothing moves when the visitor asks for reduced motion. */
(function () {
  "use strict";
  if (!window.gsap || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);

  // Smooth scrolling only for mouse users; touch keeps native scrolling.
  if (window.Lenis && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    var lenis = new Lenis({ anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
    window.__lenis = lenis;
    // Hold the page still while the phone/tablet menu is open.
    new MutationObserver(function () {
      if (document.body.classList.contains("menu-open")) lenis.stop();
      else lenis.start();
    }).observe(document.body, { attributes: true, attributeFilter: ["class"] });
  }

  // Entrance: the three homes rise from the ground line, one after another.
  gsap.from(".street__home", {
    clipPath: "inset(100% 0 0 0)", duration: 0.9, stagger: 0.14, delay: 0.15,
    ease: "power3.out", clearProps: "clipPath"
  });

  // Scroll: the homes pass at slightly different speeds, like walking a street.
  gsap.utils.toArray(".street__home img").forEach(function (img, i) {
    gsap.to(img, {
      yPercent: [5, -4, 3][i], ease: "none",
      scrollTrigger: { trigger: "#fooldal", start: "top top", end: "bottom top", scrub: true }
    });
  });

})();
