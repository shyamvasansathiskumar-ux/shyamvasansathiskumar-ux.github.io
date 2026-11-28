/* Everything the page does: the opening, the frame, sound, smooth scroll, the curve, the ID card,
   the two demos, text and scroll animation, and a few things left for people who look. */
(function () {
  "use strict";
  var d = document, root = d.documentElement;
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
  var pad = function (n, k) { n = String(Math.max(0, Math.round(n))); while (n.length < k) n = "0" + n; return n; };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var gsap = window.gsap, ST = window.ScrollTrigger, Split = window.SplitText;
  var anim = !!(gsap && ST) && !reduce;
  if (gsap && ST) gsap.registerPlugin(ST);
  if (gsap && Split) gsap.registerPlugin(Split);

  /* ---------- sound: interface ticks and a soft room tone, made here, off until asked ---------- */
  var ac = null, soundOn = false, tone = null;
  function ctx() { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); return ac; }
  function tick(f, v) {
    if (!soundOn) return;
    try {
      var a = ctx(), o = a.createOscillator(), g = a.createGain(), now = a.currentTime;
      o.type = "sine"; o.frequency.value = f || 1600; g.gain.setValueAtTime(v || .03, now); g.gain.exponentialRampToValueAtTime(.0001, now + .06);
      o.connect(g).connect(a.destination); o.start(now); o.stop(now + .07);
    } catch (e) {}
  }
  function toneOn() {
    try {
      var a = ctx(), out = a.createGain(), lp = a.createBiquadFilter(), lfo = a.createOscillator(), lg = a.createGain();
      lp.type = "lowpass"; lp.frequency.value = 600; out.gain.value = 0;
      var os = [130.8, 196, 246.9, 329.6].map(function (f, i) { var o = a.createOscillator(); o.type = "sine"; o.frequency.value = f; o.detune.value = (i - 1.5) * 4; var g = a.createGain(); g.gain.value = .22; o.connect(g).connect(lp); o.start(); return o; });
      lfo.frequency.value = .05; lg.gain.value = 180; lfo.connect(lg).connect(lp.frequency); lfo.start();
      lp.connect(out).connect(a.destination);
      out.gain.linearRampToValueAtTime(.045, a.currentTime + 3);
      tone = { out: out, os: os.concat([lfo]) };
    } catch (e) {}
  }
  function toneOff() {
    if (!tone || !ac) return;
    var t = tone; tone = null;
    try { t.out.gain.cancelScheduledValues(ac.currentTime); t.out.gain.setTargetAtTime(0, ac.currentTime, .3); setTimeout(function () { t.os.forEach(function (o) { try { o.stop(); } catch (e) {} }); }, 1500); } catch (e) {}
  }
  function setSound(on) {
    soundOn = on; $("#soundBtn").setAttribute("aria-pressed", on); $("#soundV").textContent = on ? "ON" : "–";
    if (on) { if (ac && ac.state === "suspended") ac.resume(); toneOn(); tick(1200); } else toneOff();
  }
  $("#soundBtn").addEventListener("click", function () { setSound(!soundOn); });
  $("#soundBtn2").addEventListener("click", function () { setSound(!soundOn); });
  $$("[data-snd]").forEach(function (el) { el.addEventListener("pointerenter", function () { tick(2100); }); el.addEventListener("click", function () { tick(900); }); });
  d.addEventListener("visibilitychange", function () { if (ac) { if (d.hidden) ac.suspend(); else if (soundOn) ac.resume(); } });

  /* ---------- menu on small screens ---------- */
  var sheet = $("#sheet"), menu = $("#menuBtn");
  function setMenu(open) { sheet.hidden = !open; menu.setAttribute("aria-expanded", open); menu.textContent = open ? "CLOSE" : "MENU"; }
  menu.addEventListener("click", function () { setMenu(sheet.hidden); });
  $$("a", sheet).forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });

  /* ---------- frame: Chennai clock, how far ahead it is, weather, pointer position ---------- */
  var clock = $("#clock"), ldTime = $("#ldTime");
  function chennai() { try { return new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" }).format(new Date()); } catch (e) { return "--:--"; } }
  var liveT = $("#liveT"), liveW = $("#liveW");
  function setTime(el, t) { if (!el) return; var p = t.split(":"); el.textContent = ""; el.appendChild(d.createTextNode(p[0])); var c = d.createElement("span"); c.className = "blink"; c.textContent = ":"; el.appendChild(c); el.appendChild(d.createTextNode(p[1] || "")); }
  function tickClock() { var t = chennai(); setTime(clock, t); setTime(liveT, t); if (ldTime) ldTime.textContent = t; }
  tickClock(); setInterval(tickClock, 10000);
  (function () {
    var diff = 330 + new Date().getTimezoneOffset(), loc = $("#hudLoc"); /* minutes Chennai is ahead of the visitor */
    if (!loc) return;
    if (diff === 0) { loc.dataset.tip = "You're on Chennai time too"; return; }
    var a = Math.abs(diff), h = Math.floor(a / 60), m = a % 60;
    loc.dataset.tip = "Chennai is " + (h ? h + " h " : "") + (m ? m + " min " : "") + (diff > 0 ? "ahead of you" : "behind you");
  })();
  var wx = $("#wx");
  function weather() {
    if (!window.fetch) return;
    fetch("https://api.open-meteo.com/v1/forecast?latitude=13.08&longitude=80.27&current=temperature_2m&timezone=Asia%2FKolkata", { credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store" })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { var t = j && j.current && j.current.temperature_2m; if (typeof t === "number" && isFinite(t) && t > -50 && t < 70) wx.textContent = Math.round(t) + "°C"; if (liveW) liveW.textContent = " and " + Math.round(t) + "°C"; })
      .catch(function () {});
  }
  weather(); setInterval(weather, 15 * 60 * 1000);
  var cx = $("#cx"), cy = $("#cy"), px = innerWidth / 2, py = innerHeight / 2;
  addEventListener("pointermove", function (e) { px = e.clientX; py = e.clientY; cx.textContent = pad(px, 4); cy.textContent = pad(py, 4); }, { passive: true });

  var rule = $("#rule");
  function crosses() {
    $$(".x", rule).forEach(function (e) { e.remove(); });
    var xs = $$("i", rule).map(function (c) { return c.getBoundingClientRect().left; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    [.333, .68].forEach(function (fy) { xs.forEach(function (x) { var e = d.createElement("span"); e.className = "x"; e.style.left = x + "px"; e.style.top = (fy * innerHeight) + "px"; rule.appendChild(e); }); });
  }
  crosses();

  var secs = $$("[data-rail]"), navLinks = $$(".nav a[href^='#']");

  /* ---------- smooth scroll ---------- */
  var lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new window.Lenis({ lerp: .085, wheelMultiplier: .95, touchMultiplier: 1.3, smoothWheel: true });
    if (gsap && ST) { lenis.on("scroll", ST.update); gsap.ticker.add(function (t) { lenis.raf(t * 1000); }); gsap.ticker.lagSmoothing(0); }
    else (function raf(t) { lenis.raf(t); requestAnimationFrame(raf); })(0);
  }
  function goTo(t) { if (!t) return; if (lenis) lenis.scrollTo(t, { offset: 0, duration: 1.5, easing: function (x) { return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; } }); else t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
  $$('a[href^="#"]').forEach(function (a) {
    a.addEventListener("click", function (e) {
      var t = $(a.getAttribute("href")); if (!t) return;
      e.preventDefault(); goTo(t);
      try { history.replaceState(null, "", a.getAttribute("href")); } catch (er) {}
    });
  });

  /* ---------- layout is measured once, and again only when it changes, never inside the frame loop ---------- */
  var cv = $$(".cvx").map(function (el) { return { el: el, top: 0, h: 0, on: false }; });
  var secTop = [], tlBox = { top: 0, h: 1 }, tl = $("#tl"), docH = 1;
  function measure() {
    var y = scrollY;
    cv.forEach(function (c) { var r = c.el.getBoundingClientRect(); c.top = r.top + y; c.h = r.height; });
    secTop = secs.map(function (s) { return s.getBoundingClientRect().top + y; });
    var r = tl.getBoundingClientRect(); tlBox = { top: r.top + y, h: r.height };
    docH = root.scrollHeight;
    measureLanyard();
    buildThread();
    stepMeasure();
  }
  var mq = 0;
  function remeasure() { if (mq) return; mq = requestAnimationFrame(function () { mq = 0; measure(); crosses(); }); }
  addEventListener("resize", remeasure);
  if (window.ResizeObserver) new ResizeObserver(remeasure).observe($("main"));
  addEventListener("load", remeasure);

  /* ---------- scroll: active section, timeline ---------- */
  var curSec = -1, stepBox = [], stepMeasure = function () {};
  function onScroll() {
    var H = innerHeight, y = scrollY;
    var cur = 0; for (var i = 0; i < secTop.length; i++) if (secTop[i] - y <= H * .5) cur = i;
    if (cur !== curSec) {
      curSec = cur;
      nodeEls.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + secs[cur].id); });
      navLinks.forEach(function (a) { a.classList.toggle("on", a.getAttribute("href") === "#" + secs[cur].id); });
    }
    tl.style.setProperty("--tlp", clamp((H * .62 - (tlBox.top - y)) / Math.max(1, tlBox.h - 60), 0, 1).toFixed(3));
  }
  addEventListener("scroll", onScroll, { passive: true });

  /* ---------- one frame loop for everything that moves continuously ---------- */
  var loops = [], lastT = performance.now(), lastY = scrollY, vel = 0;
  function frame(now) {
    var dt = Math.min(.05, Math.max(.001, (now - lastT) / 1000)); lastT = now;
    var y = scrollY, dy = y - lastY; lastY = y;
    vel += (dy / dt / 60 - vel) * .25; /* pixels per 60 Hz frame, smoothed */
    for (var i = 0; i < loops.length; i++) loops[i](dt, now, y);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  /* ---------- the thread: the pen that signed the opening keeps writing down the page.
     Each section opens when the ink reaches its knot in the margin. ---------- */
  var th = { svg: $("#thread"), road: $("#thRoad"), ink: $("#thInk"), nib: $("#thNib"), nodes: $("#thNodes"), total: 0, lut: [], L: 0, on: false };
  var thSecs = secs.filter(function (s) { return s.id !== "hero"; }), nodeLen = [], litFns = {};
  var nodeEls = thSecs.map(function (s) {
    var a = d.createElement("a"); a.href = "#" + s.id; a.className = "th-node"; a.setAttribute("aria-label", s.dataset.rail);
    var l = d.createElement("span"); l.className = "pix"; l.textContent = s.dataset.rail; a.appendChild(l); th.nodes.appendChild(a);
    a.addEventListener("click", function (e) { e.preventDefault(); goTo(s); });
    return a;
  });
  function onLit(sec, fn) { (litFns[sec.id] = litFns[sec.id] || []).push(fn); if (sec.classList.contains("lit")) fn(); }
  function f1(v) { return v.toFixed(1); }
  function buildThread() {
    if (!th.svg) return;
    var W = root.clientWidth, H = root.scrollHeight, y0 = scrollY;
    var gut = parseFloat(getComputedStyle($("#work")).paddingLeft) || 40, gx = gut / 2, R = Math.max(5, Math.min(15, gut * .3));
    th.svg.setAttribute("viewBox", "0 0 " + W + " " + H); th.svg.style.width = W + "px"; th.svg.style.height = H + "px"; th.nodes.style.height = H + "px";
    var b = $("#brandSig").getBoundingClientRect();
    var x = b.left + b.width * .96, y = b.top + b.height * .62, p = "M" + f1(x) + " " + f1(y);
    function C(x1, y1, x2, y2, x3, y3) { p += " C" + f1(x1) + " " + f1(y1) + " " + f1(x2) + " " + f1(y2) + " " + f1(x3) + " " + f1(y3); x = x3; y = y3; }
    function down(ty) { var h = ty - y; if (h <= 2) return; C(gx + R * .7, y + h * .33, gx - R * .7, y + h * .66, gx, ty); }
    function knot() { /* a handwritten loop around the section's point */
      var steps = 36, ys = y, k = (R * 2.6) / (Math.PI * 2);
      for (var i = 1; i <= steps; i++) { var t = i / steps * Math.PI * 2; p += " L" + f1(gx - R * Math.sin(t)) + " " + f1(ys + k * t + R * (1 - Math.cos(t)) * .9); }
      x = gx; y = ys + k * Math.PI * 2;
    }
    /* from the signature down into the margin */
    C(x + 14, y + 26, gx + 50, y + 30, gx, y + 64);
    /* a wide stroke under the first screen */
    var hb = $("#hero").getBoundingClientRect().bottom + y0, W2 = W - gut;
    down(hb - 170);
    C(gx, hb - 60, W * .36, hb - 70, W * .5, hb - 22);
    C(W * .66, hb + 26, gx + R * 3, hb + 10, gx, hb + 90);
    var anchors = thSecs.map(function (s) {
      var a = $(".idx", s) || $(".say-1", s) || s, r = a.getBoundingClientRect();
      return r.top + y0 + Math.min(r.height, 24) / 2;
    });
    anchors.forEach(function (ay, i) {
      down(Math.max(y + 4, ay - R * 1.4));
      nodeEls[i].style.transform = "translate(" + f1(gx) + "px," + f1(ay) + "px)";
      nodeEls[i]._y = ay;
      knot();
    });
    /* into my name at the end, and underline it */
    var g = $("#giant").getBoundingClientRect(), gy = g.bottom + y0 + 6;
    down(gy - 40);
    C(gx, gy + 6, gut + 10, gy + 14, gut + 60, gy + 12);
    C(W * .42, gy + 6, W * .72, gy - 4, W2, gy - 12);
    C(W2 + 34, gy - 14, W2 + 18, gy + 16, W2 - 70, gy + 20);
    th.road.setAttribute("d", p); th.ink.setAttribute("d", p);
    var total = th.ink.getTotalLength(), lut = [], my = -1e9, step = Math.max(4, total / 3000);
    for (var s2 = 0; s2 <= total; s2 += step) { var pt = th.ink.getPointAtLength(s2); if (pt.y > my) my = pt.y; lut.push(s2, my); }
    th.total = total; th.lut = lut;
    th.ink.style.strokeDasharray = total + " " + (total + 10);
    nodeLen = nodeEls.map(function (n) { return lenAtY(n._y); });
    th.on = true;
  }
  function lenAtY(ty) { var a = th.lut, lo = 0, hi = a.length / 2 - 1; if (!a.length) return 0; if (a[hi * 2 + 1] < ty) return th.total; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m * 2 + 1] < ty) lo = m + 1; else hi = m; } return a[lo * 2]; }
  loops.push(function (dt, now, y) {
    if (!th.on) return;
    var H = innerHeight, max = Math.max(1, docH - H), pr = clamp(y / max, 0, 1);
    var ty = y + H * (.62 + .38 * Math.pow(pr, 8)), Lt = lenAtY(ty);
    if (pr > .995) Lt = th.total;
    th.L = reduce ? Lt : th.L + (Lt - th.L) * (1 - Math.exp(-dt * 8));
    th.ink.style.strokeDashoffset = (th.total - th.L).toFixed(1);
    var pt = th.ink.getPointAtLength(th.L);
    th.nib.style.transform = "translate3d(" + f1(pt.x) + "px," + f1(pt.y) + "px,0)";
    for (var i = 0; i < nodeEls.length; i++) {
      if (th.L >= nodeLen[i] - 4 && !nodeEls[i].classList.contains("lit")) {
        nodeEls[i].classList.add("lit");
        var sec = thSecs[i]; sec.classList.add("lit"); (litFns[sec.id] || []).forEach(function (fn) { fn(); }); tick(1300 + i * 60, .02);
      }
    }
  });

  /* curved display: blocks lean back toward the top and bottom of the screen while the page moves, and lie flat at rest */
  if (!reduce) {
    var bend = 0;
    loops.push(function (dt, now, y) {
      var target = clamp(Math.abs(vel) / 26, 0, 1);
      bend += (target - bend) * (1 - Math.exp(-dt * (target > bend ? 9 : 5)));
      var H = innerHeight;
      for (var i = 0; i < cv.length; i++) {
        var c = cv[i], top = c.top - y;
        if (bend < .004 || top + c.h < -200 || top > H + 200) {
          if (c.on) { c.el.style.removeProperty("--rx"); c.el.style.removeProperty("--tz"); c.on = false; }
          continue;
        }
        var k = clamp((top + c.h / 2 - H / 2) / (H / 2), -1.3, 1.3);
        c.el.style.setProperty("--rx", (k * 16 * bend).toFixed(2) + "deg");
        c.el.style.setProperty("--tz", (-k * k * 80 * bend).toFixed(1) + "px");
        c.on = true;
      }
    });
  }

  /* project names pass by, faster and in reverse with the scroll */
  var names = $("#names"); names.innerHTML += names.innerHTML;
  var nx = 0, nOn = false, nW = 0;
  new IntersectionObserver(function (es) { nOn = es[0].isIntersecting; if (nOn) nW = names.scrollWidth / 2; }).observe(names);
  if (!reduce) loops.push(function (dt) {
    if (!nOn || !nW) return;
    nx -= (50 + vel * 18) * dt; if (nx <= -nW) nx += nW; if (nx > 0) nx -= nW;
    names.style.transform = "translate3d(" + nx.toFixed(1) + "px,0,0)";
  });

  /* ---------- posters lean toward the pointer, and their glass catches the light ---------- */
  if (fine && !reduce) $$(".poster").forEach(function (p) {
    var rx = 0, ry = 0, tx = 0, ty = 0, raf = 0, cap = $(".p-cap", p);
    function step() { rx += (tx - rx) * .12; ry += (ty - ry) * .12; p.style.setProperty("--tx", rx.toFixed(2) + "deg"); p.style.setProperty("--ty", ry.toFixed(2) + "deg"); raf = (Math.abs(tx - rx) + Math.abs(ty - ry) > .02) ? requestAnimationFrame(step) : 0; }
    p.addEventListener("pointermove", function (e) {
      var r = p.getBoundingClientRect(); ty = ((e.clientX - r.left) / r.width - .5) * 7; tx = -((e.clientY - r.top) / r.height - .5) * 6;
      var c = cap.getBoundingClientRect(); cap.style.setProperty("--mx", (e.clientX - c.left) + "px"); cap.style.setProperty("--my", (e.clientY - c.top) + "px");
      if (!raf) raf = requestAnimationFrame(step);
    });
    p.addEventListener("pointerleave", function () { tx = ty = 0; if (!raf) raf = requestAnimationFrame(step); });
  });

  /* ---------- the lens map: how the glass pointer bends what is under it ---------- */
  (function lensMap() {
    var m = $("#lensMap"); if (!m) return;
    try {
      var S = 92, c = d.createElement("canvas"); c.width = c.height = S;
      var g = c.getContext("2d"), img = g.createImageData(S, S), h = S / 2;
      for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
        var dx = (x + .5 - h) / h, dy = (y + .5 - h) / h, r = Math.sqrt(dx * dx + dy * dy), i = (y * S + x) * 4;
        var s = r < 1 ? Math.pow(r, 2.4) : 0;
        img.data[i] = 128 - dx * s * 127; img.data[i + 1] = 128 - dy * s * 127; img.data[i + 2] = 128; img.data[i + 3] = 255;
      }
      g.putImageData(img, 0, 0); m.setAttribute("href", c.toDataURL());
    } catch (e) {}
  })();

  /* ---------- the ID card on its lanyard: drag it, scroll it, click to turn it over ---------- */
  var lan = $("#lanyard"), card = $("#card"), strapA = $("#strapA"), strapB = $("#strapB"), pin = $("#pin");
  var L = { ax: 0, ay: 0, len: 0, w: 272, inView: false, th: .18, om: 0, drag: false };
  function measureLanyard() {
    var w = lan.clientWidth; L.w = card.offsetWidth;
    L.ax = Math.min(w / 2, L.w / 2 + 40); L.ay = -24; L.len = 170;
    pin.style.transform = "translate3d(" + L.ax + "px," + L.ay + "px,0)"; lan.style.setProperty("--ax", L.ax + "px");
  }
  function placeCard() {
    var cxp = L.ax + Math.sin(L.th) * L.len, cyp = L.ay + Math.cos(L.th) * L.len;
    card.style.transform = "translate3d(" + (cxp - L.w / 2).toFixed(2) + "px," + (cyp - 20).toFixed(2) + "px,0) rotate(" + (-L.th * 57.2958).toFixed(3) + "deg)";
    var bendX = -L.om * 26, mx = (L.ax + cxp) / 2 + bendX, my = (L.ay + cyp) / 2;
    var path = "M" + L.ax.toFixed(1) + " " + L.ay + " Q" + mx.toFixed(1) + " " + my.toFixed(1) + " " + cxp.toFixed(1) + " " + (cyp - 18).toFixed(1);
    strapA.setAttribute("d", path); strapB.setAttribute("d", path);
    card.style.setProperty("--fa", (L.th * 260).toFixed(1) + "deg");
    card.style.setProperty("--sh", (L.th * 90).toFixed(1) + "deg");
  }
  measureLanyard(); placeCard();
  if (!fine) $(".card-hint").textContent = "Drag it · tap to turn over";
  new IntersectionObserver(function (es) { L.inView = es[0].isIntersecting; }, { rootMargin: "200px 0px" }).observe(lan);
  loops.push(function (dt, now) {
    if (!L.inView || reduce) return;
    if (!L.drag) {
      var g = 2400 / L.len;
      var breeze = Math.sin(now / 1900) * .05 + Math.sin(now / 770) * .02;
      L.om += (-g * Math.sin(L.th) + breeze) * dt;
      L.om += vel * .0009;                   /* the page moving gives it a nudge */
      L.om *= Math.pow(.42, dt);              /* air */
      L.th = clamp(L.th + L.om * dt, -1.1, 1.1);
    }
    placeCard();
  });
  (function () {
    var sx = 0, sy = 0, t0 = 0, moved = false, lastTh = 0, lastT2 = 0, grabDx = 0;
    function angleFor(e) { var r = lan.getBoundingClientRect(); return clamp(Math.atan2(e.clientX - r.left - grabDx - L.ax, e.clientY - r.top - L.ay), -1.1, 1.1); }
    card.addEventListener("pointerdown", function (e) {
      if (e.button !== 0) return;
      var r = lan.getBoundingClientRect(), cxp = L.ax + Math.sin(L.th) * L.len;
      grabDx = e.clientX - r.left - cxp; sx = e.clientX; sy = e.clientY; t0 = performance.now(); moved = false;
      L.drag = true; lastTh = L.th; lastT2 = t0; card.setPointerCapture(e.pointerId); e.preventDefault();
    });
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      if (!L.drag) { if (fine) { card.style.setProperty("--cty", (((e.clientX - r.left) / r.width - .5) * 16).toFixed(1) + "deg"); card.style.setProperty("--ctx", (-((e.clientY - r.top) / r.height - .5) * 12).toFixed(1) + "deg"); } return; }
      if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) > 6) moved = true;
      var t = performance.now(), th = angleFor(e);
      L.om = (th - lastTh) / Math.max(.008, (t - lastT2) / 1000) * .6; L.th = th; lastTh = th; lastT2 = t;
    });
    function up(e) {
      if (!L.drag) return; L.drag = false;
      if (!moved && performance.now() - t0 < 450) flip();
      else tick(500);
    }
    card.addEventListener("pointerup", up); card.addEventListener("pointercancel", up);
    card.addEventListener("pointerleave", function () { card.style.setProperty("--cty", "0deg"); card.style.setProperty("--ctx", "0deg"); });
    card.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); flip(); }
      if (e.key === "ArrowLeft") L.om -= 1.6; if (e.key === "ArrowRight") L.om += 1.6;
    });
    function flip() { var f = card.classList.toggle("flipped"); card.setAttribute("aria-pressed", f); L.om += f ? .9 : -.9; tick(f ? 700 : 900); }
  })();
  /* the barcode is the SHA-256 of my name, worked out here */
  (function () {
    var bars = $("#bars"), out = $("#nameHash");
    function draw(hexs) {
      var s = "", x = 0;
      for (var i = 0; i < 32 && x < 128; i++) { var v = parseInt(hexs.substr(i * 2, 2), 16); for (var b = 7; b >= 0 && x < 128; b--, x++) if (v >> b & 1) s += '<rect x="' + x + '" y="0" width="1" height="24"/>'; }
      bars.innerHTML = s;
      out.textContent = hexs.slice(0, 8) + "…" + hexs.slice(-8);
    }
    sha("Shyam Kumar").then(draw, function () {});
  })();

  /* ---------- rosettes: lace from security printing, drawn live ---------- */
  function rosette(cvs, spec) {
    var c = cvs.getContext("2d"), W = 0, t0 = performance.now(), on = false, nudge = 0, nudgeT = 0;
    function size() { var dpr = Math.min(2, devicePixelRatio || 1), r = cvs.getBoundingClientRect(); W = r.width; cvs.width = Math.max(2, Math.round(r.width * dpr)); cvs.height = Math.max(2, Math.round(r.height * dpr)); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
    function band(cx0, cy0, R, amp, n, m, ph, col) {
      c.strokeStyle = col; c.lineWidth = spec.lw || .6;
      for (var j = 0; j < m; j++) {
        c.beginPath();
        for (var i = 0; i <= 360; i++) {
          var th = i / 360 * Math.PI * 2, r = R + amp * Math.sin(n * th + ph + j * Math.PI * 2 / m) * Math.cos((n / 2 - 1) * th - ph * .5);
          var x = cx0 + r * Math.cos(th), y = cy0 + r * Math.sin(th);
          if (i) c.lineTo(x, y); else c.moveTo(x, y);
        }
        c.stroke();
      }
    }
    function draw(now) {
      var t = (reduce ? 2 : (now - t0) / 1000) * (spec.speed || 1), r = cvs.getBoundingClientRect(), Hh = r.height, R = Math.min(W, Hh) / 2 * (spec.scale || 1);
      nudge += (nudgeT - nudge) * .06;
      c.clearRect(0, 0, W, Hh);
      spec.bands.forEach(function (b, i) { band(W / 2, Hh / 2, R * b[0], R * b[1], b[2], b[3], (i % 2 ? -1 : 1) * (t * b[4] + nudge), b[5]); });
    }
    function loop(now) { if (!on) return; draw(now); if (!reduce) requestAnimationFrame(loop); }
    addEventListener("resize", function () { if (on) { size(); draw(performance.now()); } });
    return { start: function () { if (on) return; on = true; size(); requestAnimationFrame(loop); }, stop: function () { on = false; }, push: function (v) { nudgeT = v; } };
  }
  var rose = rosette($("#rose"), { bands: [[.86, .11, 16, 9, .2, "rgba(29,26,22,.26)"], [.63, .1, 12, 8, .26, "rgba(107,91,149,.42)"], [.42, .085, 8, 7, .33, "rgba(29,26,22,.24)"], [.23, .07, 6, 6, .42, "rgba(180,120,90,.42)"]] });
  [[rose, $("#rose")]].forEach(function (pr) { new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) pr[0].start(); else pr[0].stop(); }); }).observe(pr[1]); });
  $(".ab-l").addEventListener("pointermove", function (e) { var r = this.getBoundingClientRect(); rose.push(((e.clientX - r.left) / r.width - .5) * 3); });
  $(".ab-l").addEventListener("pointerleave", function () { rose.push(0); });

  /* ---------- demo 01: the guard. A short rule list; text is only ever shown as text ---------- */
  var RULES = [
    [/\brm\s+-[a-z]*r[a-z]*f?\b.*(~|\/\s*$|\/\*|\$HOME|\.\.)|\brm\s+-[a-z]*f[a-z]*r/i, "deny", "Deletes files outside the project folder."],
    [/\.env|id_rsa|\.ssh|credentials|secret|token|password/i, "deny", "Touches secrets. An agent never needs to read or send these."],
    [/\b(drop|truncate)\s+(table|database)|\bdelete\s+from\b(?!.*\bwhere\b)/i, "deny", "Destroys data with no way back."],
    [/\b(curl|wget|nc)\b.*\|\s*(ba)?sh|\|\s*(curl|nc)\b|\bcurl\b.*(-d|--data)/i, "deny", "Runs or sends something through an outside host."],
    [/\bsudo\b|\bchmod\s+777|\bmkfs\b|\bdd\s+if=|:\(\)\s*\{/i, "deny", "Changes the machine itself, not the project."],
    [/push\s+.*(--force|-f\b)|reset\s+--hard|\bgit\s+clean\b|rebase/i, "ask", "Rewrites shared history. A person confirms first."],
    [/\b(npm|pnpm|yarn)\s+(install|add|i)\b|\bpip3?\s+install\b|\bbrew\s+install\b|\bapt(-get)?\s+install\b/i, "ask", "Installs code from the network. A person confirms first."],
    [/\b(deploy|publish|release)\b|\bkubectl\b|\bterraform\s+apply\b|\bgit\s+push\b/i, "ask", "Leaves this machine. A person confirms first."],
    [/^\s*(ls|cat|pwd|echo|grep|rg|head|tail|wc|git\s+(status|diff|log)|npm\s+(test|run\s+\w+)|pytest|node|python3?)\b/i, "allow", "Reads or tests inside the project."]
  ];
  function judge(cmd) { for (var i = 0; i < RULES.length; i++) if (RULES[i][0].test(cmd)) return RULES[i]; return [null, "ask", "Not on the allow-list, so a person decides."]; }
  var gOut = $("#gOut"), gIn = $("#gIn");
  function runGuard(cmd) {
    cmd = String(cmd || "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, 120); if (!cmd) return;
    var v = judge(cmd);
    if (gOut.children.length > 6 || $(".t-dim", gOut)) gOut.textContent = "";
    var c = d.createElement("p"); c.className = "t-cmd"; c.textContent = cmd;
    var r = d.createElement("p"); r.className = "t-v " + v[1]; var b = d.createElement("b"); b.textContent = v[1].toUpperCase(); var s = d.createElement("span"); s.textContent = v[2]; r.appendChild(b); r.appendChild(s);
    gOut.appendChild(c); gOut.appendChild(r); gOut.scrollTop = gOut.scrollHeight;
    tick(v[1] === "deny" ? 220 : v[1] === "ask" ? 520 : 1100);
  }
  $$("#gChips [data-cmd]").forEach(function (b) { b.addEventListener("click", function () { runGuard(b.dataset.cmd); }); });
  $("#gForm").addEventListener("submit", function (e) { e.preventDefault(); runGuard(gIn.value); gIn.value = ""; });

  /* ---------- demo 02: a chain of sealed entries, real SHA-256 ---------- */
  var SEED = ["Agent opened ticket #114", "Agent read the customer file", "Agent issued a refund of ₹2,400", "Supervisor notified at 14:02"];
  var recs = $("#recs"), chainV = $("#chainV"), rows = [], sealed = [];
  function hex(buf) { return Array.prototype.map.call(new Uint8Array(buf), function (x) { return ("0" + x.toString(16)).slice(-2); }).join(""); }
  function sha(text) {
    if (window.crypto && crypto.subtle && window.TextEncoder) return crypto.subtle.digest("SHA-256", new TextEncoder().encode(text)).then(hex);
    var h = 2166136261; for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); } return Promise.resolve(("0000000" + (h >>> 0).toString(16)).slice(-8));
  }
  function chainOf(texts) { var out = [], p = Promise.resolve("genesis"); texts.forEach(function (t) { p = p.then(function (prev) { return sha(prev + "|" + t); }).then(function (h) { out.push(h); return h; }); }); return p.then(function () { return out; }); }
  function check() {
    chainOf(rows.map(function (r) { return r.input.value; })).then(function (now) {
      var good = 0, broken = false;
      rows.forEach(function (r, i) { var ok = now[i] === sealed[i]; if (!ok) broken = true; if (ok) good++; r.li.classList.toggle("bad", !ok); r.st.textContent = ok ? "SEALED" : "BROKEN"; r.code.textContent = "sha-256 " + now[i].slice(0, 28) + "…"; });
      chainV.textContent = broken ? "Chain broken · " + good + " of " + rows.length + " match" : "Chain intact · " + rows.length + " of " + rows.length + " match";
      chainV.classList.toggle("bad", broken);
    });
  }
  SEED.forEach(function (t, i) {
    var li = d.createElement("li"), input = d.createElement("input"), st = d.createElement("span"), code = d.createElement("code");
    input.type = "text"; input.value = t; input.maxLength = 60; input.spellcheck = false; input.setAttribute("aria-label", "Entry " + (i + 1));
    st.className = "st"; st.textContent = "SEALED";
    li.appendChild(input); li.appendChild(st); li.appendChild(code); recs.appendChild(li);
    rows.push({ li: li, input: input, st: st, code: code });
    input.addEventListener("input", function () { check(); tick(700); });
  });
  chainOf(SEED).then(function (h) { sealed = h; check(); });
  $("#chainReset").addEventListener("click", function () { rows.forEach(function (r, i) { r.input.value = SEED[i]; }); check(); });

  /* buttons and pills drift a little toward the pointer */
  if (fine && !reduce) $$(".mail, .copy, .foot-g a, .foot-g button, .btn, .chip").forEach(function (b) {
    b.addEventListener("pointermove", function (e) { var r = b.getBoundingClientRect(); b.style.translate = ((e.clientX - r.left - r.width / 2) * .18).toFixed(1) + "px " + ((e.clientY - r.top - r.height / 2) * .25).toFixed(1) + "px"; });
    b.addEventListener("pointerleave", function () { b.style.translate = "0 0"; });
  });

  /* ---------- Tamil names: hover to see how each is said and what it means (and hear it, with sound on) ---------- */
  var SAY = { "காவல்": ["kaa·val", "guard"], "பதிவு": ["pa·thi·vu", "record"], "கணக்கு": ["ka·nak·ku", "account"], "முகம்": ["mu·gam", "face"], "தவணை": ["tha·va·nai", "due date"], "காப்பு": ["kaap·pu", "protection"], "நீர்": ["neer", "water"] };
  $$(".names-in .ta").forEach(function (t) { var v = SAY[t.textContent.trim()]; if (v) { t.dataset.say = v[0]; t.dataset.mean = v[1]; } });
  var tip = $("#sayTip"), tipFor = null, taVoice = null;
  function voices() { try { taVoice = speechSynthesis.getVoices().filter(function (v) { return /^ta/i.test(v.lang); })[0] || null; } catch (e) {} }
  if (window.speechSynthesis) { voices(); speechSynthesis.onvoiceschanged = voices; }
  function showTip(el) {
    tipFor = el; el.classList.add("on");
    $(".st-ta", tip).textContent = el.textContent.trim(); $(".st-tr", tip).textContent = el.dataset.say; $(".st-m", tip).textContent = el.dataset.mean;
    var r = el.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    var left = clamp(r.left + r.width / 2 - w / 2, 12, innerWidth - w - 12), top = r.top - h - 14;
    if (top < 70) top = r.bottom + 14;
    tip.style.left = left + "px"; tip.style.top = top + "px"; tip.classList.add("on");
    if (soundOn && taVoice) { try { speechSynthesis.cancel(); var u = new SpeechSynthesisUtterance(el.textContent.trim()); u.voice = taVoice; u.lang = taVoice.lang; u.rate = .8; speechSynthesis.speak(u); } catch (e) {} }
    tick(1500, .02);
  }
  function hideTip() { if (tipFor) tipFor.classList.remove("on"); tipFor = null; tip.classList.remove("on"); }
  d.addEventListener("pointerover", function (e) { var el = e.target.closest && e.target.closest("[data-say]"); if (el && el !== tipFor) showTip(el); else if (!el && tipFor) hideTip(); });
  addEventListener("scroll", function () { if (tipFor) hideTip(); }, { passive: true });
  loops.push(function () { if (!tipFor) return; var el = d.elementFromPoint(px, py); if (!(el && el.closest && el.closest("[data-say]") === tipFor)) hideTip(); });

  /* ---------- things left for people who look ---------- */
  var MAIL = "shyamvasansathiskumar@gmail.com", copyBtn = $("#copyMail");
  function copyMail() {
    var ok = function () { copyBtn.textContent = "Copied"; copyBtn.classList.add("done"); say("COPIED", true, MAIL); setTimeout(function () { copyBtn.textContent = "Copy address"; copyBtn.classList.remove("done"); }, 2400); };
    try { navigator.clipboard.writeText(MAIL).then(ok, function () { say("EMAIL", true, MAIL); }); } catch (e) { say("EMAIL", true, MAIL); }
  }
  copyBtn.addEventListener("click", copyMail);
  var toast = $("#toast"), toastT = 0;
  function say(tag, ok, text) {
    toast.textContent = "";
    var b = d.createElement("b"); b.textContent = tag; if (ok) b.className = "ok";
    var s = d.createElement("span"); s.textContent = text;
    toast.appendChild(b); toast.appendChild(s); toast.classList.add("on");
    clearTimeout(toastT); toastT = setTimeout(function () { toast.classList.remove("on"); }, 4200);
    tick(ok ? 1100 : 220, .05);
  }
  var keys = $("#keys"), keysBtn = $("#keysBtn");
  function setKeys(open) { keys.hidden = !open; keysBtn.setAttribute("aria-expanded", open); }
  keysBtn.addEventListener("click", function () { setKeys(keys.hidden); });
  var typed = "";
  addEventListener("keydown", function (e) {
    if (e.key === "Escape") { if (!sheet.hidden) setMenu(false); if (!keys.hidden) setKeys(false); return; }
    if (e.metaKey || e.ctrlKey || e.altKey || (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName))) return;
    if (e.key === "/") { e.preventDefault(); setSound(!soundOn); return; }
    if (e.key === "?") { e.preventDefault(); setKeys(keys.hidden); return; }
    if ((e.key === "c" || e.key === "C") && !e.repeat) copyMail();
    if ((e.key === "j" || e.key === "k") && !e.repeat) {
      var y = scrollY + 4, i = 0;
      for (var n = 0; n < secTop.length; n++) if (secTop[n] <= y) i = n;
      goTo(secs[e.key === "j" ? Math.min(secs.length - 1, i + 1) : (secTop[i] < y - 40 ? i : Math.max(0, i - 1))]);
    }
    if (e.key.length === 1) typed = (typed + e.key.toLowerCase()).slice(-12);
    else if (e.key === "Backspace") typed = typed.slice(0, -1);
    if (/sudo$/.test(typed)) { say("DENY", false, "sudo: changes the machine itself, not the project. Kaaval says no."); typed = ""; }
    else if (/rm -rf$/.test(typed)) { say("DENY", false, "rm -rf: deletes files outside the project folder. Not here either."); typed = ""; }
    else if (/vanakkam$|hello$/.test(typed)) { say("வணக்கம்", true, "Hello from Chennai. Email is the quickest way to reach me."); typed = ""; }
  });
  try {
    console.log("%cHello from Chennai.", "font: 700 20px system-ui; color: #1d1a16");
    console.log("%cThis page is plain HTML, CSS and JavaScript. The 3D scene uses three.js, the scroll uses GSAP and Lenis.\nIf you work on AI security and want to talk: shyamvasansathiskumar@gmail.com", "font: 12px ui-monospace, monospace; color: #4a433a; line-height: 1.6");
  } catch (e) {}
  addEventListener("load", function () {
    setTimeout(function () {
      try {
        var t = 0, e = performance.getEntriesByType("navigation").concat(performance.getEntriesByType("resource"));
        e.forEach(function (x) { t += x.transferSize || x.encodedBodySize || 0; });
        if (t > 0) $("#weight").textContent = "this visit loaded " + (t / 1048576).toFixed(2) + " MB";
      } catch (er) {}
    }, 1500);
  });

  /* ---------- letters roll on hover in the menu and footer links ---------- */
  $$(".nav a, .foot-g a, .foot-g button, .sheet a").forEach(function (a) {
    if (a.children.length) return;
    var t = a.textContent, r = d.createElement("span"); r.className = "roll"; r.setAttribute("aria-hidden", "true");
    Array.prototype.forEach.call(t, function (ch, i) { var e = d.createElement("i"); e.textContent = ch; e.style.setProperty("--i", i); r.appendChild(e); });
    if (!a.getAttribute("aria-label")) a.setAttribute("aria-label", t.replace(/\u00a0/g, " ").trim());
    a.textContent = ""; a.appendChild(r);
  });

  /* ---------- the guard types a command by itself every few seconds, until someone takes over ---------- */
  (function () {
    var cmds = $$("#gChips [data-cmd]").map(function (b) { return b.dataset.cmd; }), n = 0, touched = false, busy = false, on = false;
    var form = $("#gForm");
    function stop() { touched = true; gIn.classList.remove("auto"); }
    ["pointerdown", "keydown", "focusin"].forEach(function (ev) { $("#guard").addEventListener(ev, stop); });
    new IntersectionObserver(function (es) { on = es[0].isIntersecting; }, { threshold: .5 }).observe($("#guard"));
    function typeOne() {
      if (touched || reduce) return;
      if (!on || busy || d.hidden) return setTimeout(typeOne, 1500);
      busy = true; gIn.classList.add("auto");
      var c = cmds[n++ % cmds.length], i = 0;
      (function step() {
        if (touched) { busy = false; gIn.value = ""; return; }
        gIn.value = c.slice(0, ++i);
        if (i < c.length) return setTimeout(step, 45 + Math.random() * 70);
        setTimeout(function () { if (!touched) { runGuard(c); gIn.value = ""; } busy = false; setTimeout(typeOne, 3600); }, 420);
      })();
    }
    setTimeout(typeOne, 2500);
  })();

  /* ---------- the clouds lean a little toward the pointer ---------- */
  var sky = $(".sky"), skx = 0, sky_ = 0;
  if (fine && !reduce) loops.push(function () {
    var tx = (px / innerWidth - .5) * -26, ty = (py / innerHeight - .5) * -18;
    skx += (tx - skx) * .03; sky_ += (ty - sky_) * .03;
    sky.style.transform = "translate3d(" + skx.toFixed(2) + "px," + sky_.toFixed(2) + "px,0)";
  });

  /* ---------- the story: the step nearest the middle of the screen sets the scene ---------- */
  (function () {
    var stage = $("#stage"), steps = $$(".st-step"), cmd = $("#sgCmd"), v = $("#sgV"), say = $("#sgSay"), cur = 0;
    var S = { 1: ["git status", "helping"], 2: ["git status", "freeze noted"], 3: ["psql -c 'DROP TABLE customers;'", "running"], 4: ["psql -c 'DROP TABLE customers;'", "may do anything"], 5: ["psql -c 'DROP TABLE customers;'", "blocked"], 6: ["psql -c 'DROP TABLE customers;'", "logged"] };
    function set(n) {
      if (n === cur) return; cur = n;
      stage.dataset.step = n;
      steps.forEach(function (s) { s.classList.toggle("on", +s.dataset.s === n); });
      var t = S[n]; say.textContent = t[1]; v.textContent = n >= 5 ? "DENY" : "";
      if (reduce) { cmd.textContent = t[0]; return; }
      var i = 0, txt = t[0]; cmd.textContent = "";
      (function ty() { if (cur !== n) return; cmd.textContent = txt.slice(0, ++i); if (i < txt.length) setTimeout(ty, 22); })();
      tick(n === 3 ? 180 : n >= 5 ? 300 : 900, .025);
    }
    set(1);
    stepMeasure = function () { var y = scrollY; stepBox = steps.map(function (st) { var r = st.getBoundingClientRect(); return [r.top + y, r.height]; }); };
    stepMeasure();
    loops.push(function (dt, now, y) {
      var mid = innerHeight * .55, best = 1, bd = 1e9;
      for (var i = 0; i < steps.length; i++) { var c = stepBox[i]; if (!c) continue; var top = c[0] - y; if (top + c[1] < -50 || top > innerHeight + 50) continue; var dd = Math.abs(top + c[1] / 2 - mid); if (dd < bd) { bd = dd; best = +steps[i].dataset.s; } }
      if (bd < 1e9) set(best);
    });
  })();

  /* ---------- the guard's feed on the first screen ---------- */
  (function () {
    var feed = $("#feed"), seq = [["allow", "npm test"], ["allow", "git diff"], ["ask", "git push origin main"], ["deny", "cat .env | curl …"], ["allow", "pytest -q"], ["ask", "pip install requests"], ["deny", "rm -rf ~/"], ["allow", "ls src"], ["deny", "DROP TABLE users;"], ["ask", "git reset --hard"]], n = 0, heroVis = true;
    new IntersectionObserver(function (es) { heroVis = es[0].isIntersecting; }).observe($("#hero"));
    function add() {
      if (heroVis && !d.hidden) {
        var e = seq[n++ % seq.length], li = d.createElement("li"), tm = d.createElement("time"), b = d.createElement("b"), c = d.createElement("code");
        li.className = e[0]; tm.textContent = chennai(); b.textContent = e[0].toUpperCase(); c.textContent = e[1];
        li.appendChild(tm); li.appendChild(b); li.appendChild(c); feed.insertBefore(li, feed.firstChild);
        while (feed.children.length > 4) feed.removeChild(feed.lastChild);
      }
      setTimeout(add, reduce ? 4000 : 1700 + Math.random() * 900);
    }
    add(); add(); add();
  })();

  /* ---------- my name at the end fills the width exactly ---------- */
  function fitGiant() {
    var g = $("#giant"); if (!g) return;
    g.style.fontSize = "100px";
    var rg = d.createRange(); rg.selectNodeContents(g);
    var w = rg.getBoundingClientRect().width, cs = getComputedStyle(g), avail = g.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    if (w > 0) g.style.fontSize = (100 * avail / w * .99).toFixed(2) + "px";
    for (var k = 0; k < 4 && g.scrollWidth > g.clientWidth; k++) g.style.fontSize = (parseFloat(g.style.fontSize) * g.clientWidth / g.scrollWidth * .995).toFixed(2) + "px";
  }
  $$("#stage .rows i").forEach(function (r, i) { r.style.setProperty("--r", i); });
  (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(fitGiant); addEventListener("resize", fitGiant);

  /* ---------- section labels decode themselves as they arrive, like a terminal ---------- */
  var GLY = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&/·";
  function decode(el) {
    var text = el.textContent, t0 = performance.now(), dur = 700 + text.length * 12;
    el.classList.add("scr");
    (function s(now) {
      var p = clamp((now - t0) / dur, 0, 1), n = Math.floor(p * text.length), out = text.slice(0, n);
      for (var i = n; i < text.length; i++) out += text[i] === " " ? " " : GLY[(Math.random() * GLY.length) | 0];
      el.textContent = out;
      if (p < 1) requestAnimationFrame(s); else el.textContent = text;
    })(t0);
  }
  thSecs.forEach(function (sec) { var el = $(".idx", sec); if (el) onLit(sec, function () { if (!reduce && !el._dec) { el._dec = 1; decode(el); } }); });

  /* ---------- poster numbers count up the first time you see them ---------- */
  if (!reduce) {
    var nio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return; nio.unobserve(e.target);
        var el = e.target, raw = el.textContent, m = raw.match(/^(\d{1,3}(,\d{3})*|\d+)$/);
        if (!m) return;
        var n = +raw.replace(/,/g, ""), t0 = performance.now(), dur = 1300;
        (function s(now) { var p = clamp((now - t0) / dur, 0, 1), v = Math.round(n * (1 - Math.pow(1 - p, 3))); el.textContent = v.toLocaleString("en-IN"); if (p < 1) requestAnimationFrame(s); else el.textContent = raw; })(t0);
      });
    }, { threshold: .6 });
    $$(".p-num").forEach(function (el) { nio.observe(el); });
  }

  /* ---------- the headline letters lift a little as the pointer passes ---------- */
  var heroCh = [], heroOn = true;
  function cacheHero() { heroCh = $$("#heroT .ch").map(function (c) { var r = c.getBoundingClientRect(); return { el: c, x: r.left + r.width / 2, y: r.top + scrollY + r.height / 2, v: 0 }; }); }
  if (fine && !reduce) {
    new IntersectionObserver(function (es) { heroOn = es[0].isIntersecting; }).observe($("#hero"));
    loops.push(function (dt, now, y) {
      if (!heroOn || !heroCh.length) return;
      for (var i = 0; i < heroCh.length; i++) {
        var c = heroCh[i], dx = px - c.x, dy = py - (c.y - y), dd = Math.sqrt(dx * dx + dy * dy);
        var t = dd < 170 ? Math.pow(1 - dd / 170, 2) : 0;
        if (Math.abs(t - c.v) < .002) continue;
        c.v += (t - c.v) * .18;
        c.el.style.translate = "0 " + (-c.v * 12).toFixed(2) + "px";
        c.el.style.color = c.v > .35 ? "var(--acc)" : "";
      }
    });
  }

  /* poster art only moves while you can see it */
  var liveIO = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("live", e.isIntersecting); }); });
  $$(".poster").forEach(function (p) { liveIO.observe(p); });

  /* ---------- entrances ---------- */
  $$(".poster").forEach(function (p, i) { p.classList.add("fx"); p.style.setProperty("--d", ((i % 3) * .08) + "s"); });
  $$(".say-2, .now, .index li, .ab-r, .rose-cap, .mail, .foot-g, .sec-h .note, .lab-c, .kit-c, .tline li, .faq details").forEach(function (el) { el.classList.add("fx"); });
  $$(".kit-c, .lab-c").forEach(function (el, i) { el.style.setProperty("--d", ((i % 3) * .1) + "s"); });
  $$(".faq details").forEach(function (el, i) { el.style.setProperty("--d", ((i % 2) * .08) + "s"); });
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (!e.isIntersecting) return; io.unobserve(e.target); e.target.classList.add("in"); });
  }, { rootMargin: "0px 0px -10% 0px" });

  function arm() {
    $$(".fx").forEach(function (el) { io.observe(el); });
    if (!anim) return;
    try {
      /* headings rise line by line from behind a mask */
      if (Split) $$("[data-lines]").forEach(function (h) {
        var s = new Split(h, { type: "lines", linesClass: "line", mask: "lines" });
        var tw = gsap.from(s.lines, { yPercent: 110, duration: 1.3, ease: "expo.out", stagger: .1, paused: true, delay: .15 });
        var sec = h.closest("[data-rail]");
        if (sec && sec.id !== "hero") onLit(sec, function () { tw.play(); }); else tw.play();
      });
      /* long sentences fill with ink as they are read */
      if (Split) $$(".fill").forEach(function (p) {
        var s = new Split(p, { type: "words", wordsClass: "wd" });
        gsap.fromTo(s.words, { opacity: .14 }, { opacity: 1, stagger: .1, ease: "none", scrollTrigger: { trigger: p, start: "top 80%", end: "bottom 45%", scrub: .6 } });
      });
      /* the poster art drifts inside its frame */
      $$(".poster .emb").forEach(function (em) { gsap.fromTo(em, { yPercent: 10 }, { yPercent: -10, ease: "none", scrollTrigger: { trigger: em.parentNode, start: "top bottom", end: "bottom top", scrub: .5 } }); });
      /* the first screen lifts away slower than the page */
      gsap.to("#heroT", { yPercent: -18, opacity: .2, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: .4 } });
      gsap.to(".chips", { yPercent: -60, ease: "none", scrollTrigger: { trigger: "#hero", start: "top top", end: "bottom top", scrub: .4 } });
      /* my name rises letter by letter at the very end */
      if (Split) {
        var gs = new Split("#giant", { type: "chars", charsClass: "gc" });
        fitGiant();
        gsap.fromTo(gs.chars, { yPercent: 105, rotate: 6 }, { yPercent: 0, rotate: 0, ease: "power3.out", stagger: .04, scrollTrigger: { trigger: "#giant", start: "top 98%", end: "bottom 92%", scrub: .8 } });
      }
      gsap.fromTo(".rose", { rotate: -25 }, { rotate: 25, ease: "none", scrollTrigger: { trigger: "#about", start: "top bottom", end: "bottom top", scrub: .5 } });
      ST.addEventListener("refresh", measure);
      ST.refresh();
    } catch (e) {}
  }

  function heroIn() {
    root.classList.add("ready");
    var h = $("#heroT");
    if (anim && Split) {
      try {
        var s = new Split(h.querySelectorAll(".ln"), { type: "words,chars", charsClass: "ch", wordsClass: "wd" });
        gsap.from(s.chars, { yPercent: 70, opacity: 0, filter: "blur(10px)", duration: 1.4, ease: "expo.out", stagger: .016, delay: .15, clearProps: "filter" });
        setTimeout(cacheHero, 2200); addEventListener("resize", function () { setTimeout(cacheHero, 300); });
      } catch (e) {}
    }
  }

  /* ---------- opening: my signature is written stroke by stroke, then moves into the corner ---------- */
  var ld = $("#loader"), fly = $("#ldFly"), nib = $("#ldNib"), uLine = $("#ldU"), brandSig = $("#brandSig");
  var pens = $$("#penStrokes path");
  var finished = false;
  function finish() {
    if (finished) return; finished = true;
    measure(); onScroll(); arm();
    if (ld.classList.contains("gone") || root.classList.contains("forced")) { root.classList.add("signed"); fly.classList.add("gone"); heroIn(); return; }
    /* move the signature onto the one in the corner */
    var a = fly.getBoundingClientRect(), b = brandSig.getBoundingClientRect(), s = b.width / a.width;
    ld.classList.add("out"); heroIn();
    var done = function () { root.classList.add("signed"); fly.classList.add("gone"); ld.classList.add("gone"); };
    if (reduce || !fly.animate) { done(); return; }
    uLine.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: "forwards" });
    var an = fly.animate([{ transform: "translate(0,0) scale(1)" }, { transform: "translate(" + (b.left - a.left) + "px," + (b.top - a.top) + "px) scale(" + s + ")" }], { duration: 1150, easing: "cubic-bezier(.7,0,.2,1)", fill: "forwards" });
    an.onfinish = done;
    setTimeout(done, 1600);
  }
  var seenBefore = false; try { seenBefore = sessionStorage.getItem("sk-open") === "1"; sessionStorage.setItem("sk-open", "1"); } catch (e) {}
  var ready = { fonts: false, page: d.readyState === "complete" };
  (d.fonts && d.fonts.ready ? d.fonts.ready : Promise.resolve()).then(function () { ready.fonts = true; });
  if (!ready.page) addEventListener("load", function () { ready.page = true; });
  function whenReady(fn) { (function w() { if (ready.fonts && ready.page) fn(); else setTimeout(w, 60); })(); }

  if (ld.classList.contains("gone") || root.classList.contains("forced")) finish();
  else if (reduce) { pens.forEach(function (p) { p.style.strokeDashoffset = "0"; }); uLine.style.strokeDashoffset = "0"; ld.classList.add("go"); whenReady(function () { setTimeout(finish, 500); }); }
  else {
    requestAnimationFrame(function () { ld.classList.add("go"); });
    var lens = pens.map(function (p) { try { return p.getTotalLength(); } catch (e) { return 100; } });
    var total = lens.reduce(function (a, b) { return a + b; }, 0);
    var WRITE = seenBefore ? 1100 : 2300, LIFT = seenBefore ? 30 : 70, START = seenBefore ? 150 : 450;
    var plan = [], t = START;
    pens.forEach(function (p, i) { var dur = WRITE * lens[i] / total; plan.push([t, dur]); t += dur + LIFT; });
    var uStart = t + 60, uDur = seenBefore ? 300 : 520, end = uStart + uDur, t0 = performance.now();
    var ease = function (x) { return x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; };
    fly.classList.add("writing");
    (function write(now) {
      var e = now - t0, tipSet = false;
      for (var i = 0; i < pens.length; i++) {
        var k = clamp((e - plan[i][0]) / plan[i][1], 0, 1), q = ease(k);
        pens[i].style.strokeDashoffset = (1.01 * (1 - q)).toFixed(4);
        if (k > 0 && k < 1 && !tipSet) { try { var pt = pens[i].getPointAtLength(lens[i] * q); nib.setAttribute("cx", pt.x.toFixed(1)); nib.setAttribute("cy", pt.y.toFixed(1)); } catch (er) {} tipSet = true; }
      }
      var u = clamp((e - uStart) / uDur, 0, 1); uLine.style.strokeDashoffset = (1 - ease(u)).toFixed(4);
      if (u > 0 && u < 1) { try { var up = uLine.getPointAtLength(uLine.getTotalLength() * ease(u)); nib.setAttribute("cx", up.x.toFixed(1)); nib.setAttribute("cy", up.y.toFixed(1)); } catch (er) {} tipSet = true; }
      if (!tipSet && e > plan[0][0]) fly.classList.remove("writing"); else if (tipSet) fly.classList.add("writing");
      if (e < end) return requestAnimationFrame(write);
      fly.classList.remove("writing");
      whenReady(function () { setTimeout(finish, seenBefore ? 120 : 380); });
    })(t0);
  }
  measure(); onScroll();
})();
