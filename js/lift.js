/* One lift. The icon is the menu, and between two floors it grows into the car that takes you there.
   The tower is pinned with position: sticky; a ride is a pure function of the scroll position, so it
   runs backwards for free. The floor menu plays the same function on a timer. */
(function () {
  "use strict";

  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var phone = window.matchMedia("(max-width: 820px)");
  // where the floors snap and the call buttons live
  var touch = window.matchMedia("(max-width:820px),(pointer:coarse)");
  var $ = function (id) { return document.getElementById(id); };
  var all = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var clamp = function (v) { return v < 0 ? 0 : v > 1 ? 1 : v; };
  var seg = function (p, a, b) { return clamp((p - a) / (b - a)); };
  var mix = function (a, b, t) { return a + (b - a) * t; };
  var smooth = function (t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  var expo = function (t) { return t <= 0 ? 0 : t >= 1 ? 1 : t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2; };

  var tower = $("tower");
  var calls = $("calls");
  var shaft = $("shaft");
  var stops = all(".stop");
  var floors = stops.map(function (el) { return { el: el, no: Number(el.dataset.floor), name: el.dataset.name, inner: el.querySelector(".stop__inner"), nav: null }; });
  var veil = function (f, v) {
    f.inner.style.opacity = v;
    if (f.nav) f.nav.style.opacity = v;
  };
  var last = floors.length - 1;
  var indexOf = function (no) { for (var i = 0; i <= last; i++) if (floors[i].no === no) return i; return -1; };

  /* ---------------------------------------------------------------- distance */
  var apart = function (i, k) { return Math.abs(floors[i].no - floors[k].no); };
  // How much longer a ride is than a one-floor ride, as a share of it. Only the part with the doors
  // shut grows: the car, the doors and the arrival keep their pace.
  var scrollExtra = function (d) { return d > 1 ? Math.min(1, 0.2 * d) : 0; };
  var menuTime = function (d) { return Math.min(3500, 1500 + (d > 1 ? 600 * d : 0)); };
  // share of a stretched ride -> the same moment of a one-floor ride (the doors are shut .34 to .66)
  var warp = function (q, extra) {
    var at = q * (1 + extra);
    if (at < 0.34) return at;
    if (at < 0.66 + extra) return 0.34 + (at - 0.34) / (0.32 + extra) * 0.32;
    return at - extra;
  };

  /* ---------------------------------------------------------------- geometry */
  var vh = 0, ride = 0, dwell = 0, step = 1;
  var starts = []; // where each floor rests, from the top of the tower
  // Touch and narrow screens: the tower is one screen and a finger does not move between floors.
  // "here" is then the floor, instead of the scroll position.
  var flat = false;
  var here = 0;
  var towerTop = function () { return tower.getBoundingClientRect().top + window.scrollY; };
  var anchor = function (i) { return towerTop() + starts[i]; };
  var measure = function () {
    vh = shaft.offsetHeight;
    flat = touch.matches;
    document.documentElement.classList.toggle("is-flat", flat);
    ride = reduce || flat ? 0 : vh * (phone.matches ? 0.75 : 1.3);
    dwell = flat ? 0 : vh * (reduce ? 0.7 : 0.35);
    step = ride + dwell;
    starts = [0];
    for (var i = 0; i < last; i++) starts.push(starts[i] + dwell + ride * (1 + scrollExtra(apart(i, i + 1))));
    tower.style.height = flat ? "" : Math.round(vh + starts[last]) + "px";
  };
  // Where the scroll position is: on floor i, p of the way to floor i + 1.
  var locate = function (t) {
    if (flat) return { i: here, p: 0 };
    if (t >= starts[last] - 1) return { i: last, p: 0 };
    t = Math.max(0, t);
    var i = 0;
    while (i < last - 1 && t >= starts[i + 1] - 1) i++;
    if (reduce) return { i: t - starts[i] > (starts[i + 1] - starts[i]) / 2 ? i + 1 : i, p: 0 };
    var extra = scrollExtra(apart(i, i + 1));
    return { i: i, p: warp(clamp((t - starts[i] - dwell / 2) / (ride * (1 + extra))), extra), extra: extra };
  };
  // the footer is below the street: only there can a touch screen scroll
  var ground = function () {
    document.documentElement.classList.toggle("on-ground", flat && here === last);
  };

  /* ---------------------------------------------------------------- the floors */
  var onStage = -1;
  var showStop = function (i, near) {
    floors.forEach(function (f, k) {
      f.el.classList.toggle("is-on", k === i);
      // only floors next to us fetch their photo
      f.el.classList.toggle("is-near", Math.abs(k - i) <= 1 || near.indexOf(k) !== -1);
    });
    onStage = i;
  };

  /* ---------------------------------------------------------------- the icon */
  var lift = $("lift");
  var iconSegs = all(".seg", lift);
  var setDigits = function (segs, n) {
    var text = String(n);
    segs[0].dataset.d = text.length > 1 ? text[0] : "";
    segs[1].dataset.d = text[text.length - 1];
  };
  var settled = 0;
  var sayTimer = null;
  var ding = function (el) {
    el.classList.remove("is-ding");
    void el.offsetWidth;
    el.classList.add("is-ding");
  };
  // "12. emelet – Garzon", "23–24. emelet – Kétszintes penthouse", "0 – Utca"
  var announce = function (f) {
    if (f.no === 0) return "0 – " + f.name;
    var card = f.el.querySelector(".card");
    var line = card && card.querySelector(".card__floor");
    var kicker = f.el.hasAttribute("data-detail-kicker") && card.querySelector(".card__kicker");
    var menuName = document.querySelector('#menu a[data-go="' + f.no + '"] span');
    var name = kicker ? kicker.textContent : menuName ? menuName.textContent : f.name;
    return (line ? line.textContent : f.no + ". emelet") + " – " + name;
  };
  var arrive = function (i) {
    if (i === settled) return;
    lift.classList.toggle("is-up", i < settled);
    if (galleries && galleries[settled] && galleries[settled].reset) galleries[settled].reset();
    settled = i;
    markCalls();
    // a touch screen has no scroll position to restore: a reload finds the floor here
    if (flat && !(history.state && history.state.dialog)) history.replaceState({ floor: floors[i].no }, "", location.href);
    if (galleries && galleries[i]) galleries[i].warm();
    var f = floors[i];
    setDigits(iconSegs, f.no);
    $("liftNo").textContent = f.no + ". emelet,";
    $("liftName").textContent = f.name;
    all("#menu a[data-go]").forEach(function (a) {
      a.setAttribute("aria-current", Number(a.dataset.go) === f.no ? "true" : "false");
    });
    ding(lift);
    clearTimeout(sayTimer);
    sayTimer = setTimeout(function () { $("liftSay").textContent = announce(f); }, 350);
  };

  /* ---------------------------------------------------------------- the car */
  var cab = $("cab");
  var q = function (sel) { return cab.querySelector(sel); };
  var box = q(".cab__box"), clip = q(".cab__clip"), shade = q(".cab__shade"), glass = q(".cab__glass");
  var doorL = q(".cab__door--left"), doorR = q(".cab__door--right");
  var shines = all(".cab__shine", cab);
  var strips = q(".cab__strips"), bars = all("i", strips);
  var panel = q(".cab__panel"), display = $("cabDisplay"), cabSegs = all(".seg", display), cabName = q(".cab__name");
  var keys = {};
  all("[data-key]", cab).forEach(function (k) { keys[k.dataset.key] = k; });
  var cabOn = false, route = "", rect = null, dinged = false;
  // the floor on the panel that the lift is passing right now
  var passing = null;
  var pass = function (no) {
    if (no === passing) return;
    if (passing !== null) keys[passing].classList.remove("is-passing");
    passing = no;
    if (no !== null) keys[no].classList.add("is-passing");
  };

  var doorsWanted = function () {
    all("img[data-lazy]", cab).forEach(function (img) { img.loading = "eager"; img.removeAttribute("data-lazy"); });
  };
  var openCab = function () {
    doorsWanted();
    cabOn = true;
    cab.classList.add("is-on");
    var icon = lift.getBoundingClientRect();
    var margin = phone.matches ? 0 : window.innerWidth * 0.04;
    var marginY = phone.matches ? window.innerWidth * 0.02 : margin;
    var W = cab.offsetWidth, H = cab.offsetHeight;
    box.style.inset = marginY + "px " + margin + "px";
    var digits = display.querySelector(".cab__digits");
    var dw = display.offsetWidth, dh = digits.offsetHeight;
    var small = lift.querySelector(".lift__digits").getBoundingClientRect();
    var big = Math.min(phone.matches ? 2.6 : 5, H * 0.16 / dh, (W - 2 * margin - 32) / dw);
    var below = calls.offsetHeight && H > W ? calls.getBoundingClientRect().bottom + 10 : 0;
    rect = {
      icon: icon, margin: margin, marginY: marginY, W: W, H: H,
      from: { x: small.left + small.width / 2, y: small.top + small.height / 2, s: small.height / dh },
      to: { x: W / 2, y: Math.max(marginY + 20, below && below + digits.offsetTop * big) + dh * big / 2, s: big },
      cx: dw / 2, cy: digits.offsetTop + dh / 2
    };
  };
  var closeCab = function () {
    if (!cabOn) return;
    cabOn = false;
    route = "";
    pass(null);
    dinged = false;
    cab.classList.remove("is-on");
    lift.classList.remove("is-away");
  };

  var setRoute = function (a, b) {
    var id = a + ">" + b;
    if (id === route) return;
    route = id;
    Object.keys(keys).forEach(function (k) {
      keys[k].classList.remove("is-there"); // left over from an earlier ride
      keys[k].classList.toggle("is-from", Number(k) === floors[a].no);
      keys[k].classList.toggle("is-to", Number(k) === floors[b].no);
    });
    q(".cab__from").textContent = floors[a].no + " " + floors[a].name;
    q(".cab__to").textContent = floors[b].no + " " + floors[b].name;
    cab.classList.toggle("is-up", floors[b].no > floors[a].no);
  };

  // i → j, p of the way. "back" means the visitor is riding this stretch the other way round.
  // "extra" is how much longer than a one-floor ride this one is
  var render = function (i, j, p, back, extra) {
    if (p <= 0.001 || p >= 0.999) {
      var at = p < 0.5 ? i : j;
      closeCab();
      if (onStage !== at) showStop(at, []);
      floors.forEach(function (f) { veil(f, ""); });
      arrive(at);
      return;
    }
    if (!cabOn) openCab();
    var here = p < 0.5 ? i : j;
    if (onStage !== here) showStop(here, [i, j]);

    var grow = smooth(seg(p, 0, 0.14)) * (1 - smooth(seg(p, 0.85, 1)));
    var shut = expo(seg(p, 0.18, 0.34)) * (1 - expo(seg(p, 0.66, 0.84)));
    var travel = seg(p, 0.34, 0.66);
    // streaks, tremble and chevrons keep their speed however long the ride is
    var pace = (0.32 + (extra || 0)) / 0.32;

    // the card of the floor we leave goes, the next one comes as the car shrinks
    veil(floors[i], 1 - seg(p, 0, 0.1));
    veil(floors[j], seg(p, 0.88, 1));

    // the car grows out of the icon
    var r = rect.icon, m = rect.margin, my = rect.marginY;
    clip.style.clipPath = "inset(" +
      mix(r.top, my, grow) + "px " + mix(rect.W - r.right, m, grow) + "px " +
      mix(rect.H - r.bottom, my, grow) + "px " + mix(r.left, m, grow) + "px round " + mix(12, 24, grow) + "px)";
    // the room we leave stays visible as the doors close; the next one is clear as they open
    var open = p < 0.5 ? 0 : seg(p, 0.66, 0.84);
    shade.style.opacity = grow * 0.7 * (1 - open * 0.85);
    glass.style.opacity = 1 - open;

    // doors, with light sliding over the metal while they move
    doorL.style.transform = "translate3d(" + (-101 * (1 - shut)) + "%,0,0)";
    doorR.style.transform = "translate3d(" + (101 * (1 - shut)) + "%,0,0)";
    shines.forEach(function (s) {
      s.style.opacity = shut > 0.01 && shut < 0.99 ? 1 : 0;
      s.style.transform = "translate3d(" + (-120 + shut * 440) + "%,0,0)";
    });

    // the ride: light streaks run past, the car trembles, the digits count
    var going = Math.sin(Math.PI * travel);
    var down = floors[j].no < floors[i].no;
    strips.style.opacity = going;
    bars.forEach(function (bar, k) {
      var run = (travel * pace * (3 + k % 3) + k * 0.23) % 1;
      bar.style.transform = "translate3d(0," + (down ? 100 - run * 200 : run * 200 - 100) + "%,0)";
    });
    var shake = travel > 0 && travel < 1 ? going : 0;
    box.style.transform = "translate3d(" + (Math.sin(travel * pace * 95) * 1.3 * shake) + "px," + (Math.cos(travel * pace * 131) * 1.7 * shake) + "px,0)";

    // every floor in between gets its turn, on the display and on the panel
    var n = Math.round(mix(floors[i].no, floors[j].no, travel));
    setDigits(cabSegs, n);
    pass(n === floors[i].no || n === floors[j].no ? null : n);
    setRoute(back ? j : i, back ? i : j);
    var target = back ? i : j;
    var reading = floors[travel > 0.5 ? j : i];
    cabName.textContent = reading.name;
    var there = back ? travel <= 0.02 : travel >= 0.98;
    if (there && !dinged && shut > 0.9) { ding(display); dinged = true; }
    else if (travel > 0.2 && travel < 0.8) { dinged = false; display.classList.remove("is-ding"); }
    keys[floors[target].no].classList.toggle("is-there", there);
    q(".cab__chevrons").style.transform = "translate3d(0," + ((travel * pace * 8) % 1 - 0.5) * (floors[target].no < floors[back ? j : i].no ? 14 : -14) + "px,0)";

    // the big display travels from the icon to the head of the car and back
    var a = rect.from, b = rect.to;
    var s = mix(a.s, b.s, grow);
    display.style.transform = "translate3d(" + (mix(a.x, b.x, grow) - rect.cx * s) + "px," + (mix(a.y, b.y, grow) - rect.cy * s) + "px,0) scale(" + s + ")";
    display.style.setProperty("--grow", grow);
    panel.style.opacity = seg(p, 0.07, 0.16) * (1 - seg(p, 0.84, 0.92));
    lift.classList.toggle("is-away", grow > 0.03);
  };

  /* ---------------------------------------------------------------- scroll drives it */
  var current = 0;   // eased tower offset
  var target = 0;
  var lastShown = 0;
  var back = false;
  var express = false;
  var running = false;

  var draw = function () {
    var at = locate(current);
    if (current !== lastShown) {
      back = current < lastShown;
      lastShown = current;
    }
    if (reduce || flat || at.i >= last) {
      closeCab();
      if (onStage !== at.i) showStop(at.i, []);
      floors.forEach(function (f) { veil(f, ""); });
      arrive(at.i);
      return;
    }
    render(at.i, at.i + 1, at.p, back && at.p > 0 && at.p < 1, at.extra);
  };
  var before = 0;
  var frame = function (now) {
    var dt = Math.min(64, now - before || 16);
    before = now;
    if (!express) {
      var gap = target - current;
      // a little weight for wheels; touch screens have their own
      if (reduce || phone.matches || Math.abs(gap) > step * 1.5 || Math.abs(gap) < 0.6) current = target;
      else current += gap * (1 - Math.pow(0.8, dt / 16));
      draw();
    }
    if (express || current !== target) requestAnimationFrame(frame);
    else running = false;
  };
  var wake = function () {
    if (!running) { running = true; before = 0; requestAnimationFrame(frame); }
  };
  var onScroll = function () {
    if (flat) return;
    target = window.scrollY - towerTop();
    wake();
  };
  var snap = function () {
    target = current = lastShown = window.scrollY - towerTop();
    back = false;
    draw();
  };
  var jumpTo = function (y) {
    window.scrollTo({ top: y, behavior: "instant" });
  };
  // be on floor i, without a ride
  var goFloor = function (i) {
    if (!flat) { jumpTo(anchor(i)); return; }
    here = i;
    ground();
    jumpTo(0);
  };

  /* ---------------------------------------------------------------- the express ride (menu, links) */
  var focusIn = function (el) {
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
  };
  var travelTo = function (i, done) {
    var land = function () {
      goFloor(i);
      express = false;
      snap();
      if (done) done();
      else focusIn(floors[i].el);
    };
    var from = settled;
    if (reduce || from === i || express) { land(); return; }
    express = true;
    if (flat) {
      document.documentElement.classList.remove("on-ground");
      jumpTo(0);
    }
    wake();
    var start = null, moved = false;
    var total = menuTime(apart(from, i));
    var extra = total / 1500 - 1;
    var go = function (now) {
      if (start === null) start = now;
      var done = clamp((now - start) / total);
      var p = warp(done, extra);
      if (p >= 0.5 && !moved) { moved = true; if (!flat) jumpTo(anchor(i)); }
      render(from, i, Math.min(p, 0.9995), false, extra);
      if (done < 1) requestAnimationFrame(go);
      else land();
    };
    requestAnimationFrame(go);
  };

  /* ---------------------------------------------------------------- floor galleries */
  // A floor's other photos come from the list in its template (the detail view reads the same one).
  // A picture is built early but only gets its address when it is next in line.
  var navIcons = $("navIcons").content.querySelectorAll("svg");
  var slideOf = function (photo) {
    var picture = document.createElement("picture");
    picture.className = "scene slide";
    picture.setAttribute("aria-hidden", "true");
    var img = document.createElement("img");
    img.alt = photo.alt;
    img.loading = "lazy";
    img.decoding = "async";
    img.width = photo.width;
    img.height = photo.height;
    img.style.objectPosition = photo.focus + " 50%";
    picture.appendChild(img);
    picture.fetch = function () {
      if (img.getAttribute("src")) return;
      img.sizes = photo.sizes;
      img.srcset = photo.srcset;
      img.src = photo.src;
    };
    // resolves when it can be painted, so nothing empty is ever faded in
    picture.ready = function () {
      picture.fetch();
      img.loading = "eager";
      var decoded = img.decode ? img.decode().catch(function () {}) : Promise.resolve();
      return Promise.race([decoded, new Promise(function (done) { setTimeout(done, 4000); })]);
    };
    return picture;
  };
  // Our office has more to say than photographs: each of its slides carries a panel. The panels are
  // clones of the sections in the "Irodánk" sheet, so there is only one copy of the text.
  var PANELS = {
    9: [
      { name: "Rólunk", from: "rolunk", pick: [":scope > div", ":scope > .stats"], kind: "about" },
      { name: "Így dolgozunk", from: "szolgaltatasok", pick: [":scope > h3", ":scope > .steps"], kind: "steps" },
      { name: "Csapatunk", from: "team", pick: [":scope > h3", ":scope > .grid4"], kind: "team", drop: "blockquote" },
      { name: "Vélemények", from: "velemenyek", pick: [":scope > h3", ":scope > .block__lead", ":scope > .reviews"], kind: "reviews" }
    ]
  };
  var panelOf = function (spec, id) {
    var panel = document.createElement("section");
    panel.className = "floor-panel floor-panel--" + spec.kind;
    var source = $(spec.from);
    spec.pick.forEach(function (selector) { panel.appendChild(source.querySelector(selector).cloneNode(true)); });
    all("[id]", panel).forEach(function (el) { el.removeAttribute("id"); });
    if (spec.drop) all(spec.drop, panel).forEach(function (el) { el.remove(); });
    all(".person__photo img", panel).forEach(function (img) { img.sizes = "220px"; });
    panel.querySelector("h3").id = id;
    panel.setAttribute("aria-labelledby", id);
    return panel;
  };
  var plainSlide = function () {
    var plain = document.createElement("div");
    plain.className = "scene slide slide--plain";
    plain.setAttribute("aria-hidden", "true");
    plain.fetch = function () {};
    plain.ready = function () { return Promise.resolve(); };
    return plain;
  };
  var galleries = floors.map(function (f) {
    var more = f.el.querySelector("template.more");
    var photos = more ? all("img[data-full]", more.content).map(function (img) {
      var get = function (name) { return img.getAttribute(name); };
      return { src: get("src"), srcset: get("srcset"), sizes: get("sizes"), width: get("width"), height: get("height"), alt: img.alt, focus: img.dataset.focus || "50%" };
    }) : [];
    var specs = PANELS[f.no] || null;
    if (f.no === 24 || f.no === 0 || (!photos.length && !specs)) return null;
    var extra = Math.max(photos.length, specs ? specs.length : 0);
    var main = f.el.querySelector(".scene");
    var total = extra + 1;
    var at = 0;
    var slides = null;
    var hide = null;
    var nav = document.createElement("div");
    nav.className = "gallery";
    var button = function (label, side, k) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "gallery__btn gallery__btn--" + side;
      b.setAttribute("aria-label", label);
      b.appendChild(navIcons[k].cloneNode(true));
      nav.appendChild(b);
      return b;
    };
    var prev = button(specs ? "Előző" : "Előző kép", "prev", 0);
    var next = button(specs ? "Következő" : "Következő kép", "next", 1);
    var counter = document.createElement("p");
    counter.className = "gallery__count";
    counter.setAttribute("aria-hidden", "true");
    counter.textContent = "1 / " + total;
    var say = document.createElement("p");
    say.className = "sr-only";
    say.setAttribute("aria-live", "polite");
    nav.appendChild(counter);
    nav.appendChild(say);
    f.el.appendChild(nav);
    f.nav = nav;
    var card = f.el.querySelector(".card");
    var panels = [];
    var front = card; // the card or the panel on screen
    var measureFront = function () {
      if (!front.offsetHeight) return;
      nav.style.setProperty("--card-h", front.offsetHeight + "px");
      if (front === card) return;
      // only a panel that really scrolls becomes a scroll stop for keys and fingers
      var scrolls = front.scrollHeight > front.clientHeight + 1;
      front.classList.toggle("is-scroll", scrolls);
      if (scrolls) front.setAttribute("tabindex", "0");
      else front.removeAttribute("tabindex");
    };
    var watch = window.ResizeObserver ? new ResizeObserver(measureFront) : null;
    if (watch) watch.observe(card);
    var showPanel = function (to) {
      if (!specs) return;
      if (to && !panels[to - 1]) {
        var panel = panelOf(specs[to - 1], "panel-" + f.no + "-" + to);
        panels[to - 1] = panel;
        f.inner.appendChild(panel);
        if (watch) watch.observe(panel);
      }
      card.hidden = to !== 0;
      card.inert = to !== 0;
      panels.forEach(function (panel, k) {
        panel.hidden = k + 1 !== to;
        panel.inert = k + 1 !== to;
      });
      front = to ? panels[to - 1] : card;
      front.scrollTop = 0;
      f.el.classList.toggle("has-panel", to > 0);
      f.el.classList.toggle("has-plain", to > 0 && !photos[to - 1]);
      measureFront();
    };

    var build = function () {
      if (slides) return;
      slides = [];
      for (var k = 0; k < extra; k++) slides.push(photos[k] ? slideOf(photos[k]) : plainSlide());
      var after = main;
      slides.forEach(function (slide) { f.el.insertBefore(slide, after.nextSibling); after = slide; });
    };
    // fetch one picture ahead (index 0 is the floor's own photo, already there)
    var ahead = function (k) {
      k = (k + total) % total;
      if (!k) return;
      build();
      slides[k - 1].fetch();
    };
    var visible = 0;
    var turn = 0;
    var paint = function (to, dir) {
      var from = visible;
      visible = to;
      counter.textContent = (to + 1) + " / " + total;
      say.textContent = specs
        ? (to + 1) + ". dia, összesen " + total + ": " + (to ? specs[to - 1].name : f.name)
        : (to + 1) + ". kép, összesen " + total + ": " + (to ? photos[to - 1].alt : main.querySelector("img").alt);
      showPanel(to);
      main.setAttribute("aria-hidden", to ? "true" : "false");
      clearTimeout(hide);
      slides.forEach(function (slide, k) {
        var now = k + 1 === to;
        slide.classList.toggle("is-prev", k + 1 === from && from !== to && to !== 0);
        slide.style.setProperty("--from", (dir * 3) + "%");
        slide.classList.toggle("is-shown", now);
        slide.setAttribute("aria-hidden", now ? "false" : "true");
      });
      // the one underneath goes once the new one has covered it
      hide = setTimeout(function () { slides.forEach(function (slide) { slide.classList.remove("is-prev"); }); }, 500);
    };
    var show = function (to, dir) {
      build();
      at = (to + total) % total;
      var mine = ++turn;
      var then = function () {
        if (mine !== turn) return;
        paint(at, dir);
        ahead(at + dir);
      };
      if (at) slides[at - 1].ready().then(then);
      else then();
    };
    var step = function (dir) { show(at + dir, dir); };
    prev.addEventListener("click", function () { step(-1); });
    next.addEventListener("click", function () { step(1); });
    // our office starts again from the first slide each time the lift has left it
    var reset = function () {
      turn++;
      at = 0;
      if (slides) paint(0, -1);
    };
    return { step: step, warm: function () { ahead(at + 1); }, reset: specs ? reset : null };
  });

  // arrow keys browse the floor on screen
  document.addEventListener("keydown", function (e) {
    if ((e.key !== "ArrowLeft" && e.key !== "ArrowRight") || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    if (document.querySelector("dialog[open]") || e.target.closest("input, select, textarea")) return;
    var gallery = galleries[settled];
    if (!gallery || cabOn || window.scrollY - towerTop() > starts[last] + vh / 2) return; // down in the footer
    e.preventDefault();
    gallery.step(e.key === "ArrowRight" ? 1 : -1);
  });
  // and a sideways swipe does the same on touch screens
  var swipe = null;
  tower.addEventListener("pointerdown", function (e) {
    swipe = e.pointerType === "mouse" ? null : { x: e.clientX, y: e.clientY };
  });
  tower.addEventListener("pointerup", function (e) {
    if (!swipe) return;
    var dx = e.clientX - swipe.x;
    var dy = e.clientY - swipe.y;
    swipe = null;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.5 || cabOn) return;
    if (galleries[settled]) galleries[settled].step(dx < 0 ? 1 : -1);
  });
  tower.addEventListener("pointercancel", function () { swipe = null; });

  /* ---------------------------------------------------------------- dialogs and history */
  // A dialog never shows in the address. While one is open there is one extra history entry, so the
  // Back button closes it; a reload finds nothing that would open it again.
  var bare = function () { return location.pathname + location.search; };
  var inEntry = function () { return !!(history.state && history.state.dialog); };
  var anyOpen = function () { return !!document.querySelector("dialog[open]"); };
  var leaving = false;
  var nextHash = null; // a floor chosen in a dialog, written once the extra entry is gone
  var openedAt = 0;    // where the page was when the first dialog opened
  var pushed = false;  // our extra entry is there
  var showDialog = function (d) {
    if (!inEntry()) {
      openedAt = window.scrollY;
      history.replaceState({ floor: floors[settled].no }, "", bare());
      history.scrollRestoration = "manual"; // going back must not move the page
      history.pushState({ dialog: true, floor: floors[settled].no }, "", bare());
      pushed = true;
    }
    d.showModal();
  };
  var setFloorHash = function (id) {
    if (inEntry()) nextHash = id;
    else history.replaceState(null, "", "#" + id);
  };
  all("dialog").forEach(function (d) {
    d.addEventListener("close", function () {
      // not at once: one dialog often hands over to another
      setTimeout(function () {
        if (!anyOpen() && inEntry() && !leaving) { leaving = true; history.back(); }
      }, 60);
    });
  });
  window.addEventListener("popstate", function () {
    leaving = false;
    if (inEntry()) {
      // forward again into a dialog that is closed: leave it closed
      if (!anyOpen()) history.replaceState(null, "", bare());
      return;
    }
    var ours = pushed;
    pushed = false;
    if (!ours) return; // a floor address walked back to: the hashchange handler has it
    all("dialog[open]").forEach(function (d) { d.close(); });
    history.scrollRestoration = "auto";
    if (nextHash) { history.replaceState(null, "", "#" + nextHash); nextHash = null; return; }
    // going back must leave the page where it was; after a load with a floor in the address the
    // browser would otherwise go to the top
    var y = openedAt;
    var stay = function () { if (Math.abs(window.scrollY - y) > 2) { jumpTo(y); snap(); } };
    stay();
    requestAnimationFrame(stay);
  });

  /* ---------------------------------------------------------------- dialogs and links */
  var menu = $("menu");
  var menuBody = menu.querySelector(".menu__body");
  var closing = false;
  var motions = [];
  // the panel's outline when it is still the icon: both hang from the same top right corner
  var asIcon = function () {
    var panel = menu.getBoundingClientRect();
    var small = lift.getBoundingClientRect();
    return "inset(0px 0px " + Math.max(0, panel.height - small.height) + "px " + Math.max(0, panel.width - small.width) + "px round 12px)";
  };
  var asPanel = "inset(0px 0px 0px 0px round 14px)";
  var openMenu = function () {
    var from = lift.getBoundingClientRect();
    setDigits(all("#menuDisplay .seg"), floors[settled].no);
    menu.querySelector("#menuDisplay .lift__name").textContent = floors[settled].name;
    showDialog(menu);
    menu.scrollTop = 0;
    lift.setAttribute("aria-expanded", "true");
    var here = menu.querySelector('[aria-current="true"]') || menu.querySelector("a[data-go]");
    here.focus({ preventScroll: true });
    if (reduce || !menu.animate || !from.width) return;
    motions = [
      menu.animate([{ clipPath: asIcon() }, { clipPath: asPanel }], { duration: 360, easing: "cubic-bezier(.2,.8,.2,1)" }),
      menuBody.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220, delay: 180, fill: "backwards" })
    ];
  };
  // content fades, then the panel shrinks back into the icon
  var closeMenu = function () {
    if (!menu.open || closing) return;
    if (reduce || !menu.animate) { menu.close(); return; }
    closing = true;
    menu.scrollTop = 0;
    motions = [
      menuBody.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 130, fill: "forwards" }),
      menu.animate([{ clipPath: asPanel }, { clipPath: asIcon() }], { duration: 270, delay: 90, easing: "cubic-bezier(.4,0,.2,1)", fill: "forwards" })
    ];
    motions[1].onfinish = function () { menu.close(); };
  };
  lift.addEventListener("click", openMenu);
  $("menuClose").addEventListener("click", closeMenu);
  menu.addEventListener("cancel", function (e) { e.preventDefault(); closeMenu(); });
  menu.addEventListener("close", function () {
    motions.forEach(function (animation) { animation.cancel(); });
    motions = [];
    closing = false;
    lift.setAttribute("aria-expanded", "false");
  });
  // click outside closes
  all("dialog.menu").forEach(function (d) {
    d.addEventListener("click", function (e) {
      if (e.target !== d) return;
      var r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) {
        if (d === menu) closeMenu();
        else d.close();
      }
    });
  });

  var openDetail = function (stop) {
    var card = stop.querySelector(".card");
    var copy = function (to, sel) {
      var node = card.querySelector(sel);
      $(to).innerHTML = node ? node.innerHTML : "";
    };
    $("d-title").textContent = card.querySelector(".card__title").textContent;
    var meta = [card.querySelector(".card__floor").textContent];
    if (stop.hasAttribute("data-detail-kicker")) meta.push(card.querySelector(".card__kicker").textContent.toLowerCase());
    meta.push(card.querySelector(".badge").textContent.toLowerCase());
    $("d-meta").textContent = meta.join(", ");
    copy("d-price", ".card__price");
    copy("d-specs", ".card__specs");
    copy("d-features", ".card__features");
    $("d-loc").innerHTML = card.querySelector(".card__loc").outerHTML;
    var more = stop.querySelector("template.more").content;
    $("d-text").innerHTML = more.querySelector("p").outerHTML;
    // features that only the detail view has room for
    all("li", more).forEach(function (li) { $("d-features").appendChild(li.cloneNode(true)); });
    var scene = stop.querySelector(".scene:not(.slide) img");
    var photos = [{ src: scene.currentSrc || scene.src, thumb: scene.currentSrc || scene.src, alt: scene.alt }].concat(all("img", more).map(function (img) {
      return { src: img.dataset.full || img.getAttribute("src"), thumb: img.getAttribute("src"), alt: img.alt };
    }));
    var main = $("d-main");
    var thumbs = $("d-thumbs");
    thumbs.textContent = "";
    var choose = function (k) {
      main.src = photos[k].src;
      main.alt = photos[k].alt;
      all("button", thumbs).forEach(function (b, n) { b.setAttribute("aria-pressed", n === k ? "true" : "false"); });
    };
    photos.forEach(function (photo, k) {
      var b = document.createElement("button");
      b.type = "button";
      b.setAttribute("aria-label", (k + 1) + ". kép: " + photo.alt);
      var img = document.createElement("img");
      img.src = photo.thumb;
      img.alt = "";
      b.appendChild(img);
      b.addEventListener("click", function () { choose(k); });
      thumbs.appendChild(b);
    });
    choose(0);
  };
  var openSheet = function (id, stop) {
    var d = $(id);
    if (id === "detail") openDetail(stop);
    showDialog(d);
    d.scrollTop = 0;
  };

  // old and new anchors: a floor, or a place inside a sheet
  var PLACES = { ingatlanok: "f23" };
  var SHEETS = {
    szolgaltatasok: "dlg-house", rolunk: "dlg-house", team: "dlg-house", velemenyek: "dlg-house",
    finanszirozas: "dlg-house", partnerbankok: "dlg-house", gyik: "dlg-house",
    kapcsolat: "dlg-contact", megtekintes: "dlg-contact"
  };
  var showSheet = function (id) {
    openSheet(SHEETS[id]);
    var part = $(id);
    // the first thing in a sheet is simply its top
    if (id !== "kapcsolat") part.scrollIntoView({ behavior: "instant", block: "start" });
  };
  var goTo = function (id) {
    if (id === "tartalom") { focusIn($("tartalom")); return; }
    if (SHEETS[id]) { showSheet(id); return; }
    var el = $(PLACES[id] || id);
    if (el) travelTo(stops.indexOf(el.closest(".stop")));
  };

  document.addEventListener("click", function (e) {
    var opener = e.target.closest("[data-open]");
    // the teaser on the roof opens the details of another floor
    if (opener) { openSheet(opener.dataset.open, $(opener.dataset.stop) || opener.closest(".stop")); return; }
    var link = e.target.closest('a[href^="#"]');
    if (!link) return;
    var id = link.getAttribute("href").slice(1);
    var el = $(PLACES[id] || id);
    if (!SHEETS[id] && id !== "tartalom" && !(el && el.closest(".stop"))) return;
    e.preventDefault();
    var dialog = link.closest("dialog");
    if (dialog) dialog.close();
    // after the dialog has given the focus back
    requestAnimationFrame(function () {
      goTo(id);
      if (id !== "tartalom" && !SHEETS[id]) setFloorHash(id);
    });
  });

  /* ---------------------------------------------------------------- call buttons (touch screens) */
  var upButton = $("callUp");
  var downButton = $("callDown");
  var litTimer = null;
  var placeCalls = function () {
    var panel = lift.getBoundingClientRect();
    if (!panel.width) return;
    calls.style.setProperty("--panel-bottom", Math.round(panel.bottom) + "px");
    calls.style.setProperty("--panel-width", Math.round(panel.width) + "px");
    calls.style.setProperty("--panel-right", Math.round(document.documentElement.clientWidth - panel.right) + "px");
  };
  function markCalls() {
    var up = $("callUp");
    if (!up) return;
    up.setAttribute("aria-disabled", settled === 0 ? "true" : "false");
    $("callDown").setAttribute("aria-disabled", settled === last ? "true" : "false");
  }
  var unlight = function () {
    clearTimeout(litTimer);
    upButton.classList.remove("is-lit");
    downButton.classList.remove("is-lit");
  };
  // one stop up (-1) or down (+1), with the same ride as the menu
  var call = function (button, dir) {
    stopHint();
    if (express) return; // a ride is on: no queue
    var to = settled + dir;
    if (button.getAttribute("aria-disabled") === "true" || to < 0 || to > last) return;
    unlight();
    button.classList.add("is-lit");
    history.replaceState(null, "", "#f" + floors[to].no);
    travelTo(to, function () {
      // without a ride the light still shows for a moment
      if (reduce) litTimer = setTimeout(unlight, 500);
      else unlight();
    });
  };
  upButton.addEventListener("click", function () { call(upButton, -1); });
  downButton.addEventListener("click", function () { call(downButton, 1); });

  // "these are lift buttons": a soft pulse on the first visit
  var HINT = "bt-liftHint";
  var hintTimer = null;
  var tried = false;
  var stopHint = function () {
    tried = true;
    clearTimeout(hintTimer);
    calls.classList.remove("is-hint", "is-ring");
  };
  var seen = function () {
    try { return localStorage.getItem(HINT) === "1"; } catch (e) { return false; }
  };
  var hint = function () {
    if (tried || seen() || !calls.offsetWidth) return;
    try { localStorage.setItem(HINT, "1"); } catch (e) { /* once per page then */ }
    if (reduce) {
      calls.classList.add("is-ring");
      hintTimer = setTimeout(function () { calls.classList.remove("is-ring"); }, 4000);
    } else {
      calls.classList.add("is-hint");
      hintTimer = setTimeout(function () { calls.classList.remove("is-hint"); }, 5600);
    }
  };
  var heroReady = function () {
    var img = floors[0].el.querySelector(".scene img");
    var painted = img.decode ? img.decode().catch(function () {}) : Promise.resolve();
    painted.then(function () { hintTimer = setTimeout(hint, 1500); });
  };
  if (document.readyState === "complete") heroReady();
  else window.addEventListener("load", heroReady);

  // tabbing onto another floor takes the page there
  tower.addEventListener("focusin", function (e) {
    var stop = e.target.closest(".stop");
    if (!stop || express) return;
    var i = stops.indexOf(stop);
    if (i === settled && !cabOn) return;
    goFloor(i);
    snap();
  });

  window.addEventListener("scroll", onScroll, { passive: true });
  var resize = function () {
    var at = settled;
    var inTower = flat || window.scrollY - towerTop() <= starts[last] + 2;
    var scrolled = window.scrollY;
    closeCab();
    measure();
    placeCalls();
    if (flat) {
      here = at;
      ground();
      if (at !== last) jumpTo(0);
    } else if (inTower && scrolled > 0) jumpTo(anchor(at));
    snap();
  };
  var width = window.innerWidth, height = 0;
  window.addEventListener("resize", function () {
    // a phone's toolbar sliding away is not a new layout
    if (window.innerWidth === width && Math.abs(shaft.offsetHeight - height) < 2) return;
    width = window.innerWidth;
    height = shaft.offsetHeight;
    resize();
  });

  measure();
  height = vh;
  placeCalls();
  markCalls();
  window.addEventListener("load", placeCalls);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(placeCalls);
  showStop(0, []);
  snap();
  // On load an address can only name a floor: we are simply there. Anything else is cleared.
  var kept = history.state && history.state.floor;
  if (inEntry()) history.replaceState(null, "", location.href);
  history.scrollRestoration = "auto";
  if (location.hash) {
    var id = location.hash.slice(1);
    var el = $(PLACES[id] || id);
    if (el && el.classList.contains("stop")) {
      goFloor(stops.indexOf(el));
      snap();
    } else {
      history.replaceState(null, "", bare());
    }
  }
  if (flat && !location.hash && typeof kept === "number" && indexOf(kept) > 0) {
    goFloor(indexOf(kept));
    snap();
  }

  // an address typed or walked back to with the browser's buttons is ridden to
  window.addEventListener("hashchange", function () {
    var id = location.hash.slice(1);
    var el = id && $(PLACES[id] || id);
    if (el && el.classList.contains("stop") && !express) travelTo(stops.indexOf(el));
  });

  // The clouds are costly to draw during page load, so they start drifting on the first sign of a
  // visitor. The door photo is fetched then too, ready for the first ride.
  var signs = ["pointerdown", "pointermove", "touchstart", "wheel", "scroll", "keydown"];
  var visitor = function () {
    signs.forEach(function (name) { window.removeEventListener(name, visitor); });
    document.documentElement.classList.add("is-visited");
    if (!reduce) doorsWanted();
  };
  signs.forEach(function (name) { window.addEventListener(name, visitor, { passive: true }); });
  if (window.scrollY > 0) visitor();

  /* ---------------------------------------------------------------- search: matches are floors to ride to */
  $("year").textContent = new Date().getFullYear();
  var form = $("searchForm");
  var fields = form.elements;
  var fold = function (text) {
    return text.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
  };
  var syncUnit = function () {
    var rent = fields.deal.value === "kiado";
    form.classList.toggle("is-rent", rent);
    fields.price.setAttribute("aria-label", rent ? "Legmagasabb bérleti díj, ezer forint havonta" : "Legmagasabb ár, millió forint");
  };
  form.addEventListener("change", function (e) {
    if (e.target.name === "deal") { fields.price.value = ""; syncUnit(); }
  });
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var deal = fields.deal.value;
    var type = fields.type.value;
    var place = fold(fields.loc.value);
    var max = parseFloat(fields.price.value.replace(",", ".").replace(/[^0-9.]/g, ""));
    if (deal === "kiado") max = max / 1000; // rent is asked in thousand Ft
    var found = all(".stop[data-tags]").filter(function (stop) {
      var tags = stop.dataset.tags.split(" ");
      var text = fold(stop.querySelector(".card__title").textContent + " " + stop.querySelector(".card__loc").textContent);
      return (!deal || tags.indexOf(deal) !== -1) &&
        tags.indexOf(type) !== -1 &&
        (!place || text.indexOf(place) !== -1) &&
        (isNaN(max) || parseFloat(stop.dataset.price) <= max);
    });
    var list = $("resultsList");
    list.textContent = "";
    found.forEach(function (stop) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.href = "#" + stop.id;
      var no = document.createElement("b");
      no.textContent = stop.dataset.floor;
      var text = document.createElement("span");
      text.textContent = stop.querySelector(".card__title").textContent;
      var small = document.createElement("small");
      small.textContent = stop.querySelector(".card__loc").textContent.trim() + ", " + stop.querySelector(".card__price").textContent;
      text.appendChild(small);
      a.appendChild(no);
      a.appendChild(text);
      li.appendChild(a);
      list.appendChild(li);
    });
    if (!found.length) {
      var li = document.createElement("li");
      li.className = "results__empty";
      li.textContent = "Nincs a szűrésnek megfelelő ingatlan. Próbáljon más keresési feltételeket.";
      list.appendChild(li);
    }
    showDialog($("results"));
    $("r-title").textContent = found.length + " találat";
  });
  syncUnit();

  /* ---------------------------------------------------------------- booking: no past dates */
  var date = $("bookingDate");
  var now = new Date();
  date.min = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  /* ---------------------------------------------------------------- demo forms: our own messages */
  var CHECKS = {
    text: function (v) { return v.trim() ? "" : "Kérem, adja meg a nevét."; },
    email: function (v) {
      if (!v.trim()) return "Kérem, adja meg az e-mail-címét.";
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim()) ? "" : "Kérem, érvényes e-mail-címet adjon meg.";
    },
    tel: function (v) {
      if (!v.trim()) return ""; // optional
      return /^\+?[\d\s()\/-]+$/.test(v.trim()) && v.replace(/\D/g, "").length >= 7 ? "" : "Kérem, érvényes telefonszámot adjon meg.";
    },
    date: function (v, el) {
      if (el.validity.badInput) return "Kérem, érvényes napot adjon meg.";
      if (!v) return "Kérem, válasszon napot.";
      return v < el.min ? "Kérem, mai vagy későbbi napot válasszon." : "";
    }
  };
  var errors = 0;
  all("form[data-demo]").forEach(function (f) {
    var status = f.querySelector(".form-status") || f.parentElement.querySelector(".form-status");
    // required fields, and the phone number, which is only checked when filled in
    var fields = all("input[required], input[type=tel]", f);
    var dirty = [];
    var sending = false; // the send button is being pressed: don't move it away with a message
    var say = document.createElement("p");
    say.className = "sr-only";
    say.setAttribute("aria-live", "polite");
    f.parentElement.insertBefore(say, f.nextSibling);
    f.noValidate = true; // without this script the browser's own checks still work

    fields.forEach(function (el) {
      var note = document.createElement("p");
      note.className = "field-error";
      note.id = "err-" + (++errors);
      var after = el.closest("label") || f; // the newsletter field has no label
      after.parentElement.insertBefore(note, after.nextSibling);
      el.dataset.error = note.id;
      el.setAttribute("aria-invalid", "false");
    });
    var show = function (el, message, aloud) {
      $(el.dataset.error).textContent = message;
      el.setAttribute("aria-invalid", message ? "true" : "false");
      if (message) el.setAttribute("aria-describedby", el.dataset.error);
      else el.removeAttribute("aria-describedby");
      if (aloud) say.textContent = message;
    };
    var check = function (el) { return CHECKS[el.type](el.value, el); };

    f.addEventListener("input", function (e) {
      status.textContent = "";
      if (fields.indexOf(e.target) === -1) return;
      if (dirty.indexOf(e.target) === -1) dirty.push(e.target);
      if (e.target.getAttribute("aria-invalid") === "true") show(e.target, check(e.target));
    });
    // after leaving a field that was typed in
    f.addEventListener("focusout", function (e) {
      var el = e.target;
      if (sending || fields.indexOf(el) === -1) return;
      if (dirty.indexOf(el) !== -1 || el.validity.badInput) show(el, check(el), true);
    });
    var button = f.querySelector('[type="submit"]');
    button.addEventListener("pointerdown", function () {
      sending = true;
      window.addEventListener("pointerup", function () { setTimeout(function () { sending = false; }, 0); }, { once: true });
    });
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      sending = false;
      var first = null;
      fields.forEach(function (el) {
        var message = check(el);
        show(el, message);
        if (message && !first) first = el;
      });
      if (first) { status.textContent = ""; first.focus(); return; }
      f.reset();
      dirty = [];
      say.textContent = "";
      status.textContent = f.getAttribute("data-demo");
    });
  });
  var hearts = all(".like");
  hearts.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var liked = !btn.classList.contains("is-liked");
      hearts.forEach(function (other) {
        if (other.getAttribute("aria-label") !== btn.getAttribute("aria-label")) return;
        other.classList.toggle("is-liked", liked);
        other.setAttribute("aria-pressed", liked ? "true" : "false");
      });
    });
  });
  document.addEventListener("click", function (e) {
    var btn = e.target.closest(".social-btn");
    if (!btn) return;
    btn.classList.remove("is-popping");
    void btn.offsetWidth;
    btn.classList.add("is-popping");
  });
  document.addEventListener("animationend", function (e) {
    if (e.target.classList.contains("social-btn")) e.target.classList.remove("is-popping");
  });

  /* ---------------------------------------------------------------- loan calculator */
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

  /* ---------------------------------------------------------------- FAQ: answers open with a smooth height change */
  if (!reduce && Element.prototype.animate) {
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
        };
      });
    });
  }
})();
