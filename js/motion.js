/* One idea, "homes rising from the ground line", told differently in each section.
   - Eases: power3.out and expo.out. Durations: 0.6 to 0.9 s.
   - Only transform, opacity and clip-path move (plus the stroke of one drawing).
   - Every scene replays when the visitor comes back to it.
   Reduced motion, or no JavaScript: everything simply stands still. */
(function () {
  "use strict";
  if (!window.gsap || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  gsap.registerPlugin(ScrollTrigger);

  var RISE = "power3.out";
  var OPEN = "expo.out";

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

  var all = function (sel, root) { return gsap.utils.toArray((root || document).querySelectorAll(sel)); };
  var scenes = [];

  /* A scene is a paused timeline tied to an element: it plays on arrival,
     replays on the way back and rewinds once it is below the screen again.
     This file arrives after the first view, so whatever is already on screen
     (or above it) is left finished. */
  function scene(trigger, build, start) {
    if (!trigger) return;
    var tl = gsap.timeline({ paused: true, defaults: { duration: 0.8, ease: RISE } });
    build(tl);
    var visible = trigger.getBoundingClientRect().top < window.innerHeight;
    tl.progress(1).progress(0); // render both ends once
    if (visible) tl.progress(1);
    ScrollTrigger.create({
      trigger: trigger, start: start || "top 88%", end: "bottom 6%",
      onEnter: function () { tl.play(); },
      onEnterBack: function () { tl.restart(true); },
      onLeaveBack: function () { tl.pause(0); }
    });
    scenes.push({ el: trigger, tl: tl });
  }

  // Which column an item sits in, so a row moves as a left-to-right wave.
  function column(el) {
    var parent = el.parentElement.getBoundingClientRect();
    var box = el.getBoundingClientRect();
    return box.width ? Math.max(0, Math.round((box.left - parent.left) / box.width)) : 0;
  }

  // Reveals clear their clip-path when finished, so focus rings are never cut.
  var HIDDEN_BELOW = "inset(100% 0% 0% 0%)";
  var SHOWN = "inset(0% 0% 0% 0%)";
  function reveal(tl, el, from, vars, at) {
    var to = Object.assign({ clipPath: SHOWN, clearProps: "clipPath" }, vars);
    tl.fromTo(el, Object.assign({ clipPath: HIDDEN_BELOW }, from), to, at);
  }

  /* Hero: the three homes rise from the ground line */
  all(".street__home").forEach(function (home, i) {
    home.style.animation = "none"; // the CSS entrance has done its job
    scene(home, function (tl) {
      tl.fromTo(home, { y: 40, clipPath: "inset(100% -24px 0px -24px)" },
        { y: 0, clipPath: "inset(-24px -24px -24px -24px)", clearProps: "clipPath" }, i * 0.09);
    });
  });

  /* Listings: each card is built up from its baseline; the photo settles from 1.1 */
  all(".card").forEach(function (card) {
    scene(card, function (tl) {
      var at = column(card) * 0.12;
      reveal(tl, card, {}, { duration: 0.9, ease: OPEN }, at);
      var photo = card.querySelector(".card__media img, .card__media .ph");
      if (photo) tl.fromTo(photo, { scale: 1.1 }, { scale: 1, duration: 0.9 }, at);
    });
  });

  /* Exkluzív: a sliding glass door opens from the middle, then the text steps in */
  scene(document.querySelector("#exkluziv .featured"), function (tl) {
    reveal(tl, "#exkluziv .featured__media", { clipPath: "inset(0% 50% 0% 50%)" }, { duration: 0.9, ease: OPEN }, 0);
    tl.fromTo("#exkluziv .featured__text > *", { x: -48, opacity: 0 }, { x: 0, opacity: 1, duration: 0.6, stagger: 0.07 }, 0.55);
  }, "top 75%");

  /* Services: each one folds up from its bottom edge like a door; the icon pops after */
  all(".service").forEach(function (service) {
    scene(service, function (tl) {
      var at = column(service) * 0.12;
      tl.fromTo(service,
        { rotationX: 70, opacity: 0, transformPerspective: 900, transformOrigin: "50% 100%" },
        { rotationX: 0, opacity: 1, duration: 0.9, ease: OPEN }, at);
      tl.fromTo(service.querySelector("h3 svg"), { scale: 0, transformOrigin: "50% 50%" }, { scale: 1, duration: 0.6, ease: OPEN }, at + 0.5);
    });
  });

  /* Rólunk: text appears line by line from under a mask; the key draws itself */
  function splitWords(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    return words.map(function (word, i) {
      var mask = document.createElement("span");
      var inner = document.createElement("span");
      mask.className = "mask";
      inner.textContent = word;
      mask.appendChild(inner);
      if (i) el.appendChild(document.createTextNode(" "));
      el.appendChild(mask);
      return inner;
    });
  }
  var aboutText = document.querySelector(".about__text");
  scene(aboutText, function (tl) {
    var words = all(".about__text h2, .about__text p").reduce(function (list, el) { return list.concat(splitWords(el)); }, []);
    // Words on the same line share a start time.
    var tops = [];
    words.forEach(function (word) {
      var top = Math.round(word.parentElement.getBoundingClientRect().top);
      if (tops.indexOf(top) === -1) tops.push(top);
      var line = tops.indexOf(top);
      tl.fromTo(word, { yPercent: 110 }, { yPercent: 0, duration: 0.6 }, line * 0.08);
    });
    all(".about__key path, .about__key circle").forEach(function (shape) {
      var length = Math.ceil(shape.getTotalLength());
      tl.fromTo(shape, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: 0.9 }, 0.1);
    });
  });
  all(".stat").forEach(function (stat, i) {
    scene(stat, function (tl) { reveal(tl, stat, {}, { duration: 0.7 }, i * 0.1); });
  });

  /* Partners: names come from both sides and meet in the middle */
  var strip = document.querySelector(".strip");
  scene(strip, function (tl) {
    var middle = window.innerWidth / 2;
    all(".strip li").forEach(function (name) {
      var box = name.getBoundingClientRect();
      var side = box.left + box.width / 2 < middle ? -1 : 1;
      tl.fromTo(name, { x: side * window.innerWidth * 0.4, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, ease: OPEN }, 0);
    });
  }, "top 94%");

  /* Team: portraits open like round windows; the names follow */
  all(".person").forEach(function (person) {
    scene(person, function (tl) {
      var at = column(person) * 0.1;
      tl.fromTo(person.querySelector(".person__initials, .person__photo"),
        { clipPath: "circle(0% at 50% 50%)" },
        { clipPath: "circle(75% at 50% 50%)", duration: 0.9, clearProps: "clipPath" }, at);
      tl.fromTo(all("h3, .person__role, blockquote, .socials", person),
        { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.06 }, at + 0.45);
    });
  });

  /* Reviews: notes dropped onto a board, slightly turned, then straightened */
  all(".review").forEach(function (note, i) {
    scene(note, function (tl) {
      tl.fromTo(note, { y: -56, rotation: i % 2 ? 3 : -3, opacity: 0 }, { y: 0, rotation: 0, opacity: 1 }, column(note) * 0.1);
    });
  });

  /* Calculator: the result bar fills and the monthly sum counts up */
  var calc = document.querySelector(".calc");
  var output = document.getElementById("calcResult");
  scene(calc, function (tl) {
    var count = { part: 0 };
    var show = function () {
      output.textContent = Math.round(Number(output.dataset.value) * count.part).toLocaleString("hu-HU") + " Ft";
    };
    reveal(tl, calc, {}, { duration: 0.6 }, 0);
    tl.fromTo(".calc__fill", { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: OPEN }, 0.3);
    tl.fromTo(count, { part: 0 }, { part: 1, duration: 0.9, onUpdate: show }, 0.3);
    // Typing a new value ends the count at once.
    calc.addEventListener("input", function () { tl.progress(1); show(); });
  });
  scene(document.querySelector(".advisor"), function (tl) {
    reveal(tl, ".advisor", {}, {}, 0);
    reveal(tl, ".banks", {}, { duration: 0.6 }, 0.25);
  });

  /* FAQ: questions slide up one by one */
  scene(document.querySelector(".faq__list"), function (tl) {
    tl.fromTo(".faq__list details", { y: 28, opacity: 0 }, { y: 0, opacity: 1, duration: 0.6, stagger: 0.08 }, 0);
  });

  /* Booking: the listing (with its open-day facts) from the left, the form from the right */
  scene(document.querySelector(".viewing"), function (tl) {
    tl.fromTo(".viewing__intro", { x: -72, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, ease: OPEN }, 0);
    tl.fromTo("#bookingForm", { x: 72, opacity: 0 }, { x: 0, opacity: 1, duration: 0.9, ease: OPEN }, 0.1);
  }, "top 75%");

  /* Footer: the ground line draws across, then the logo rises out of it */
  scene(document.querySelector(".footer__ground"), function (tl) {
    tl.fromTo(".footer__line", { scaleX: 0 }, { scaleX: 1, duration: 0.9, ease: OPEN }, 0);
    tl.fromTo(".footer__ground .brand", { yPercent: 100, clipPath: "inset(0% 0% 100% 0%)" },
      { yPercent: 0, clipPath: SHOWN, duration: 0.7, clearProps: "clipPath" }, 0.45);
  }, "top 96%");

  // Parallax: three speeds, never more than the spare 6% of the photo.
  all("[data-parallax]").forEach(function (frame, i) {
    var photo = frame.querySelector("img");
    if (!photo) return;
    var shift = [2.5, 4, 5][i % 3];
    var aboveFold = frame.getBoundingClientRect().top + window.scrollY < window.innerHeight;
    gsap.fromTo(photo, { yPercent: aboveFold ? 0 : -shift }, {
      yPercent: shift, ease: "none",
      scrollTrigger: { trigger: frame, start: aboveFold ? 0 : "top bottom", end: "bottom top", scrub: true }
    });
  });

  // Keyboard users must never land on something still hidden.
  document.addEventListener("focusin", function (e) {
    scenes.forEach(function (s) { if (s.el.contains(e.target)) s.tl.progress(1); });
  });

  // After a search the cards move: re-measure, and show whatever is now in view.
  document.addEventListener("layout-changed", function () {
    ScrollTrigger.refresh();
    scenes.forEach(function (s) {
      var box = s.el.getBoundingClientRect();
      if (box.height && box.top < window.innerHeight * 0.88 && !s.tl.isActive() && s.tl.progress() === 0) s.tl.play();
    });
  });
})();
