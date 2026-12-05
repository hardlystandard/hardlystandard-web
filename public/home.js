/* Home page: the "We build [X] for [Y]" sentence, the physics pile, and the scroll story. */
(function () {
  "use strict";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Sentence picker ---------- */
  /* Replaces a native <select> with a button and a listbox, so the menu uses a
     normal text size instead of inheriting the headline size. */
  var pickId = 0;
  // Long picks ("contractors and trades") can outgrow the line at headline size.
  // Shrink the whole sentence just enough that the widest pick fits.
  function fitSentence() {
    var sent = document.querySelector(".hero-v3 .sentence");
    if (!sent) return;
    sent.style.fontSize = "";
    var wrap = sent.parentNode, cs = getComputedStyle(wrap);
    var avail = wrap.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    var left = sent.getBoundingClientRect().left, widest = 0;
    sent.querySelectorAll(".pick-btn").forEach(function (b) { widest = Math.max(widest, b.getBoundingClientRect().right - left); });
    if (widest > avail) sent.style.fontSize = (parseFloat(getComputedStyle(sent).fontSize) * avail / widest * 0.97) + "px";
  }
  window.addEventListener("resize", function () { fitSentence(); });

  function picker(select) {
    var id = "pick-" + (++pickId);
    var wrap = select.parentNode;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pick-btn";
    btn.setAttribute("aria-haspopup", "listbox");
    btn.setAttribute("aria-expanded", "false");
    var label = select.getAttribute("aria-label");
    var list = document.createElement("ul");
    list.className = "pick-menu";
    list.id = id + "-list";
    list.setAttribute("role", "listbox");
    list.setAttribute("aria-label", select.getAttribute("aria-label"));
    list.tabIndex = -1;
    list.hidden = true;
    btn.setAttribute("aria-controls", list.id);
    var opts = Array.prototype.map.call(select.options, function (o, i) {
      var li = document.createElement("li");
      li.setAttribute("role", "option");
      li.id = id + "-" + i;
      li.dataset.value = o.value;
      li.textContent = o.text;
      list.appendChild(li);
      return li;
    });
    select.hidden = true;
    select.tabIndex = -1;
    wrap.appendChild(btn);
    wrap.appendChild(list);
    var listeners = [], active = 0;

    function render() {
      btn.textContent = select.options[select.selectedIndex].text;
      btn.setAttribute("aria-label", btn.textContent + " (" + label + ")");
      opts.forEach(function (li, i) { li.setAttribute("aria-selected", String(i === select.selectedIndex)); });
      fitSentence();
    }
    function highlight(i) {
      active = (i + opts.length) % opts.length;
      opts.forEach(function (li, n) { li.classList.toggle("is-active", n === active); });
      list.setAttribute("aria-activedescendant", opts[active].id);
      opts[active].scrollIntoView({ block: "nearest" });
    }
    function open() {
      list.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      highlight(select.selectedIndex);
      list.focus();
    }
    function close(refocus) {
      list.hidden = true;
      btn.setAttribute("aria-expanded", "false");
      if (refocus) btn.focus();
    }
    function choose(i) {
      var changed = i !== select.selectedIndex;
      select.selectedIndex = i;
      render();
      close(true);
      if (changed) listeners.forEach(function (fn) { fn(select.value); });
    }
    btn.addEventListener("click", function () { list.hidden ? open() : close(true); });
    btn.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); open(); }
    });
    list.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); highlight(active + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); highlight(active - 1); }
      else if (e.key === "Home") { e.preventDefault(); highlight(0); }
      else if (e.key === "End") { e.preventDefault(); highlight(opts.length - 1); }
      else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); choose(active); }
      else if (e.key === "Escape") { e.preventDefault(); close(true); }
      else if (e.key === "Tab") { close(false); }
    });
    list.addEventListener("click", function (e) {
      var li = e.target.closest("li");
      if (li) choose(opts.indexOf(li));
    });
    list.addEventListener("mousemove", function (e) {
      var li = e.target.closest("li");
      if (li) highlight(opts.indexOf(li));
    });
    document.addEventListener("pointerdown", function (e) {
      if (!list.hidden && !wrap.contains(e.target)) close(false);
    });
    render();
    return {
      get value() { return select.value; },
      set: function (v) { select.value = v; render(); },
      onChange: function (fn) { listeners.push(fn); },
      options: Array.prototype.map.call(select.options, function (o) { return o.value; })
    };
  }

  function sentence() {
    var whatSel = document.getElementById("pick-what"), whoSel = document.getElementById("pick-who");
    if (!whatSel || !whoSel) return;
    var stage = document.querySelector("[data-stage]"), cap = document.querySelector("[data-stage-caption]");
    var whoLine = document.querySelector("[data-who-line]");
    var data = JSON.parse(document.getElementById("stage-data").textContent);
    var what = picker(whatSel), who = picker(whoSel);
    // The demos have different heights; hold the tallest so phones don't jump when the reel changes.
    if ("ResizeObserver" in window) {
      var stageMax = 0, stageW = stage.clientWidth;
      new ResizeObserver(function () {
        if (Math.abs(stage.clientWidth - stageW) > 2) { stageW = stage.clientWidth; stageMax = 0; stage.style.minHeight = ""; }
        if (stage.offsetHeight > stageMax) { stageMax = stage.offsetHeight; stage.style.minHeight = stageMax + "px"; }
      }).observe(stage);
    }

    function showWhat(animate) {
      var d = data.what[what.value];
      cap.innerHTML = "<h2>" + d.title + "</h2><p>" + d.short + '</p><a class="stage-link" href="' + d.href + '">' + d.link + "</a>";
      var box = document.createElement("div");
      box.className = "viz";
      box.setAttribute("role", "img");
      box.setAttribute("aria-label", "Animated example: " + d.title.toLowerCase());
      stage.innerHTML = "";
      stage.appendChild(box);
      if (animate) { stage.classList.remove("swap"); void stage.offsetWidth; stage.classList.add("swap"); }
      window.HSFX.viz[d.viz](box);
    }
    function showWho() { whoLine.textContent = data.who[who.value]; }

    var touched = false;
    what.onChange(function () { touched = true; showWhat(true); });
    who.onChange(function () { touched = true; showWho(); });
    stage.addEventListener("pointerdown", function () { touched = true; });
    document.querySelectorAll(".pick-btn").forEach(function (b) { b.addEventListener("click", function () { touched = true; }); });

    // Until someone touches it, the sentence cycles through what we build, like a reel.
    if (reduce) return;
    var hero = document.querySelector(".hero"), visible = true;
    new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }, { threshold: 0.3 }).observe(hero);
    function schedule() {
      var d = data.what[what.value];
      setTimeout(function () {
        if (touched) return;
        if (visible && !document.hidden) {
          var order = what.options;
          what.set(order[(order.indexOf(what.value) + 1) % order.length]);
          who.set(data.what[what.value].who);
          showWhat(true); showWho();
        }
        schedule();
      }, d.ms || 11000);
    }
    schedule();
  }

  /* ---------- Physics pile ---------- */
  function pile() {
    var box = document.querySelector("[data-pile]");
    if (!box || reduce || !window.Matter || window.innerWidth < 900) return;
    var M = window.Matter, cards = Array.prototype.slice.call(box.querySelectorAll("li"));
    var engine = M.Engine.create({ gravity: { y: 1.1 } }), world = engine.world;
    box.classList.add("is-physics");
    var W = box.clientWidth, H = box.clientHeight, bodies = [];
    var hint = document.querySelector("[data-pile-hint]"); if (hint) hint.hidden = false;
    var t = 40;
    M.Composite.add(world, [
      M.Bodies.rectangle(W / 2, H + t / 2, W * 2, t, { isStatic: true }),
      M.Bodies.rectangle(-t / 2, H / 2, t, H * 4, { isStatic: true }),
      M.Bodies.rectangle(W + t / 2, H / 2, t, H * 4, { isStatic: true })
    ]);
    cards.forEach(function (el, i) {
      var w = el.offsetWidth, h = el.offsetHeight;
      var b = M.Bodies.rectangle(80 + Math.random() * (W - 160), -h - i * 170, w, h, {
        chamfer: { radius: 14 }, restitution: 0.25, friction: 0.4, density: 0.002,
        angle: (Math.random() - 0.5) * 0.6
      });
      b.el = el; b.w = w; b.h = h;
      bodies.push(b);
    });
    var mouse = M.Mouse.create(box);
    mouse.element.removeEventListener("wheel", mouse.mousewheel);
    mouse.element.removeEventListener("mousewheel", mouse.mousewheel);
    mouse.element.removeEventListener("DOMMouseScroll", mouse.mousewheel);
    var grab = M.MouseConstraint.create(engine, { mouse: mouse, constraint: { stiffness: 0.18, render: { visible: false } } });
    M.Composite.add(world, grab);

    var raf = null, last = 0, dropped = false;
    function frame(ts) {
      var dt = last ? Math.min(ts - last, 32) : 16; last = ts;
      M.Engine.update(engine, dt);
      bodies.forEach(function (b) {
        b.el.style.transform = "translate(" + (b.position.x - b.w / 2) + "px," + (b.position.y - b.h / 2) + "px) rotate(" + b.angle + "rad)";
      });
      raf = requestAnimationFrame(frame);
    }
    new IntersectionObserver(function (e) {
      if (e[0].isIntersecting) {
        if (!dropped) { dropped = true; M.Composite.add(world, bodies); }
        if (!raf) { last = 0; raf = requestAnimationFrame(frame); }
      } else if (raf) { cancelAnimationFrame(raf); raf = null; }
    }, { threshold: 0.35 }).observe(box);
  }

  /* ---------- Scroll story ---------- */
  /* ---------- The order in the scroll story: built by the visitor ---------- */
  function story() {
    var sec = document.querySelector("[data-story]");
    if (!sec) return;
    var steps = sec.querySelectorAll("[data-step]"), panels = sec.querySelectorAll("[data-panel]");
    var bar = sec.querySelector("[data-progress]");
    if (reduce || window.innerWidth < 900) { sec.classList.add("is-static"); panels.forEach(function (p) { p.classList.add("is-active"); }); return; }
    sec.classList.add("is-pinned");
    var current = -1, ticking = false;
    function update() {
      ticking = false;
      var r = sec.getBoundingClientRect();
      var total = sec.offsetHeight - window.innerHeight;
      var p = Math.min(Math.max(-r.top / total, 0), 0.9999);
      bar.style.transform = "scaleY(" + p + ")";
      var i = Math.floor(p * panels.length);
      if (i !== current) {
        current = i;
        panels.forEach(function (el, n) { el.classList.toggle("is-active", n === i); el.classList.toggle("is-past", n < i); });
        steps.forEach(function (el, n) { el.classList.toggle("is-active", n === i); el.classList.toggle("is-done", n < i); });
      }
    }
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(update); } }, { passive: true });
    window.addEventListener("resize", update);
    steps.forEach(function (el, n) {
      el.querySelector("button").addEventListener("click", function () {
        var total = sec.offsetHeight - window.innerHeight;
        window.scrollTo({ top: sec.offsetTop + total * (n + 0.5) / panels.length, behavior: "smooth" });
      });
    });
    update();
  }

  /* ---------- Problem cards: click or tap one to see what fixes it ---------- */
  function pileReveal() {
    var box = document.querySelector("[data-pile]");
    if (!box) return;
    var hint = document.querySelector("[data-pile-hint]");
    if (hint) {
      hint.hidden = false;
      hint.textContent = box.classList.contains("is-physics") ? "Throw them around, or click one to see what fixes it" : "Tap a card to see what fixes it";
    }
    var down = null;
    box.addEventListener("pointerdown", function (e) { down = { x: e.clientX, y: e.clientY }; });
    box.addEventListener("pointerup", function (e) {
      if (!down) return;
      var moved = Math.abs(e.clientX - down.x) + Math.abs(e.clientY - down.y);
      down = null;
      if (moved > 8 || e.target.closest("a")) return;
      var hit = document.elementFromPoint(e.clientX, e.clientY) || e.target;
      var li = hit.closest && hit.closest("li");
      if (li && box.contains(li)) li.classList.toggle("flip");
    });
    box.addEventListener("keydown", function (e) {
      var li = e.target.closest("li");
      if (li && (e.key === "Enter" || e.key === " ") && !e.target.closest("a")) { e.preventDefault(); li.classList.toggle("flip"); }
    });
  }

  document.addEventListener("DOMContentLoaded", function () { sentence(); pile(); pileReveal(); story(); });
})();
