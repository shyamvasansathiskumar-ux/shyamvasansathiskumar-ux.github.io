/* The pointer: a small drop of glass that follows a fine ink dot. It stretches when it moves fast,
   grows and names things you can use, and over a poster it becomes a lens that bends the poster under it.
   Touch screens keep their own behaviour. */
(function () {
  "use strict";
  if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
  var reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var wrap = document.createElement("div"); wrap.className = "gc is-hidden"; wrap.setAttribute("aria-hidden", "true");
  var orb = document.createElement("div"); orb.className = "gc-orb";
  var dot = document.createElement("div"); dot.className = "gc-dot";
  var label = document.createElement("span"); label.className = "gc-label";
  wrap.appendChild(orb); wrap.appendChild(label); wrap.appendChild(dot);
  document.body.appendChild(wrap);
  root.classList.add("has-cur");

  var HOT = "a[href], button, label, summary, [role='button']";
  var TEXT = "input, textarea, select, [contenteditable='true']";
  var x = innerWidth / 2, y = innerHeight / 2, seen = false, down = false;
  var ox = x, oy = y, vx = 0, vy = 0, s = .3, sT = .3, lastX = x, lastY = y, last = performance.now();
  var mode = "";

  function sense(node) {
    var el = node && node.closest ? node : null, name = "", m = "rest";
    if (!el) { mode = m; return apply("", m); }
    if (el.closest(TEXT)) m = "text";
    else if (el.closest("[data-say]")) m = "inline";
    else if (el.closest(".poster")) { m = "lens"; name = "Open ↗"; }
    else if (el.closest("#card")) { m = "hot"; name = el.closest("#card").classList.contains("flipped") ? "Turn" : "Drag"; }
    else {
      var hot = el.closest(HOT);
      if (hot && hot.classList.contains("lk")) m = "inline";
      else if (hot) { m = "hot"; name = hot.dataset.cursor || (hot.closest(".index") ? "Read" : ""); }
      else if (el.closest("#hero") && root.classList.contains("has-world")) { m = "hot"; name = "Hold"; }
    }
    apply(name, m);
  }
  function apply(name, m) {
    if (label.textContent !== name) label.textContent = name;
    wrap.classList.toggle("has-label", !!name);
    if (m !== mode) { wrap.classList.remove("m-" + mode); wrap.classList.add("m-" + m); mode = m; }
    sT = m === "lens" ? 1 : m === "hot" ? (name ? .66 : .5) : m === "inline" ? .2 : m === "text" ? 0 : .3;
  }
  addEventListener("pointermove", function (e) {
    x = e.clientX; y = e.clientY;
    if (!seen) { seen = true; ox = x; oy = y; wrap.classList.remove("is-hidden"); }
    sense(e.target);
  }, { passive: true });
  var pending = false;
  addEventListener("scroll", function () { if (!seen || pending) return; pending = true; requestAnimationFrame(function () { pending = false; sense(document.elementFromPoint(x, y)); }); }, { passive: true });
  addEventListener("pointerdown", function () { down = true; wrap.classList.add("is-down"); }, { passive: true });
  addEventListener("pointerup", function () { down = false; wrap.classList.remove("is-down"); }, { passive: true });
  document.addEventListener("pointerleave", function () { wrap.classList.add("is-hidden"); });
  document.addEventListener("pointerenter", function () { if (seen) wrap.classList.remove("is-hidden"); });
  addEventListener("click", function () { setTimeout(function () { sense(document.elementFromPoint(x, y)); }, 30); });

  function frame(now) {
    var dt = Math.min(.05, Math.max(.001, (now - last) / 1000)); last = now;
    /* a spring, so the glass trails the dot a little and settles without wobble */
    var k = reduce ? 1 : 1 - Math.exp(-dt * (mode === "lens" ? 16 : 20));
    ox += (x - ox) * k; oy += (y - oy) * k;
    vx += ((x - lastX) / dt - vx) * .25; vy += ((y - lastY) / dt - vy) * .25; lastX = x; lastY = y;
    s += ((down ? sT * .82 : sT) - s) * (1 - Math.exp(-dt * 14));
    var sp = Math.sqrt(vx * vx + vy * vy), st = reduce ? 0 : Math.min(.34, sp / 2600), a = Math.atan2(vy, vx) * 57.2958;
    orb.style.transform = "translate3d(" + (ox - 46).toFixed(1) + "px," + (oy - 46).toFixed(1) + "px,0) rotate(" + a.toFixed(1) + "deg) scale(" + (s * (1 + st)).toFixed(3) + "," + (s * (1 - st * .55)).toFixed(3) + ")";
    label.style.transform = "translate3d(" + ox.toFixed(1) + "px," + oy.toFixed(1) + "px,0) translate(-50%,-50%)";
    dot.style.transform = "translate3d(" + x + "px," + y + "px,0)";
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
