/* Live demos: one visual per kind of software, plus the Endpaper sample. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var money = function (n) { return (n < 0 ? "−$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var whole = function (n) { return (n < 0 ? "−$" : "$") + Math.abs(n).toLocaleString("en-US"); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };

  /* Runs `tick` on an interval only while the element is on screen and the tab is visible. */
  function loop(el, ms, tick) {
    var timer = null, visible = false;
    function start() { if (!timer && visible && !document.hidden) timer = setInterval(tick, ms); }
    function stop() { clearInterval(timer); timer = null; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        visible ? start() : stop();
      }, { threshold: 0.1 }).observe(el);
    } else { visible = true; start(); }
    document.addEventListener("visibilitychange", function () { document.hidden ? stop() : start(); });
    return { stop: stop, start: start };
  }

  /* Keeps a live element from shrinking back while it animates, so the page
     below it doesn't jump. It only grows, and it starts over when the width changes. */
  function holdHeight(el) {
    if (!("ResizeObserver" in window) || el.closest(".work-media")) return;
    var max = 0, width = el.clientWidth;
    new ResizeObserver(function () {
      if (Math.abs(el.clientWidth - width) > 2) { width = el.clientWidth; max = 0; el.style.minHeight = ""; }
      var h = el.offsetHeight;
      if (h > max) { max = h; el.style.minHeight = h + "px"; }
    }).observe(el);
  }

  /* ---------------- Solution visuals ---------------- */
  /* Each visual plays itself until someone touches it. Then the visitor drives,
     and a Replay button brings the autoplay back. */
  var VIZ = {};

  function driver(el, onReplay) {
    var ctl = { manual: reduce };
    holdHeight(el);
    var title = el.querySelector(".viz-title");
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "viz-replay";
    btn.textContent = "Replay";
    btn.hidden = true;
    if (title) title.appendChild(btn);
    ctl.take = function () {
      if (ctl.manual) return;
      ctl.manual = true;
      el.classList.add("is-manual");
      btn.hidden = reduce;
    };
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      ctl.manual = false;
      el.classList.remove("is-manual");
      btn.hidden = true;
      onReplay();
    });
    if (reduce) { el.classList.add("is-manual"); }
    return ctl;
  }
  function title(main, sub) { return '<div class="viz-title"><b>' + main + "</b><span>" + sub + "</span></div>"; }

  /* ---------- CRM ---------- */
  /* ---------- Endpaper ---------- */
  VIZ.endpaper = function (el) {
    // Mirrors Endpaper's shortlist scoring: loved author +10, liked +2, next in series +8,
    // household recommendation +4, want list +3, shared theme +1. Hated authors are excluded.
    var W = { loved: 10, liked: 2, meh: 0 };
    var readers = [
      { name: "Jake", book: "Gearwork Skies", author: "Rafe Holloway", series: "The Gearwork Cycle", progress: 64, auto: "loved",
        cands: [
          { t: "Copper Tide", a: "Rafe Holloway", next: true, lib: ["Ebook: 3-week wait", "Audiobook: 1-week wait"] },
          { t: "The Clockmaker's Gambit", a: "Ada Fenwick", pts: [[10, "Ada Fenwick: you loved Steam and Static"]], lib: ["Ebook available now", "Audiobook: 2-week wait"] },
          { t: "Under the Brass Moon", a: "Simone Okafor", pts: [[4, "Recommended by Kristy"], [1, "Shared theme: found family, also on Steam and Static"]], lib: ["Ebook available now", "No audiobook match"] },
          { t: "Iron Harbor", a: "Ada Fenwick", pts: [[10, "Ada Fenwick: you loved Steam and Static"]], lib: ["Ebook: 4-week wait", "Audiobook available now"], tail: true },
          { t: "The Long Watch", a: "Rafe Holloway", lib: ["Ebook available now", "Audiobook available now"] }
        ] },
      { name: "Kristy", book: "The Keeper's Daughter", author: "Iris Vane", progress: 82, auto: "hated",
        cands: [
          { t: "The Salt House", a: "Iris Vane", pts: [[3, "Already in hand: on your want list"]], lib: ["Ebook available now", "Audiobook available now"] },
          { t: "Salt and Signal", a: "Mara Quill", pts: [[10, "Mara Quill: you loved The Drowned Bell"]], lib: ["Ebook available now", "Audiobook: 2-week wait"] },
          { t: "A Map of Quiet Rooms", a: "Teodor Lisk", pts: [[4, "Recommended by Grandpa Lou"], [1, "Shared theme: family secrets, also on The Drowned Bell"]], lib: ["Ebook: 1-week wait", "Audiobook available now"] },
          { t: "The Ninth Orchard", a: "June Ashby", pts: [[3, "Already in hand: on your want list"], [1, "Shared theme: family secrets, also on The Drowned Bell"]], lib: ["Ebook available now", "No audiobook match"] }
        ] },
      { name: "Grandpa Lou", book: "The Long Field", author: "Edith Marr", progress: 91, auto: "liked",
        cands: [
          { t: "Harvest of Small Hours", a: "Edith Marr", lib: ["Ebook available now", "Audiobook available now"] },
          { t: "The Lighthouse Ledger", a: "Walt Brennan", pts: [[10, "Walt Brennan: you loved Tidewater Years"]], lib: ["Ebook: 2-week wait", "Audiobook available now"] },
          { t: "Winter Wheat", a: "Nora Pell", pts: [[4, "Recommended by Kristy"], [1, "Shared theme: farm life, also on Tidewater Years"]], lib: ["Ebook available now", "Audiobook: 4-week wait"] },
          { t: "County Lines", a: "Walt Brennan", pts: [[10, "Walt Brennan: you loved Tidewater Years"]], lib: ["Ebook: 3-week wait", "No audiobook match"], tail: true }
        ] }
    ];
    var feed = [
      { who: "Dana", book: "Salt and Signal", v: "loved", take: "Read it in two sittings, and the ending earns every page", f: true },
      { who: "Rob", book: "Copper Tide", v: "reading", f: true },
      { who: "Carla", book: "The Ninth Orchard", v: "meh", take: "Slow in the middle, but the last fifty pages are great", f: true },
      { who: "Gail", book: "Winter Wheat", v: "liked", take: "My dad would have loved this one", f: false, pub: true },
      { who: "Hank", book: "The Lighthouse Ledger", v: "want", f: false, pub: false }
    ];
    var asks = [
      { q: "Add Copper Tide to my want list and check the library",
        tools: ["add_to_want_list", "get_libby_availability"],
        a: "Copper Tide is on your want list. The library has the audiobook with about a one-week wait, and the ebook with about three." },
      { q: "What do Kristy and I both want to read?",
        tools: ["both_want_to_read"],
        a: "The Ninth Orchard is on both of your want lists, and the library has the ebook available now." },
      { q: "I finished Gearwork Skies and loved it. What's next in the series?",
        tools: ["finish_book", "get_next_in_series"],
        a: "Gearwork Skies is logged as loved. Next in The Gearwork Cycle is Copper Tide, also by Rafe Holloway." }
    ];
    var VERDICTS = [["loved", "Loved it"], ["liked", "Liked it"], ["meh", "Meh"], ["hated", "Hated it"]];
    var s, lastKey, follow, scope, askState, timers = [];
    function reset() { s = { view: "log", r: 0, finished: false, v: null }; lastKey = null; scope = "following"; askState = null; follow = feed.map(function (x) { return x.f ? "on" : ""; }); timers.forEach(clearTimeout); timers = []; }
    reset();
    el.innerHTML = title("Endpaper", "A sample household") +
      '<div class="ep-views" role="tablist">' + [["log", "Reading log"], ["feed", "Feed"], ["ai", "Your assistant"]].map(function (v) { return '<button type="button" role="tab" data-view="' + v[0] + '">' + v[1] + "</button>"; }).join("") + "</div>" +
      '<div class="ep-panel" data-panel="log">' +
        '<div class="ep-tabs">' + readers.map(function (r, n) { return '<button type="button" data-r="' + n + '">' + r.name + "</button>"; }).join("") + "</div>" +
        '<div class="ep-now"><div class="ep-cover" aria-hidden="true"></div><div class="ep-book"><span class="ep-label">Reading now</span><strong data-title></strong><span data-author></span>' +
        '<div class="ep-bar"><i data-bar></i></div></div><button type="button" class="ep-finish" data-finish>Finished it</button></div>' +
        '<div class="ep-rate" data-rate hidden><span>How was it?</span>' + VERDICTS.map(function (v) { return '<button type="button" data-verdict="' + v[0] + '">' + v[1] + "</button>"; }).join("") + "</div>" +
        '<div class="ep-recs"><p class="vh" data-recs-title></p><p class="ep-gate" data-gate hidden></p><ul data-recs></ul></div>' +
      "</div>" +
      '<div class="ep-panel" data-panel="feed" hidden><div class="ep-scope"><button type="button" data-scope="following">Following</button><button type="button" data-scope="everyone">Everyone</button></div><ul class="ep-feed" data-feed></ul><p class="ep-note" data-note></p></div>' +
      '<div class="ep-panel" data-panel="ai" hidden><p class="ep-note">Each reader connects their own AI assistant over MCP, and it can only change that reader\'s log. This is Jake\'s.</p>' +
        '<div class="ep-asks">' + asks.map(function (x, i) { return '<button type="button" data-ask="' + i + '">' + x.q + "</button>"; }).join("") + "</div>" +
        '<div class="ep-chat" data-chat></div></div>';
    var ctl = driver(el, function () { reset(); phase = 0; render(); });
    function shortlist(r) {
      var v = s.finished ? s.v : null;
      return r.cands.map(function (c, i) {
        var pts = (c.pts || []).slice();
        if (c.a === r.author && v && v !== "hated") {
          if (W[v]) pts.unshift([W[v], r.author + ": you " + v + " " + r.book]);
        }
        if (c.next && s.finished && v !== "hated") pts.unshift([8, "Next in " + r.series + " after " + r.book]);
        return { c: c, i: i, pts: pts, score: pts.reduce(function (n, p) { return n + p[0]; }, 0) };
      }).filter(function (x) { return !(v === "hated" && x.c.a === r.author) && x.pts.length; })
        .sort(function (a, b) { return b.score - a.score || a.i - b.i; }).slice(0, 3);
    }
    function badge(t) { return '<span class="ep-badge' + (/available now/.test(t) ? " ok" : /No /.test(t) ? " none" : "") + '">' + t + "</span>"; }
    function renderLog() {
      var r = readers[s.r];
      el.querySelectorAll(".ep-tabs button").forEach(function (b, n) { b.className = n === s.r ? "on" : ""; b.setAttribute("aria-pressed", String(n === s.r)); });
      el.querySelector("[data-title]").textContent = r.book;
      el.querySelector("[data-author]").textContent = "by " + r.author;
      el.querySelector("[data-bar]").style.width = (s.finished ? 100 : r.progress) + "%";
      var fin = el.querySelector("[data-finish]");
      fin.textContent = s.finished ? "Finished" : "Finished it";
      fin.disabled = s.finished;
      var rate = el.querySelector("[data-rate]");
      rate.hidden = !s.finished;
      rate.querySelectorAll("[data-verdict]").forEach(function (b) { var on = b.getAttribute("data-verdict") === s.v; b.className = on ? "on" : ""; b.setAttribute("aria-pressed", String(on)); });
      el.querySelector("[data-recs-title]").textContent = "Shortlist for " + r.name;
      var gate = el.querySelector("[data-gate]");
      gate.hidden = !(s.finished && s.v === "hated");
      gate.textContent = r.author + "'s books are left off because " + r.name + " hated this one.";
      var list = shortlist(r), key = s.r + ":" + list.map(function (x) { return x.i + "/" + x.score; }).join(",");
      if (key === lastKey) { fit(); return; }
      var prev = lastKey && lastKey.split(":")[0] === String(s.r) ? lastKey : null;
      lastKey = key;
      el.querySelector("[data-recs]").innerHTML = list.map(function (x, n) {
        var moved = prev && prev.indexOf(x.i + "/" + x.score) < 0;
        return '<li class="' + (moved || !prev ? "appear" : "") + '" style="animation-delay:' + (prev ? 0 : n * 0.08) + 's"><b>' + x.c.t + "</b> by " + x.c.a +
          x.pts.map(function (p) { return '<span class="ep-why">' + p[1] + "</span>"; }).join("") + '<span class="ep-badges">' + x.c.lib.map(badge).join("") + "</span></li>";
      }).join("");
      fit();
    }
    // In a fixed-height tile, drop shortlist items from the bottom until the panel fits.
    function fit() {
      if (!el.closest(".work-media") || s.view !== "log") return;
      var lis = [].slice.call(el.querySelectorAll("[data-recs] li"));
      lis.forEach(function (l) { l.hidden = false; });
      for (var i = lis.length - 1; i > 0 && el.scrollHeight > el.clientHeight + 1; i--) lis[i].hidden = true;
    }
    window.addEventListener("resize", fit);
    var VLABEL = { loved: "loved it", liked: "liked it", meh: "thought it was meh", hated: "hated it" };
    function renderFeed() {
      el.querySelectorAll("[data-scope]").forEach(function (b) { var on = b.getAttribute("data-scope") === scope; b.className = on ? "on" : ""; b.setAttribute("aria-pressed", String(on)); });
      el.querySelector("[data-feed]").innerHTML = feed.map(function (x, i) {
        if (scope === "following" && follow[i] !== "on") return "";
        var act = x.v === "reading" ? "started <i>" + x.book + "</i>" : x.v === "want" ? "wants to read <i>" + x.book + "</i>" : "finished <i>" + x.book + "</i> and " + VLABEL[x.v];
        var btn = x.f ? "" : '<button type="button" class="ep-follow' + (follow[i] ? " " + follow[i] : "") + '" data-follow="' + i + '"' + (follow[i] ? " disabled" : "") + ">" + (follow[i] === "on" ? "Following" : follow[i] === "req" ? "Requested" : "Follow") + "</button>";
        return '<li><span class="ep-avatar" aria-hidden="true">' + x.who[0] + '</span><div><b>' + x.who + "</b> " + act + (x.take ? '<span class="ep-why">' + x.take + "</span>" : "") + "</div>" + btn + "</li>";
      }).join("");
      el.querySelector("[data-note]").textContent = follow[4] === "req" ? "Hank's profile is private, so he approves follow requests before his reading shows up in your feed." : scope === "everyone" ? "Everyone shows public profiles. Follows are one-way, so following someone doesn't make them follow you back." : "Following shows only the people you follow.";
    }
    function renderAsk() {
      el.querySelectorAll("[data-ask]").forEach(function (b, i) { b.className = askState && askState.i === i ? "on" : ""; b.disabled = !!(askState && !askState.done); });
      var chat = el.querySelector("[data-chat]");
      if (!askState) { chat.innerHTML = ""; return; }
      var x = asks[askState.i];
      chat.innerHTML = '<div class="ep-msg ep-you">' + x.q + "</div>" +
        x.tools.slice(0, askState.step).map(function (t, n) { var done = n < askState.step - 1 || askState.done; return '<div class="ep-tool' + (done ? " done" : "") + '"><code>' + t + "</code><span>" + (done ? "done" : "running") + "</span></div>"; }).join("") +
        (askState.done ? '<div class="ep-msg ep-bot">' + x.a + "</div>" : "");
    }
    function runAsk(i) {
      timers.forEach(clearTimeout); timers = [];
      askState = { i: i, step: 0, done: false }; renderAsk();
      var n = asks[i].tools.length;
      for (var k = 1; k <= n; k++) (function (k) { timers.push(setTimeout(function () { askState.step = k; renderAsk(); }, k * 450)); })(k);
      timers.push(setTimeout(function () { askState.done = true; renderAsk(); }, (n + 1) * 450));
    }
    function render() {
      el.querySelectorAll("[data-view]").forEach(function (b) { var on = b.getAttribute("data-view") === s.view; b.className = on ? "on" : ""; b.setAttribute("aria-selected", String(on)); });
      el.querySelectorAll("[data-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-panel") !== s.view; });
      if (s.view === "log") renderLog(); else if (s.view === "feed") renderFeed(); else renderAsk();
    }
    el.addEventListener("click", function (e) {
      var v = e.target.closest("[data-view]"), t = e.target.closest("[data-r]"), f = e.target.closest("[data-finish]"), vd = e.target.closest("[data-verdict]"),
          sc = e.target.closest("[data-scope]"), fo = e.target.closest("[data-follow]"), ak = e.target.closest("[data-ask]");
      if (!v && !t && !f && !vd && !sc && !fo && !ak) return;
      ctl.take();
      if (v) s.view = v.getAttribute("data-view");
      if (t) { s.r = Number(t.getAttribute("data-r")); s.finished = false; s.v = null; }
      if (f) s.finished = true;
      if (vd) s.v = vd.getAttribute("data-verdict");
      if (sc) scope = sc.getAttribute("data-scope");
      if (fo) { var i = Number(fo.getAttribute("data-follow")); follow[i] = feed[i].pub ? "on" : "req"; }
      render();
      if (ak) runAsk(Number(ak.getAttribute("data-ask")));
    });
    render();
    if (reduce) { s.finished = true; s.v = "loved"; render(); return; }
    // Autoplay: finish a book and give a verdict, then visit the feed, then ask the assistant, then the next reader.
    var phase = 0, asked = 0;
    loop(el, 1600, function () {
      if (ctl.manual) return;
      var p = phase++;
      if (p === 0) s.finished = true;
      else if (p === 1) s.v = readers[s.r].auto;
      else if (p === 4) { s.view = "feed"; scope = "following"; }
      else if (p === 5) scope = "everyone";
      else if (p === 6) follow[3] = "on";
      else if (p === 8) { s.view = "ai"; askState = null; }
      else if (p === 9) { render(); runAsk(asked++ % asks.length); return; }
      else if (p >= 12) { s = { view: "log", r: (s.r + 1) % readers.length, finished: false, v: null }; scope = "following"; follow = feed.map(function (x) { return x.f ? "on" : ""; }); phase = 0; }
      render();
    });
  };

  /* ---------- Configurator ---------- */
  VIZ.configurator = function (el) {
    var groups = [
      ["frame", "Layout", [["60", "60%"], ["75", "75%"], ["full", "Full size"]]],
      ["roof", "Case", [["plastic", "Plastic"], ["aluminum", "Aluminum"], ["wood", "Wood"]]],
      ["add", "Add-ons", [["hotswap", "Hot-swap sockets"], ["knob", "Volume knob"], ["wireless", "Wireless"]]]
    ];
    var PRICE = { "60": 140, "75": 175, full: 210, plastic: 0, aluminum: 120, wood: 90, hotswap: 35, knob: 25, wireless: 60 };
    var presets = [
      { frame: "75", roof: "wood", add: ["knob"] },
      { frame: "60", roof: "plastic", add: ["hotswap"], tried: "knob" },
      { frame: "full", roof: "aluminum", add: ["hotswap"], tried: "wireless" },
      { frame: "75", roof: "plastic", add: ["wireless", "knob"] }
    ];
    var s = { frame: "75", roof: "wood", add: ["knob"] }, msg = "";
    function why(key) {
      if (key === "wood" && s.frame === "full") return "The wood case only comes in 60% and 75%";
      if (key === "knob" && s.frame === "60") return "The volume knob needs the 75% or full-size layout";
      if (key === "wireless" && s.roof === "aluminum") return "Wireless needs the plastic or wood case, since aluminum blocks the signal";
      return "";
    }
    el.innerHTML = title("Keyboard builder", "Rules checked on every change") + '<div class="cfg-groups">' +
      groups.map(function (g) {
        return '<div class="cfg-group"><p class="vh">' + g[1] + '</p><div class="cfg-opts">' + g[2].map(function (o) {
          return '<button type="button" class="cfg-opt" data-g="' + g[0] + '" data-k="' + o[0] + '">' + o[1] + "</button>";
        }).join("") + "</div></div>";
      }).join("") + '</div><div class="cfg-out"><div><span>Price</span><strong data-r="price"></strong></div><div><span>Ships in</span><strong data-r="lead"></strong></div><div><span>Parts list</span><strong data-r="bom"></strong></div></div><p class="viz-msg" data-msg aria-live="polite"></p>';
    var ctl = driver(el, function () { i = 0; show(); });
    function enforce() {
      if (s.frame === "full" && s.roof === "wood") s.roof = "plastic";
      s.add = s.add.filter(function (k) { return !why(k); });
    }
    function render() {
      el.querySelectorAll(".cfg-opt").forEach(function (b) {
        var g = b.getAttribute("data-g"), k = b.getAttribute("data-k");
        var on = g === "add" ? s.add.indexOf(k) > -1 : s[g] === k;
        var blocked = !!why(k);
        b.className = "cfg-opt" + (on ? " on" : "") + (blocked ? " off" : "");
        b.setAttribute("aria-pressed", String(on));
        b.setAttribute("aria-disabled", String(blocked));
      });
      var price = PRICE[s.frame] + PRICE[s.roof] + s.add.reduce(function (t, k) { return t + PRICE[k]; }, 0);
      var lead = 1 + (s.roof === "aluminum" ? 1 : 0) + (s.roof === "wood" ? 2 : 0) + (s.add.indexOf("wireless") > -1 ? 1 : 0);
      var bom = 40 + ["60", "75", "full"].indexOf(s.frame) * 20 + (s.roof === "plastic" ? 0 : 6) + s.add.length * 4;
      el.querySelector('[data-r="price"]').textContent = whole(price);
      el.querySelector('[data-r="lead"]').textContent = lead + (lead === 1 ? " week" : " weeks");
      el.querySelector('[data-r="bom"]').textContent = bom + " lines";
      var m = el.querySelector("[data-msg]");
      m.textContent = msg || "Valid build, with the order and parts list ready to go";
      m.className = "viz-msg" + (msg ? "" : " ok");
    }
    el.addEventListener("click", function (e) {
      var b = e.target.closest(".cfg-opt");
      if (!b) return;
      ctl.take();
      var g = b.getAttribute("data-g"), k = b.getAttribute("data-k"), reason = why(k);
      if (reason) { msg = reason + ", so it can't be added to this build"; render(); return; }
      msg = "";
      if (g === "add") { var at = s.add.indexOf(k); at > -1 ? s.add.splice(at, 1) : s.add.push(k); }
      else s[g] = k;
      var dropped = s.add.filter(function (x) { return why(x); }); enforce();
      if (dropped.length) msg = why(dropped[0]) + ", so it came off the build";
      render();
    });
    var i = 0;
    function show() {
      var p = presets[i % presets.length];
      s = { frame: p.frame, roof: p.roof, add: p.add.slice() };
      msg = p.tried ? why(p.tried) + ", so it can't be added to this build" : "";
      render(); i++;
    }
    show();
    if (!reduce) loop(el, 2800, function () { if (!ctl.manual) show(); });
  };

  /* ---------- Integration pipeline ---------- */
  VIZ.pipeline = function (el) {
    var ns = "http://www.w3.org/2000/svg";
    el.innerHTML = title("Connections", "Every entry, no copying") +
      '<div class="pipe-ctl"><button type="button" class="pipe-send" data-send>Send an entry</button><label class="pipe-sw"><input type="checkbox" data-wh checked> Calendar connection up</label></div><div class="pipe">' +
      '<svg viewBox="0 0 520 300" role="img" aria-label="Entries flow from a sign-up form through a check to a spreadsheet, a calendar, and email. Failures go to an exceptions queue and are retried.">' +
      '<path class="wire" id="w-in" d="M118 130 H190"/><path class="wire" id="w-erp" d="M300 130 C 340 130, 340 50, 380 50"/>' +
      '<path class="wire" id="w-wms" d="M300 130 H380"/><path class="wire" id="w-acct" d="M300 130 C 340 130, 340 210, 380 210"/>' +
      '<path class="wire" id="w-ex" d="M245 158 V230"/><path class="wire" id="w-retry" d="M275 240 C 330 240, 330 160, 300 140" stroke-dasharray="4 4"/>' +
      '<g class="node"><rect x="10" y="102" width="108" height="56" rx="10"/><text x="24" y="126">Sign-up form</text><text class="sub" x="24" y="144">new entries</text></g>' +
      '<g class="node"><rect x="190" y="102" width="110" height="56" rx="10"/><text x="204" y="126">Check</text><text class="sub" x="204" y="144">rules, cleanup</text></g>' +
      '<g class="node"><rect x="380" y="24" width="130" height="52" rx="10"/><text x="394" y="47">Spreadsheet</text><text class="sub" x="394" y="64">Google Sheets</text></g>' +
      '<g class="node" data-whnode><rect x="380" y="104" width="130" height="52" rx="10"/><text x="394" y="127">Calendar</text><text class="sub" x="394" y="144" data-whsub>events</text></g>' +
      '<g class="node"><rect x="380" y="184" width="130" height="52" rx="10"/><text x="394" y="207">Email</text><text class="sub" x="394" y="224">confirmations</text></g>' +
      '<g class="node exq" data-exq style="cursor:pointer"><rect x="190" y="230" width="110" height="52" rx="10"/><text x="204" y="253">Exceptions</text><text class="sub" x="204" y="270" data-exqn>0 open</text></g>' +
      '<g data-pkts></g></svg></div>' +
      '<div class="pipe-stats"><div><span>Entries moved</span><strong data-n>0</strong></div><div><span>Copied by hand</span><strong>0</strong></div><div><span>Retried and cleared</span><strong data-r>0</strong></div></div>';
    var layer = el.querySelector("[data-pkts]"), path = function (id) { return el.querySelector("#" + id); };
    var moved = 0, retried = 0, n = 0, pkts = [], parked = [], whUp = true;
    var ctl = driver(el, function () { whUp = true; el.querySelector("[data-wh]").checked = true; setWh(); });
    function setWh() {
      el.querySelector("[data-whnode]").classList.toggle("down", !whUp);
      el.querySelector("[data-whsub]").textContent = whUp ? "events" : "connection down";
    }
    function stats() {
      el.querySelector("[data-exqn]").textContent = parked.length + " open" + (parked.length ? ", click to retry" : "");
      el.querySelector("[data-n]").textContent = moved; el.querySelector("[data-r]").textContent = retried;
    }
    function spawn(forceBad) {
      n++;
      var dest = ["w-erp", "w-wms", "w-acct"][n % 3];
      var bad = forceBad || (dest === "w-wms" && !whUp);
      var c = document.createElementNS(ns, "circle");
      c.setAttribute("r", 6); c.setAttribute("class", "pkt"); layer.appendChild(c);
      pkts.push({ el: c, legs: [path("w-in"), bad ? path("w-ex") : path(dest)], leg: 0, t: 0, bad: bad, dest: dest });
    }
    function retryAll() {
      var still = [];
      parked.forEach(function (p) {
        if (p.dest === "w-wms" && !whUp) { still.push(p); return; }
        p.retry = true; p.legs = [path("w-retry"), path(p.dest)]; p.leg = 0; p.t = 0; p.el.setAttribute("class", "pkt"); layer.appendChild(p.el); pkts.push(p); retried++;
      });
      parked = still; stats();
    }
    var last = 0, raf = null;
    function frame(ts) {
      var dt = last ? Math.min(ts - last, 50) : 16; last = ts;
      pkts = pkts.filter(function (p) {
        var leg = p.legs[p.leg]; p.t += dt * 0.12;
        if (p.leg === 1 && p.bad && !p.retry) p.el.setAttribute("class", "pkt bad");
        if (p.t >= leg.getTotalLength()) {
          p.leg++; p.t = 0;
          if (p.leg >= p.legs.length) {
            if (p.bad && !p.retry) {
              parked.push(p); p.el.remove(); stats();
              if (!ctl.manual && p.dest !== "w-wms") setTimeout(retryAll, 1400);
              return false;
            }
            moved++; stats(); p.el.remove(); return false;
          }
          leg = p.legs[p.leg];
        }
        var pt = leg.getPointAtLength(p.t);
        p.el.setAttribute("cx", pt.x); p.el.setAttribute("cy", pt.y);
        return true;
      });
      raf = requestAnimationFrame(frame);
    }
    el.addEventListener("click", function (e) {
      if (e.target.closest("[data-send]")) { ctl.take(); spawn(false); }
      if (e.target.closest("[data-exq]")) { ctl.take(); retryAll(); }
    });
    el.addEventListener("change", function (e) {
      if (!e.target.closest("[data-wh]")) return;
      ctl.take(); whUp = e.target.checked; setWh(); if (whUp) retryAll();
    });
    stats();
    if (reduce) { el.querySelector("[data-n]").textContent = "1,284"; el.querySelector("[data-r]").textContent = "9"; }
    loop(el, 900, function () { if (!ctl.manual) spawn(n % 6 === 5); });
    new IntersectionObserver(function (e) {
      var vis = e[0].isIntersecting;
      if (vis && !raf) { last = 0; raf = requestAnimationFrame(frame); }
      if (!vis && raf) { cancelAnimationFrame(raf); raf = null; }
    }).observe(el);
  };

  /* ---------- Job board ---------- */
  VIZ.board = function (el) {
    var cols = ["To do", "Doing", "Waiting", "Done"];
    var pool = [
      ["Book the campsite", "Summer trip", "MR"], ["Fix the sign-in bug", "Club app", "JT"], ["Order new jerseys", "League", "AL"],
      ["Pick the next book", "Book club", "MR"], ["Plan the route", "Summer trip", "DK"], ["Collect dues", "League", "AL"],
      ["Test on iPhone", "Club app", "JT"], ["Write the newsletter", "Book club", "DK"]
    ];
    var board, next;
    el.innerHTML = title("Shared board", "Drag cards, or tap one to move it along") + '<div class="board">' +
      cols.map(function (c, i) { return '<div class="col" data-col="' + i + '"><p class="vh"><span>' + c + "</span><span data-c></span></p><div data-list></div></div>"; }).join("") + "</div>";
    var colEls = el.querySelectorAll("[data-col]");
    var ctl = driver(el, reset);
    function reset() { board = [[0, 1], [2], [3], [4]]; next = 5; draw(); }
    function card(id, moving) {
      var p = pool[id % pool.length];
      return '<div class="bcard' + (moving ? " moving" : "") + '" draggable="true" tabindex="0" role="button" data-id="' + id + '" aria-label="' + p[0] + ', ' + p[1] + '. Move to the next column"><b>' + p[0] + "</b>" + p[1] + '<br><span class="who">' + p[2] + "</span></div>";
    }
    function draw(movedId) {
      board.forEach(function (ids, c) {
        colEls[c].querySelector("[data-list]").innerHTML = ids.map(function (id) { return card(id, id === movedId); }).join("");
        colEls[c].querySelector("[data-c]").textContent = ids.length;
      });
    }
    function where(id) { for (var c = 0; c < 4; c++) { var i = board[c].indexOf(id); if (i > -1) return [c, i]; } return null; }
    function move(id, to) {
      var w = where(id); if (!w) return;
      board[w[0]].splice(w[1], 1);
      if (to > 3) { if (board[0].length < 3) board[0].push(next++); draw(); return; }
      board[to].push(id);
      if (board[3].length > 3) board[3].shift();
      if (board[0].length < 1) board[0].push(next++);
      draw(id);
    }
    el.addEventListener("click", function (e) {
      var c = e.target.closest(".bcard"); if (!c) return;
      ctl.take(); var id = Number(c.getAttribute("data-id")); move(id, where(id)[0] + 1);
    });
    el.addEventListener("keydown", function (e) {
      var c = e.target.closest(".bcard");
      if (c && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); c.click(); }
    });
    el.addEventListener("dragstart", function (e) {
      var c = e.target.closest(".bcard"); if (!c) return;
      ctl.take(); e.dataTransfer.setData("text/plain", c.getAttribute("data-id")); e.dataTransfer.effectAllowed = "move";
    });
    el.addEventListener("dragover", function (e) { if (e.target.closest("[data-col]")) { e.preventDefault(); } });
    el.addEventListener("drop", function (e) {
      var col = e.target.closest("[data-col]"); if (!col) return;
      e.preventDefault(); move(Number(e.dataTransfer.getData("text/plain")), Number(col.getAttribute("data-col")));
    });
    reset();
    var turn = 0;
    if (!reduce) loop(el, 1700, function () {
      if (ctl.manual) return;
      var from = [2, 1, 0][turn % 3]; turn++;
      if (!board[from].length) { board[0].push(next++); draw(next - 1); return; }
      move(board[from][0], from + 1);
    });
  };

  window.HSFX = { viz: VIZ };

  document.addEventListener("DOMContentLoaded", function () {
    document.querySelectorAll("[data-viz]").forEach(function (el) {
      var f = VIZ[el.getAttribute("data-viz")];
      if (f) f(el);
    });
  });
})();
