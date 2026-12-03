/* ==========================================================================
   Lloyd Ismael — Portfolio · "Control Plane" interactions
   Vanilla JS, no dependencies. Every effect respects prefers-reduced-motion
   and degrades gracefully on touch devices / missing APIs.
   ========================================================================== */
(function () {
  "use strict";

  var root = document.documentElement;
  var body = document.body;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * t; };

  var mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var mqFine = window.matchMedia("(hover: hover) and (pointer: fine)");
  var reduce = mqReduce.matches;
  var fine = mqFine.matches;
  if (reduce) root.classList.add("no-anim");

  /* ------------------------------------------------------------------
     1. Theme
     ------------------------------------------------------------------ */
  function currentTheme() { return root.getAttribute("data-theme") === "light" ? "light" : "dark"; }
  function setTheme(mode, persist) {
    root.setAttribute("data-theme", mode);
    if (persist) { try { localStorage.setItem("theme", mode); } catch (e) {} }
    var btn = $("#themeToggle");
    if (btn) {
      btn.setAttribute("aria-pressed", String(mode === "dark"));
      btn.setAttribute("aria-label", mode === "dark" ? "Switch to light theme" : "Switch to dark theme");
    }
    var meta = $("#themeColor");
    if (meta) meta.setAttribute("content", getComputedStyle(root).getPropertyValue("--bg").trim() || (mode === "dark" ? "#07080b" : "#f2f0eb"));
    syncGitHubTheme(mode);
    if (canvasFx) canvasFx.recolor();
  }
  function toggleTheme() {
    var next = currentTheme() === "dark" ? "light" : "dark";
    // Circular reveal with the View Transitions API when available.
    if (document.startViewTransition && !reduce) {
      document.startViewTransition(function () { setTheme(next, true); });
    } else {
      setTheme(next, true);
    }
  }

  /* ------------------------------------------------------------------
     2. GitHub widgets theme sync
     ------------------------------------------------------------------ */
  function syncGitHubTheme(mode) {
    var light = { title: "1f5bff", text: "101116", icon: "1f5bff" };
    var dark = { title: "8fb4ff", text: "eeeef0", icon: "8fb4ff" };
    var c = mode === "dark" ? dark : light;
    var bg = "00000000";
    var user = body.getAttribute("data-gh") || "lloydismael";
    var stats = $("#ghStats"), langs = $("#ghLangs"), chart = $("#ghChart");
    if (stats) stats.src = "https://github-readme-stats.vercel.app/api?username=" + user +
      "&show_icons=true&hide_border=true&count_private=true&bg_color=" + bg + "&title_color=" + c.title +
      "&text_color=" + c.text + "&icon_color=" + c.icon;
    if (langs) langs.src = "https://github-readme-stats.vercel.app/api/top-langs/?username=" + user +
      "&layout=compact&hide_border=true&bg_color=" + bg + "&title_color=" + c.title + "&text_color=" + c.text;
    if (chart && chart.getAttribute("src").indexOf(user) === -1) chart.src = "https://ghchart.rshah.org/216e39/" + user;
  }

  /* ------------------------------------------------------------------
     3. Boot sequence (first visit per session)
     ------------------------------------------------------------------ */
  function runBoot(done) {
    var boot = $("#boot");
    if (!root.classList.contains("is-booting") || !boot) { done(); return; }
    var lines = [
      ["az login --tenant lloydismael", "ok"],
      ["az group show -n portfolio-prod", "ok"],
      ["swa deploy ./public --env production", "ok"],
      ["<b>Lloyd Ismael</b> · control plane ready", ""]
    ];
    var out = $("#bootLines"), bar = $("#bootBar"), i = 0;
    function step() {
      if (i < lines.length) {
        var p = document.createElement("div");
        p.innerHTML = "<span style='color:var(--ink-3)'>$</span> " + lines[i][0] + (lines[i][1] ? " <span class='ok'>✓ " + lines[i][1] + "</span>" : "");
        out.appendChild(p);
        bar.style.transform = "scaleX(" + ((i + 1) / lines.length) + ")";
        i++;
        setTimeout(step, i === lines.length ? 380 : 230);
      } else {
        try { sessionStorage.setItem("booted", "1"); } catch (e) {}
        boot.classList.add("is-leaving");
        root.classList.remove("is-booting");
        done();
        setTimeout(function () { boot.remove(); }, 950);
      }
    }
    setTimeout(step, 150);
    // Any key / click skips the sequence.
    var skip = function () { i = lines.length; };
    window.addEventListener("keydown", skip, { once: true });
    boot.addEventListener("click", skip, { once: true });
  }

  /* ------------------------------------------------------------------
     4. Local clock (Makati / Asia-Manila)
     ------------------------------------------------------------------ */
  function startClock() {
    var els = [$("#localTime"), $("#localTime2")].filter(Boolean);
    if (!els.length) return;
    var fmt;
    try { fmt = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Asia/Manila" }); }
    catch (e) { return; }
    var tick = function () { var t = fmt.format(new Date()); els.forEach(function (el) { el.textContent = t; }); };
    tick();
    setInterval(tick, 15000);
  }

  /* ------------------------------------------------------------------
     5. Text splitting (hero chars, section titles, about scrub words)
     ------------------------------------------------------------------ */
  function splitChars() {
    $$("[data-chars]").forEach(function (el) {
      var text = el.textContent;
      el.textContent = "";
      Array.prototype.forEach.call(text, function (ch, i) {
        var s = document.createElement("span");
        s.className = "ch";
        s.style.setProperty("--ci", i + (el.classList.contains("outline") ? 5 : 0));
        s.textContent = ch;
        el.appendChild(s);
      });
    });
  }
  function splitWords(el) {
    // Wrap each word in .w > span while preserving inline elements like <em>.
    var idx = 0;
    function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var parts = n.textContent.split(/(\s+)/);
          var frag = document.createDocumentFragment();
          parts.forEach(function (p) {
            if (!p) return;
            if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
            var w = document.createElement("span"); w.className = "w";
            var inner = document.createElement("span"); inner.textContent = p; inner.style.setProperty("--wi", idx++);
            w.appendChild(inner); frag.appendChild(w);
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1) {
          walk(n);
        }
      });
    }
    walk(el);
  }
  function splitScrub(el) {
    var words = el.textContent.trim().split(/\s+/);
    el.textContent = "";
    words.forEach(function (w, i) {
      var s = document.createElement("span"); s.className = "sw"; s.textContent = w;
      el.appendChild(s);
      if (i < words.length - 1) el.appendChild(document.createTextNode(" "));
    });
  }

  /* ------------------------------------------------------------------
     6. Reveal on scroll
     ------------------------------------------------------------------ */
  function initReveal() {
    var items = $$("[data-reveal], [data-split]");
    if (reduce || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -6% 0px" });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     7. Custom cursor
     ------------------------------------------------------------------ */
  function initCursor() {
    if (!fine || reduce) return;
    var cur = $(".cursor"); if (!cur) return;
    var dot = $(".cursor-dot", cur), ring = $(".cursor-ring", cur), label = $(".cursor-label", cur);
    root.classList.add("has-cursor");
    var mx = innerWidth / 2, my = innerHeight / 2, rx = mx, ry = my, visible = false;
    document.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse") return;
      mx = e.clientX; my = e.clientY;
      if (!visible) { visible = true; rx = mx; ry = my; cur.classList.remove("is-hidden"); }
      dot.style.transform = "translate3d(" + mx + "px," + my + "px,0)";
    }, { passive: true });
    document.addEventListener("mouseleave", function () { visible = false; cur.classList.add("is-hidden"); });
    document.addEventListener("pointerover", function (e) {
      var t = e.target;
      var lab = t.closest("[data-cursor]");
      var txt = t.closest("input, textarea");
      var hov = t.closest("a, button, summary, [role='option'], .filter, label");
      cur.classList.toggle("is-label", !!lab);
      cur.classList.toggle("is-text", !!txt && !lab);
      cur.classList.toggle("is-hover", !!hov && !lab && !txt);
      if (lab) label.textContent = lab.getAttribute("data-cursor");
    });
    (function loop() {
      rx = lerp(rx, mx, 0.2); ry = lerp(ry, my, 0.2);
      ring.style.transform = "translate3d(" + rx + "px," + ry + "px,0)";
      requestAnimationFrame(loop);
    })();
  }

  /* ------------------------------------------------------------------
     8. Magnetic buttons, 3D tilt, spotlight
     ------------------------------------------------------------------ */
  function initPointerFx() {
    if (!fine) return;
    // Spotlight: write pointer position into --mx/--my on .spot elements.
    document.addEventListener("pointermove", function (e) {
      var el = e.target.closest && e.target.closest(".spot");
      if (!el) return;
      var r = el.getBoundingClientRect();
      el.style.setProperty("--mx", (e.clientX - r.left) + "px");
      el.style.setProperty("--my", (e.clientY - r.top) + "px");
    }, { passive: true });

    if (reduce) return;

    $$("[data-magnetic]").forEach(function (el) {
      var strength = 0.28;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left - r.width / 2) * strength;
        var y = (e.clientY - r.top - r.height / 2) * strength;
        el.style.transform = "translate(" + x + "px," + y + "px)";
      });
      el.addEventListener("pointerleave", function () {
        el.style.transition = "transform .7s cubic-bezier(.16,1,.3,1)";
        el.style.transform = "";
        setTimeout(function () { el.style.transition = ""; }, 700);
      });
    });

    $$("[data-tilt]").forEach(function (el) {
      var max = el.classList.contains("badge") ? 10 : 6;
      el.addEventListener("pointermove", function (e) {
        var r = el.getBoundingClientRect();
        var px = (e.clientX - r.left) / r.width - 0.5;
        var py = (e.clientY - r.top) / r.height - 0.5;
        el.style.transition = "transform .12s linear";
        el.style.transform = "perspective(900px) rotateX(" + (-py * max) + "deg) rotateY(" + (px * max) + "deg)";
      });
      el.addEventListener("pointerleave", function () {
        el.style.transition = "transform .8s cubic-bezier(.16,1,.3,1)";
        el.style.transform = "";
      });
    });
  }

  /* ------------------------------------------------------------------
     9. Hero canvas — interactive cloud topology
     ------------------------------------------------------------------ */
  var canvasFx = null;
  function initCanvas() {
    var cv = $("#heroCanvas"); if (!cv || !cv.getContext) return;
    var ctx = cv.getContext("2d");
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = 0, H = 0, nodes = [], mouse = { x: -9999, y: -9999 }, running = false, inView = true, raf = 0;
    var colNode = "", colLine = "";

    function recolor() {
      var cs = getComputedStyle(root);
      colNode = cs.getPropertyValue("--canvas-node").trim() || "143,180,255";
      colLine = cs.getPropertyValue("--canvas-line").trim() || "91,147,255";
      if (!running) draw();
    }
    function resize() {
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.min(90, Math.round((W * H) / 15000));
      nodes = [];
      for (var i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * W, y: Math.random() * H,
          vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
          r: Math.random() * 1.6 + 0.6, hub: Math.random() < 0.08
        });
      }
      draw();
    }
    function draw() {
      ctx.clearRect(0, 0, W, H);
      var link = Math.min(150, Math.max(100, W / 11));
      for (var i = 0; i < nodes.length; i++) {
        var a = nodes[i];
        for (var j = i + 1; j < nodes.length; j++) {
          var b = nodes[j], dx = a.x - b.x, dy = a.y - b.y, d = dx * dx + dy * dy;
          if (d < link * link) {
            ctx.strokeStyle = "rgba(" + colLine + "," + (0.16 * (1 - Math.sqrt(d) / link)) + ")";
            ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
        var mdx = a.x - mouse.x, mdy = a.y - mouse.y, md = Math.sqrt(mdx * mdx + mdy * mdy);
        if (md < 190) {
          ctx.strokeStyle = "rgba(" + colLine + "," + (0.5 * (1 - md / 190)) + ")";
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(mouse.x, mouse.y); ctx.stroke();
        }
        var glow = md < 190 ? 1 : 0.55;
        ctx.fillStyle = "rgba(" + colNode + "," + (a.hub ? 0.95 : 0.5 * glow + 0.15) + ")";
        ctx.beginPath(); ctx.arc(a.x, a.y, a.hub ? a.r + 1.6 : a.r, 0, Math.PI * 2); ctx.fill();
        if (a.hub) {
          ctx.strokeStyle = "rgba(" + colNode + ",0.25)";
          ctx.beginPath(); ctx.arc(a.x, a.y, a.r + 6, 0, Math.PI * 2); ctx.stroke();
        }
      }
    }
    function step() {
      for (var i = 0; i < nodes.length; i++) {
        var n = nodes[i];
        var dx = mouse.x - n.x, dy = mouse.y - n.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d < 190 && d > 1) { n.vx += (dx / d) * 0.012; n.vy += (dy / d) * 0.012; }
        n.vx *= 0.985; n.vy *= 0.985;
        if (Math.abs(n.vx) < 0.05) n.vx += (Math.random() - 0.5) * 0.04;
        if (Math.abs(n.vy) < 0.05) n.vy += (Math.random() - 0.5) * 0.04;
        n.x += n.vx; n.y += n.vy;
        if (n.x < -20) n.x = W + 20; if (n.x > W + 20) n.x = -20;
        if (n.y < -20) n.y = H + 20; if (n.y > H + 20) n.y = -20;
      }
      draw();
      raf = requestAnimationFrame(step);
    }
    function play() { if (!running && !reduce && inView && !document.hidden) { running = true; raf = requestAnimationFrame(step); } }
    function pause() { running = false; cancelAnimationFrame(raf); }

    recolor(); resize();
    var hero = cv.parentElement;
    hero.addEventListener("pointermove", function (e) {
      var r = cv.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
      if (reduce) draw();
    }, { passive: true });
    hero.addEventListener("pointerleave", function () { mouse.x = mouse.y = -9999; });
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(resize, 150); });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (en) { inView = en[0].isIntersecting; inView ? play() : pause(); }).observe(cv);
    }
    document.addEventListener("visibilitychange", function () { document.hidden ? pause() : play(); });
    play();
    canvasFx = { recolor: recolor };
  }

  /* ------------------------------------------------------------------
     10. Typewriter + stat counters
     ------------------------------------------------------------------ */
  function initTyper() {
    var el = $("#typer"); if (!el) return;
    var words; try { words = JSON.parse(el.getAttribute("data-words")); } catch (e) { return; }
    if (!words || words.length < 2 || reduce) return;
    var wi = 0, ci = words[0].length, del = true;
    function tick() {
      var w = words[wi];
      if (del) {
        ci--; el.textContent = w.slice(0, ci);
        if (ci <= 0) { del = false; wi = (wi + 1) % words.length; }
        setTimeout(tick, 32);
      } else {
        var nw = words[wi]; ci++; el.textContent = nw.slice(0, ci);
        if (ci >= nw.length) { del = true; setTimeout(tick, 2200); } else setTimeout(tick, 60);
      }
    }
    setTimeout(tick, 2600);
  }

  function initCounters() {
    var els = $$("[data-count]"); if (!els.length) return;
    var glyphs = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789/";
    function run(el) {
      var raw = el.getAttribute("data-count");
      var m = raw.match(/^(\d+)(.*)$/);
      var start = performance.now(), dur = 1400;
      if (m && !/\//.test(raw)) {
        var target = parseInt(m[1], 10), suffix = m[2];
        (function f(now) {
          var p = clamp((now - start) / dur, 0, 1), e = 1 - Math.pow(1 - p, 4);
          el.textContent = Math.round(target * e) + suffix;
          if (p < 1) requestAnimationFrame(f);
        })(start);
      } else {
        // Scramble/decode effect for text values like "CSP" or "24/7".
        (function f(now) {
          var p = clamp((now - start) / dur, 0, 1), reveal = Math.floor(p * raw.length);
          var s = "";
          for (var i = 0; i < raw.length; i++) s += i < reveal ? raw[i] : glyphs[Math.floor(Math.random() * glyphs.length)];
          el.textContent = s;
          if (p < 1) requestAnimationFrame(f); else el.textContent = raw;
        })(start);
      }
    }
    if (reduce || !("IntersectionObserver" in window)) return;
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { run(x.target); io.unobserve(x.target); } });
    }, { threshold: 0.6 });
    els.forEach(function (el) { io.observe(el); });
  }

  /* ------------------------------------------------------------------
     11. Navigation: hide-on-scroll, sliding pill, active section, mobile
     ------------------------------------------------------------------ */
  var nav = $("#nav");
  var navLinks = $$(".nav-links a");
  var pill = $(".nav-pill");
  function movePill(a) {
    if (!pill) return;
    if (!a) { pill.style.opacity = "0"; return; }
    pill.style.opacity = "1";
    pill.style.width = a.offsetWidth + "px";
    pill.style.transform = "translate(" + a.offsetLeft + "px,-50%)";
  }
  function activeLink() { return navLinks.filter(function (a) { return a.getAttribute("aria-current") === "true"; })[0]; }
  function initNav() {
    navLinks.forEach(function (a) {
      a.addEventListener("pointerenter", function () { movePill(a); });
      a.addEventListener("focus", function () { movePill(a); });
    });
    var wrap = $(".nav-links");
    if (wrap) wrap.addEventListener("pointerleave", function () { movePill(activeLink()); });

    if ("IntersectionObserver" in window) {
      var ids = navLinks.map(function (a) { return a.getAttribute("href"); });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          var id = "#" + en.target.id;
          navLinks.forEach(function (a) {
            if (a.getAttribute("href") === id) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current");
          });
          movePill(activeLink());
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      ids.forEach(function (id) { var t = $(id); if (t) io.observe(t); });
    }

    // Mobile menu
    var btn = $("#navToggle"), menu = $("#primaryLinks");
    function setMenu(open, restore) {
      if (!btn || !menu) return;
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      nav.classList.toggle("menu-open", open);
      if (open) { menu.hidden = false; void menu.offsetWidth; menu.classList.add("is-open"); body.style.overflow = "hidden"; var f = $("a", menu); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 300); }
      else { menu.classList.remove("is-open"); body.style.overflow = ""; setTimeout(function () { if (!menu.classList.contains("is-open")) menu.hidden = true; }, 700); if (restore) btn.focus(); }
    }
    if (btn) btn.addEventListener("click", function () { setMenu(btn.getAttribute("aria-expanded") !== "true"); });
    if (menu) menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && btn && btn.getAttribute("aria-expanded") === "true") setMenu(false, true); });
    window.addEventListener("resize", function () { if (innerWidth > 1024 && btn && btn.getAttribute("aria-expanded") === "true") setMenu(false); movePill(activeLink()); });
  }

  /* Smooth anchor scrolling */
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]');
    if (!a) return;
    var id = a.getAttribute("href");
    if (id.length < 2) return;
    var el = document.querySelector(id);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    if (history.replaceState) history.replaceState(null, "", id);
    // Pre-select consulting plan in the contact message.
    var plan = a.getAttribute("data-plan"), msg = $("#message");
    if (plan && msg && !msg.value) { msg.value = "Hi Lloyd, I'm interested in the " + plan + " engagement. "; msg.dispatchEvent(new Event("input")); }
  });

  /* ------------------------------------------------------------------
     12. Horizontal pinned projects
     ------------------------------------------------------------------ */
  var hs = { el: $("#hscroll"), track: $("#hTrack"), bar: $("#hBar"), count: $("#hCount"), on: false, dist: 0, top: 0, len: 0 };
  function measureH() {
    if (!hs.el || !hs.track) return;
    var want = !reduce && innerWidth > 1024 && innerHeight > 620;
    hs.el.classList.toggle("is-pinned", want);
    hs.on = want;
    if (!want) { hs.el.style.height = ""; hs.track.style.transform = ""; return; }
    hs.dist = Math.max(0, hs.track.scrollWidth - innerWidth);
    hs.el.style.height = (hs.dist + innerHeight) + "px";
    hs.top = hs.el.getBoundingClientRect().top + scrollY;
    hs.len = $$(".work", hs.track).length;
  }
  function updateH(y) {
    if (!hs.on) return;
    var p = clamp((y - hs.top) / (hs.dist || 1), 0, 1);
    hs.track.style.transform = "translate3d(" + (-p * hs.dist) + "px,0,0)";
    if (hs.bar) hs.bar.style.transform = "scaleX(" + p + ")";
    if (hs.count && hs.len) {
      var n = Math.min(hs.len, Math.floor(p * hs.len) + 1);
      hs.count.textContent = (n < 10 ? "0" : "") + n + " / " + (hs.len < 10 ? "0" : "") + hs.len;
    }
  }
  function initH() {
    if (!hs.el) return;
    measureH();
    var rt; window.addEventListener("resize", function () { clearTimeout(rt); rt = setTimeout(function () { measureH(); onScroll(); }, 120); });
    window.addEventListener("load", function () { measureH(); onScroll(); });
    // Keyboard users: bring a focused card into the visible window.
    hs.track.addEventListener("focusin", function (e) {
      if (!hs.on) return;
      var card = e.target.closest(".work, .work-end"); if (!card) return;
      var target = hs.top + clamp(card.offsetLeft - innerWidth * 0.1, 0, hs.dist);
      window.scrollTo({ top: target, behavior: reduce ? "auto" : "smooth" });
    });
  }

  /* ------------------------------------------------------------------
     13. Marquee with scroll-velocity boost
     ------------------------------------------------------------------ */
  var mq = { rows: [], vel: 0, visible: true };
  function initMarquee() {
    if (reduce) return;
    mq.rows = $$(".marquee-row").map(function (r) {
      return { track: $(".marquee-track", r), dir: parseFloat(r.getAttribute("data-dir")) || 1, x: 0, half: 0 };
    });
    function measure() { mq.rows.forEach(function (r) { r.half = r.track.scrollWidth / 2; if (r.dir < 0) r.x = -r.half; }); }
    measure(); window.addEventListener("load", measure); window.addEventListener("resize", measure);
    var m = $(".marquee");
    if (m && "IntersectionObserver" in window) new IntersectionObserver(function (en) { mq.visible = en[0].isIntersecting; }).observe(m);
    var last = performance.now();
    (function loop(now) {
      var dt = Math.min(64, now - last); last = now;
      if (mq.visible) {
        var speed = 0.045 + Math.min(1.2, Math.abs(mq.vel) * 0.02);
        mq.rows.forEach(function (r) {
          r.x -= r.dir * speed * dt * (mq.vel < 0 ? -1 : 1);
          if (r.x <= -r.half) r.x += r.half;
          if (r.x > 0) r.x -= r.half;
          r.track.style.transform = "translate3d(" + r.x + "px,0,0)";
        });
      }
      mq.vel *= 0.92;
      requestAnimationFrame(loop);
    })(last);
  }

  /* ------------------------------------------------------------------
     14. Scroll-driven loop: progress, nav, scrub words, process rail
     ------------------------------------------------------------------ */
  var scrubWords = [], scrubEl = null, process = $("#process"), processFill = $("#processFill"), steps = $$(".step");
  var bar = $("#scrollBar"), ring = $("#topRing"), fab = $("#fabWrap");
  var lastY = scrollY, ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () {
      ticking = false;
      var y = scrollY, max = document.documentElement.scrollHeight - innerHeight;
      var p = max > 0 ? y / max : 0;
      if (bar) bar.style.transform = "scaleX(" + p + ")";
      if (ring) ring.style.strokeDashoffset = String(138.2 * (1 - p));

      // Nav: compact shadow + hide when scrolling down past the hero.
      var dy = y - lastY;
      mq.vel = clamp(mq.vel + dy * 0.6, -80, 80);
      if (nav) {
        nav.classList.toggle("is-scrolled", y > 20);
        if (!nav.classList.contains("menu-open")) {
          if (dy > 6 && y > innerHeight * 0.6) nav.classList.add("is-hidden");
          else if (dy < -6 || y < 80) nav.classList.remove("is-hidden");
        }
      }
      if (fab) fab.classList.toggle("is-away", p > 0.94);
      lastY = y;

      updateH(y);

      // About: highlight words progressively as the paragraph passes.
      if (scrubEl && scrubWords.length && !reduce) {
        var r = scrubEl.getBoundingClientRect();
        var sp = clamp((innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35), 0, 1);
        var on = Math.round(sp * scrubWords.length);
        for (var i = 0; i < scrubWords.length; i++) scrubWords[i].classList.toggle("on", i < on);
      }

      // Process: draw the rail and light up steps.
      if (process && processFill) {
        var pr = process.getBoundingClientRect();
        var pp = clamp((innerHeight * 0.75 - pr.top) / (pr.height * 0.9), 0, 1);
        processFill.style.transform = "scaleX(" + pp + ")";
        steps.forEach(function (s, i) { s.classList.toggle("is-lit", reduce || pp >= (i / steps.length) + 0.02); });
      }
    });
  }

  /* ------------------------------------------------------------------
     15. Live project previews (mShots + retry → microlink → placeholder)
     ------------------------------------------------------------------ */
  function initPreviews() {
    $$(".preview-img").forEach(function (img) {
      var base = img.getAttribute("data-shot");
      var fallback = img.getAttribute("data-fallback");
      var maxTries = 10;
      var box = img.closest(".preview");
      img.addEventListener("load", function () {
        var tries = parseInt(img.getAttribute("data-tries") || "0", 10);
        // mShots returns a ~400×300 placeholder while it renders; real captures are larger.
        if (img.naturalWidth > 600 || img.naturalHeight > 400) {
          img.classList.add("loaded"); box.classList.remove("loading"); return;
        }
        if (img.src.indexOf("microlink") !== -1) { img.classList.add("loaded"); return; }
        if (tries < maxTries) {
          tries += 1; img.setAttribute("data-tries", String(tries)); box.classList.add("loading");
          setTimeout(function () { img.src = base + "&reload=" + Date.now(); }, 1200 + tries * 600);
        } else {
          img.src = fallback;
        }
      });
      img.addEventListener("error", function () {
        if (img.src.indexOf("microlink") === -1) img.src = fallback;
        else box.classList.add("noshot");
      });
      if (img.complete && img.naturalWidth) img.dispatchEvent(new Event("load"));
    });
  }

  /* ------------------------------------------------------------------
     16. Filters (stack + credentials)
     ------------------------------------------------------------------ */
  function initFilters() {
    $$("[data-filter-for]").forEach(function (group) {
      var grid = document.getElementById(group.getAttribute("data-filter-for"));
      if (!grid) return;
      var btns = $$(".filter", group);
      btns.forEach(function (b) {
        b.addEventListener("click", function () {
          var f = b.getAttribute("data-filter");
          btns.forEach(function (x) { var on = x === b; x.classList.toggle("is-active", on); x.setAttribute("aria-pressed", String(on)); });
          var shown = 0;
          Array.prototype.forEach.call(grid.children, function (item) {
            var match = f === "all" || item.getAttribute("data-cat") === f;
            item.classList.remove("is-filter-enter");
            item.classList.toggle("is-filtered-out", !match);
            if (match) {
              item.classList.add("is-in");
              void item.offsetWidth;
              item.style.setProperty("--fd", (shown++ * 40) + "ms");
              if (!reduce) item.classList.add("is-filter-enter");
            }
          });
          // Feature card only spans 2 columns in the unfiltered credentials view.
          grid.classList.toggle("is-filtered", f !== "all");
        });
      });
    });
  }

  /* ------------------------------------------------------------------
     17. FAQ accordion with height animation
     ------------------------------------------------------------------ */
  function initFaq() {
    $$(".faq-item").forEach(function (d) {
      var sum = $("summary", d), panel = $(".faq-a", d);
      sum.addEventListener("click", function (e) {
        if (reduce || !panel.animate) return;
        e.preventDefault();
        if (d.open) {
          var h = panel.offsetHeight;
          var a = panel.animate([{ height: h + "px", opacity: 1 }, { height: "0px", opacity: 0 }], { duration: 380, easing: "cubic-bezier(.65,0,.35,1)" });
          a.onfinish = function () { d.open = false; };
        } else {
          // Close siblings for a focused reading experience.
          $$(".faq-item[open]").forEach(function (o) { if (o !== d) o.open = false; });
          d.open = true;
          var full = panel.offsetHeight;
          panel.animate([{ height: "0px", opacity: 0 }, { height: full + "px", opacity: 1 }], { duration: 480, easing: "cubic-bezier(.16,1,.3,1)" });
        }
      });
    });
  }

  /* ------------------------------------------------------------------
     18. Toast + copy to clipboard
     ------------------------------------------------------------------ */
  var toastEl = $("#toast"), toastT;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg; toastEl.classList.add("is-on");
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("is-on"); }, 2200);
  }
  function copy(text, btn) {
    var ok = function () {
      toast("Copied " + text);
      if (btn) { btn.classList.add("is-copied"); setTimeout(function () { btn.classList.remove("is-copied"); }, 1400); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, function () { fallbackCopy(text); ok(); });
    else { fallbackCopy(text); ok(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch (e) {} ta.remove();
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-copy]");
    if (b) { e.preventDefault(); copy(b.getAttribute("data-copy"), b); }
  });

  /* ------------------------------------------------------------------
     19. Command palette (Ctrl/⌘ K, "/")
     ------------------------------------------------------------------ */
  function initPalette() {
    var pal = $("#palette"), input = $("#paletteInput"), list = $("#paletteList"), empty = $("#paletteEmpty");
    var openBtn = $("#cmdOpen"), keyLbl = $("#cmdKey");
    if (!pal || !input || !list) return;
    if (/Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent) && keyLbl) keyLbl.textContent = "⌘ K";
    var opts = $$('[role="option"]', list), groups = $$(".pl-group", list), sel = -1, lastFocus = null;
    opts.forEach(function (o, i) { o.id = "pl-opt-" + i; });

    function visible() { return opts.filter(function (o) { return !o.hidden; }); }
    function select(i) {
      var v = visible(); if (!v.length) { sel = -1; input.removeAttribute("aria-activedescendant"); return; }
      sel = (i + v.length) % v.length;
      opts.forEach(function (o) { o.setAttribute("aria-selected", "false"); });
      v[sel].setAttribute("aria-selected", "true");
      input.setAttribute("aria-activedescendant", v[sel].id);
      v[sel].scrollIntoView({ block: "nearest" });
    }
    function filter() {
      var q = input.value.trim().toLowerCase();
      opts.forEach(function (o) {
        var hay = (o.textContent + " " + (o.getAttribute("data-k") || "")).toLowerCase();
        o.hidden = q && q.split(/\s+/).some(function (t) { return hay.indexOf(t) === -1; });
      });
      groups.forEach(function (g) {
        var n = g.nextElementSibling, any = false;
        while (n && !n.classList.contains("pl-group")) { if (!n.hidden) any = true; n = n.nextElementSibling; }
        g.hidden = !any;
      });
      if (empty) empty.hidden = visible().length > 0;
      select(0);
    }
    function open() {
      lastFocus = document.activeElement;
      pal.hidden = false; input.value = ""; filter();
      body.style.overflow = "hidden";
      setTimeout(function () { input.focus(); }, 20);
    }
    function close() {
      pal.hidden = true; body.style.overflow = "";
      if (lastFocus && lastFocus.focus) lastFocus.focus();
    }
    function run(o) {
      if (!o) return;
      var href = o.getAttribute("data-href"), url = o.getAttribute("data-url"), act = o.getAttribute("data-action");
      close();
      if (href) { var t = $(href); if (t) t.scrollIntoView({ behavior: reduce ? "auto" : "smooth" }); }
      else if (url) { if (url.indexOf("mailto:") === 0) location.href = url; else window.open(url, "_blank", "noopener"); }
      else if (act === "theme") toggleTheme();
      else if (act === "copy-email") copy(body.getAttribute("data-email"));
      track("select_content", { content_type: "palette", item_id: o.textContent.trim() });
    }

    if (openBtn) openBtn.addEventListener("click", open);
    input.addEventListener("input", filter);
    input.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); select(sel + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); select(sel - 1); }
      else if (e.key === "Enter") { e.preventDefault(); run(visible()[sel]); }
      else if (e.key === "Tab") { e.preventDefault(); }
    });
    list.addEventListener("click", function (e) { var o = e.target.closest('[role="option"]'); if (o) run(o); });
    list.addEventListener("pointermove", function (e) {
      var o = e.target.closest('[role="option"]'); if (!o) return;
      var v = visible(), i = v.indexOf(o); if (i !== sel) select(i);
    });
    pal.addEventListener("click", function (e) { if (e.target.hasAttribute("data-close")) close(); });
    document.addEventListener("keydown", function (e) {
      var typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "");
      if ((e.key === "k" || e.key === "K") && (e.ctrlKey || e.metaKey)) { e.preventDefault(); pal.hidden ? open() : close(); }
      else if (e.key === "/" && !typing && pal.hidden) { e.preventDefault(); open(); }
      else if (e.key === "Escape" && !pal.hidden) { close(); }
      else if ((e.key === "t" || e.key === "T") && !typing && pal.hidden && !e.ctrlKey && !e.metaKey && !e.altKey) { toggleTheme(); }
    });
  }

  /* ------------------------------------------------------------------
     20. Floating contact button
     ------------------------------------------------------------------ */
  function initFab() {
    var wrap = $("#fabWrap"), btn = $("#fabBtn"), menu = $("#fabMenu");
    if (!wrap || !btn || !menu) return;
    function set(open, restore) {
      wrap.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", String(open));
      btn.setAttribute("aria-label", open ? "Close contact options" : "Open contact options");
      menu.hidden = !open;
      if (!open && restore) btn.focus();
    }
    btn.addEventListener("click", function () { set(btn.getAttribute("aria-expanded") !== "true"); });
    document.addEventListener("click", function (e) { if (!e.target.closest("#fabWrap")) set(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") set(false, true); });
  }

  /* ------------------------------------------------------------------
     21. Contact form
     ------------------------------------------------------------------ */
  function initForm() {
    var form = $("#contactForm"); if (!form) return;
    var msg = $("#message"), count = $("#msgCount"), status = $("#formStatus"), btn = $("#submitBtn"), label = $(".submit-text", btn);
    if (msg && count) msg.addEventListener("input", function () { count.textContent = msg.value.length + " / 5000"; });
    $$(".field input, .field textarea", form).forEach(function (f) {
      f.addEventListener("input", function () { f.parentElement.classList.remove("is-invalid"); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var bad = $$(".field input, .field textarea", form).filter(function (f) { return !f.checkValidity(); });
      bad.forEach(function (f) { f.parentElement.classList.add("is-invalid"); });
      if (bad.length) { status.textContent = "Please add your name, a valid email and a short message."; bad[0].focus(); return; }

      var data = {}; new FormData(form).forEach(function (v, k) { data[k] = v; });
      status.textContent = "Sending…"; btn.classList.add("is-sending"); label.textContent = "Sending…";
      fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) })
        .then(function (res) { if (!res.ok) throw new Error("bad"); return res; })
        .then(function () {
          btn.classList.remove("is-sending"); btn.classList.add("is-sent"); label.textContent = "Message sent";
          status.textContent = "Thanks — I will reply with next steps within one business day.";
          form.reset(); if (count) count.textContent = "0 / 5000";
          track("generate_lead", { method: "contact_form" }); track("form_submit", { form_id: "contact" });
          setTimeout(function () { btn.classList.remove("is-sent"); label.textContent = "Send message"; }, 4000);
        })
        .catch(function () {
          // Local preview / API unavailable → open the visitor's mail client instead.
          btn.classList.remove("is-sending"); label.textContent = "Send message";
          var email = body.getAttribute("data-email");
          var subject = encodeURIComponent("Portfolio enquiry from " + (data.name || "website"));
          var text = encodeURIComponent((data.message || "") + "\n\nFrom: " + (data.name || "") + " (" + (data.email || "") + ")");
          window.location.href = "mailto:" + email + "?subject=" + subject + "&body=" + text;
          status.textContent = "Opening your email app so you can send the same note…";
          track("form_submit", { form_id: "contact", method: "mailto_fallback" });
        });
    });
  }

  /* ------------------------------------------------------------------
     22. Analytics (no-op unless gtag exists)
     ------------------------------------------------------------------ */
  function track(name, params) { if (typeof window.gtag === "function") window.gtag("event", name, params || {}); }
  document.addEventListener("click", function (e) {
    var cta = e.target.closest("[data-cta]");
    if (cta) track("select_content", { content_type: "cta", item_id: cta.getAttribute("data-cta") });
    var project = e.target.closest("a.work");
    if (project) track("click", { event_category: "outbound", event_label: project.href, outbound: true });
  });

  /* ------------------------------------------------------------------
     Boot it all up
     ------------------------------------------------------------------ */
  setTheme(currentTheme(), false);
  var themeBtn = $("#themeToggle");
  if (themeBtn) themeBtn.addEventListener("click", toggleTheme);
  // Follow OS theme changes when the visitor hasn't chosen explicitly.
  window.matchMedia("(prefers-color-scheme: light)").addEventListener("change", function (e) {
    var stored = null; try { stored = localStorage.getItem("theme"); } catch (x) {}
    if (!stored) setTheme(e.matches ? "light" : "dark", false);
  });

  splitChars();
  $$("[data-split]").forEach(splitWords);
  scrubEl = $("[data-scrub]");
  if (scrubEl && !reduce) { splitScrub(scrubEl); scrubWords = $$(".sw", scrubEl); }

  startClock();
  initNav();
  initPreviews();
  initFilters();
  initFaq();
  initPalette();
  initFab();
  initForm();
  initPointerFx();
  initCursor();
  initCanvas();
  initH();
  initMarquee();
  initCounters();

  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Terminal "typed" command in the GitHub card
  var tt = $(".term-type");
  if (tt) {
    var cmd = tt.getAttribute("data-type") || "";
    if (reduce || !("IntersectionObserver" in window)) tt.textContent = cmd;
    else new IntersectionObserver(function (en, ob) {
      if (!en[0].isIntersecting) return; ob.disconnect();
      var i = 0; (function t() { tt.textContent = cmd.slice(0, ++i); if (i < cmd.length) setTimeout(t, 28); })();
    }, { threshold: 0.6 }).observe(tt);
  }

  runBoot(function () {
    requestAnimationFrame(function () {
      root.classList.add("is-ready");
      initReveal();
      initTyper();
      measureH(); onScroll();
    });
  });
})();
