/* =====================================================================
   ELEMENTAIS: ERDDRAN — comportamento do site (sem bibliotecas)
   ===================================================================== */
(function () {
  "use strict";
  var CFG = window.ELEMENTAIS || {};
  var I18N = window.I18N || { pt: {}, en: {} };
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* ------------------------------------------------------------ idioma */
  // o portugues vem do proprio HTML: guarda antes de trocar
  $$("[data-i18n]").forEach(function (el) {
    var k = el.getAttribute("data-i18n");
    if (!(k in I18N.pt)) I18N.pt[k] = el.textContent.trim();
  });
  var lang = "pt";
  function T(k) { return (I18N[lang] && I18N[lang][k]) || I18N.pt[k] || k; }
  function setLang(l) {
    lang = I18N[l] ? l : "pt";
    document.documentElement.lang = lang === "pt" ? "pt-BR" : "en";
    $$("[data-i18n]").forEach(function (el) { el.textContent = T(el.getAttribute("data-i18n")); });
    $("#lang").textContent = T("lang.other");
    $$("[data-req]").forEach(function (el) {
      var d = CFG.downloads && CFG.downloads[el.getAttribute("data-req")];
      if (d && d.requisitos) el.textContent = d.requisitos[lang] || d.requisitos.pt;
    });
    if (CFG.data) {
      var p = CFG.data.split("-");
      var dt = new Date(+p[0], +p[1] - 1, +p[2]);
      $("#dl-date").textContent = dt.toLocaleDateString(T("date.locale"), { day: "numeric", month: "long", year: "numeric" });
    }
    refreshDownloads();
    galRefresh();
    try { localStorage.setItem("elementais.lang", lang); } catch (e) {}
  }
  $("#lang").addEventListener("click", function () { setLang(lang === "pt" ? "en" : "pt"); });

  /* ------------------------------------------------------------ versao, ano, links */
  var v = CFG.versao || "0.1";
  $("#hero-version").textContent = "v" + v;
  $("#dl-version").textContent = v;
  $("#year").textContent = new Date().getFullYear();
  if (CFG.github) { var gh = $("#github-link"); gh.href = CFG.github; gh.hidden = false; gh.target = "_blank"; gh.rel = "noopener"; }
  if (CFG.trailer) {
    var tr = $("#trailer");
    tr.hidden = false;
    var f = document.createElement("iframe");
    f.src = "https://www.youtube-nocookie.com/embed/" + encodeURIComponent(CFG.trailer) + "?rel=0";
    f.title = "Trailer";
    f.allow = "accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen";
    f.loading = "lazy";
    $(".trailer__frame", tr).appendChild(f);
  }

  /* ------------------------------------------------------------ downloads */
  var dlState = {};   // plataforma -> { ok, href, size }
  function fmtSize(b) {
    if (!b) return "";
    var mb = b / 1048576;
    return mb >= 1 ? (mb >= 100 ? Math.round(mb) : mb.toFixed(1)) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
  }
  function refreshDownloads() {
    $$("[data-dl]").forEach(function (a) {
      var s = dlState[a.getAttribute("data-dl")];
      var label = $("[data-i18n]", a), size = $(".dl-size", a);
      if (s && s.ok) {
        a.classList.remove("is-off");
        a.href = s.href;
        a.removeAttribute("aria-disabled");
        if (!/^https?:/i.test(s.href)) a.setAttribute("download", ""); else a.removeAttribute("download");
        label.textContent = T("dl.get");
        size.textContent = s.size ? "· " + s.size : "";
      } else {
        a.classList.add("is-off");
        a.removeAttribute("href");
        a.setAttribute("aria-disabled", "true");
        label.textContent = T("dl.soon");
        size.textContent = "";
      }
    });
  }
  function checkDownloads() {
    var dls = CFG.downloads || {};
    Object.keys(dls).forEach(function (k) {
      var d = dls[k];
      if (d.link) { dlState[k] = { ok: true, href: d.link, size: d.tamanho || "" }; refreshDownloads(); return; }
      dlState[k] = { ok: false };
      if (!d.arquivo || !/^https?:/.test(location.protocol)) return;
      fetch(d.arquivo, { method: "HEAD", cache: "no-store" }).then(function (r) {
        if (!r.ok) return;
        var len = +r.headers.get("content-length");
        dlState[k] = { ok: true, href: d.arquivo, size: d.tamanho || fmtSize(len) };
        refreshDownloads();
      }).catch(function () {});
    });
  }

  /* ------------------------------------------------------------ navegacao */
  var nav = $("#nav"), burger = $("#burger"), lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("is-solid", y > 40);
    var hide = y > window.innerHeight * 0.9 && y > lastY + 4 && !nav.classList.contains("is-open");
    if (hide) nav.classList.add("is-hidden"); else if (y < lastY - 4 || y < 80) nav.classList.remove("is-hidden");
    lastY = y;
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  burger.addEventListener("click", function () {
    var open = nav.classList.toggle("is-open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
  });
  $$("#menu a").forEach(function (a) {
    a.addEventListener("click", function () { nav.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); });
  });
  // link da secao atual
  if ("IntersectionObserver" in window) {
    var links = {};
    $$("#menu a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    var so = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        $$("#menu a").forEach(function (a) { a.classList.remove("is-active"); });
        if (links[e.target.id]) links[e.target.id].classList.add("is-active");
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });

    /* -------------------------------------------------------- revelar ao rolar */
    var ro = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("is-in"); ro.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    $$(".reveal").forEach(function (el) { ro.observe(el); });
  } else {
    $$(".reveal").forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ------------------------------------------------------------ parallax dos fundos */
  var bgs = $$(".char__bg, .download__bg");
  if (!reduce && bgs.length) {
    var ticking = false;
    var para = function () {
      ticking = false;
      var vh = window.innerHeight;
      bgs.forEach(function (b) {
        var r = b.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > vh) return;
        var t = (r.top + r.height / 2 - vh / 2) / vh;      // -1..1
        b.style.transform = "translate3d(0," + (t * -60).toFixed(1) + "px,0)";
      });
    };
    window.addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(para); } }, { passive: true });
    para();
  }

  /* ------------------------------------------------------------ trilho das areas */
  var rail = $("#rail");
  $$("[data-rail]").forEach(function (b) {
    b.addEventListener("click", function () {
      var card = $(".area", rail);
      var step = card ? card.getBoundingClientRect().width + 20 : 300;
      rail.scrollBy({ left: step * +b.getAttribute("data-rail"), behavior: reduce ? "auto" : "smooth" });
    });
  });

  /* ------------------------------------------------------------ galeria: palco + miniaturas */
  var thumbs = $$("#thumbs .thumb"), strip = $("#thumbs"), stage = $("#stage");
  var layers = $$(".stage__img", stage), info = $(".stage__info", stage), bar = $(".stage__bar span", stage);
  var playBtn = $("#g-play"), cur = 0, swapT = 0;
  var DUR = 6500, elapsed = 0, lastT = 0, userPaused = reduce, hover = false, visible = false, lbOpen = false;
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function key(i) { return thumbs[i].getAttribute("data-key"); }
  function setInfo(i) {
    var k = key(i);
    var area = T("gal." + k + ".a"), title = T("gal." + k + ".t");
    // a area ja e o nome da sala: mostra a fortaleza no lugar (sem repetir)
    $("#g-area").textContent = area.toLowerCase() === title.toLowerCase() ? T("gal.where") : area;
    $("#g-title").textContent = T("gal." + k + ".t");
    $("#g-desc").textContent = T("gal." + k + ".d");
    $("#g-cur").textContent = pad(i + 1);
    layers.forEach(function (l) { if (l.classList.contains("is-on")) l.alt = T("gal." + k + ".t"); });
  }
  function galRefresh() {
    if (!thumbs.length) return;
    setInfo(cur);
    thumbs.forEach(function (t, i) { t.setAttribute("aria-label", T("gal." + key(i) + ".t")); });
    $("[data-i18n]", playBtn).textContent = T(userPaused ? "gal.play" : "gal.pause");
  }
  function go(i, fromUser) {
    i = (i + thumbs.length) % thumbs.length;
    elapsed = 0;
    if (i === cur && !fromUser) return;
    var on = layers[0].classList.contains("is-on") ? layers[0] : layers[1];
    var off = on === layers[0] ? layers[1] : layers[0];
    var src = thumbs[i].getAttribute("data-full");
    cur = i;
    var swap = function () {
      if (cur !== i) return;
      off.classList.add("is-on"); off.removeAttribute("aria-hidden");
      on.classList.remove("is-on"); on.setAttribute("aria-hidden", "true");
    };
    if (on.getAttribute("src") !== src) {
      off.onload = swap;
      off.src = src;
      if (off.complete && off.naturalWidth) swap();
    }
    info.classList.add("is-swap");
    clearTimeout(swapT);
    swapT = setTimeout(function () { setInfo(i); info.classList.remove("is-swap"); }, 260);
    thumbs.forEach(function (t, k) {
      t.classList.toggle("is-on", k === i);
      t.setAttribute("aria-selected", k === i ? "true" : "false");
      t.tabIndex = k === i ? 0 : -1;
    });
    // mantem a miniatura visivel rolando so a fileira (sem mexer na pagina)
    var t = thumbs[i], sl = strip.scrollLeft, w = strip.clientWidth;
    var left = t.offsetLeft - strip.offsetLeft, right = left + t.offsetWidth;
    if (left < sl + 40 || right > sl + w - 40) strip.scrollTo({ left: left - (w - t.offsetWidth) / 2, behavior: reduce ? "auto" : "smooth" });
    new Image().src = thumbs[(i + 1) % thumbs.length].getAttribute("data-full");   // ja carrega a proxima
  }
  if (thumbs.length) {
    $("#g-total").textContent = pad(thumbs.length);
    thumbs.forEach(function (t, i) { t.addEventListener("click", function () { go(i, true); }); });
    strip.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault(); go(cur + (e.key === "ArrowRight" ? 1 : -1), true); thumbs[cur].focus();
      }
    });
    $(".stage__nav.prev", stage).addEventListener("click", function () { go(cur - 1, true); });
    $(".stage__nav.next", stage).addEventListener("click", function () { go(cur + 1, true); });
    $(".stage__frame", stage).addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") go(cur + 1, true); else if (e.key === "ArrowLeft") go(cur - 1, true);
    });
    playBtn.addEventListener("click", function () {
      userPaused = !userPaused; elapsed = 0;
      playBtn.setAttribute("aria-pressed", userPaused ? "false" : "true");
      galRefresh();
    });
    var frame = $(".stage__frame", stage);
    frame.addEventListener("mouseenter", function () { hover = true; });
    frame.addEventListener("mouseleave", function () { hover = false; });
    // arrastar para os lados (dedo ou mouse) troca a imagem
    var px = null, py = 0;
    frame.addEventListener("pointerdown", function (e) { if (e.target.closest("button")) return; px = e.clientX; py = e.clientY; });
    frame.addEventListener("pointerup", function (e) {
      if (px === null) return;
      var dx = e.clientX - px, dy = e.clientY - py; px = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1), true);
      else if (Math.abs(dx) < 6 && Math.abs(dy) < 6) openLb(cur);      // toque/clique simples = tela cheia
    });
    frame.addEventListener("pointercancel", function () { px = null; });
    $(".stage__zoom", stage).addEventListener("click", function () { openLb(cur); });
    if ("IntersectionObserver" in window)
      new IntersectionObserver(function (es) { visible = es[0].isIntersecting; }, { threshold: 0.35 }).observe(frame);
    else visible = true;
    var loop = function (now) {
      var dt = lastT ? now - lastT : 0; lastT = now;
      var running = !userPaused && !hover && visible && !lbOpen && !document.hidden;
      if (running) { elapsed += dt; if (elapsed >= DUR) go(cur + 1, false); }
      bar.style.width = (userPaused ? 0 : Math.min(100, elapsed / DUR * 100)).toFixed(2) + "%";
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
    playBtn.setAttribute("aria-pressed", userPaused ? "false" : "true");
    go(0, true);
  }

  /* ------------------------------------------------------------ visualizador em tela cheia */
  var lb = $("#lightbox"), lbImg = $("img", lb), lbCur = 0;
  function show(i) {
    lbCur = (i + thumbs.length) % thumbs.length;
    lbImg.src = thumbs[lbCur].getAttribute("data-full");
    lbImg.alt = T("gal." + key(lbCur) + ".t");
  }
  function openLb(i) { show(i); lbOpen = true; lb.hidden = false; document.body.style.overflow = "hidden"; $(".lightbox__close", lb).focus(); }
  function closeLb() { lb.hidden = true; lbOpen = false; document.body.style.overflow = ""; if (lbCur !== cur) go(lbCur, true); $(".stage__zoom", stage).focus(); }
  $(".lightbox__close", lb).addEventListener("click", closeLb);
  $(".lightbox__nav.prev", lb).addEventListener("click", function () { show(lbCur - 1); });
  $(".lightbox__nav.next", lb).addEventListener("click", function () { show(lbCur + 1); });
  lb.addEventListener("click", function (e) { if (e.target === lb) closeLb(); });
  document.addEventListener("keydown", function (e) {
    if (lb.hidden) return;
    if (e.key === "Escape") closeLb();
    else if (e.key === "ArrowLeft") show(lbCur - 1);
    else if (e.key === "ArrowRight") show(lbCur + 1);
  });
  var tx = null;
  lb.addEventListener("touchstart", function (e) { tx = e.touches[0].clientX; }, { passive: true });
  lb.addEventListener("touchend", function (e) {
    if (tx === null) return;
    var dx = e.changedTouches[0].clientX - tx; tx = null;
    if (Math.abs(dx) > 50) show(lbCur + (dx < 0 ? 1 : -1));
  });

  /* ------------------------------------------------------------ brasas no heroi (luz de tocha) */
  var cv = $("#embers");
  if (cv && !reduce) {
    var ctx = cv.getContext("2d"), parts = [], W = 0, H = 0, running = true, dpr = 1;
    var resize = function () {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(90, W / 18));
      while (parts.length < n) parts.push(spawn(true));
      parts.length = n;
    };
    var spawn = function (any) {
      return {
        x: Math.random() * W, y: any ? Math.random() * H : H + 10,
        s: Math.random() < 0.8 ? 2 : 4,                    // quadradinhos de pixel
        vy: 18 + Math.random() * 40, vx: -8 + Math.random() * 16,
        w: Math.random() * 6.28, life: 0.5 + Math.random() * 0.5,
        c: Math.random() < 0.7 ? "255,140,60" : "255,210,120"
      };
    };
    var last = performance.now();
    var tick = function (now) {
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (running) {
        ctx.clearRect(0, 0, W, H);
        parts.forEach(function (p, i) {
          p.w += dt * 2; p.y -= p.vy * dt; p.x += (p.vx + Math.sin(p.w) * 10) * dt;
          var a = Math.max(0, Math.min(1, p.y / H)) * p.life;
          if (p.y < -10) { parts[i] = spawn(false); return; }
          ctx.fillStyle = "rgba(" + p.c + "," + a.toFixed(3) + ")";
          ctx.fillRect(Math.round(p.x), Math.round(p.y), p.s, p.s);
        });
      }
      requestAnimationFrame(tick);
    };
    window.addEventListener("resize", resize);
    resize();
    if ("IntersectionObserver" in window)
      new IntersectionObserver(function (es) { running = es[0].isIntersecting; }).observe(cv);
    requestAnimationFrame(tick);
  }

  /* ------------------------------------------------------------ inicio */
  var saved = null;
  try { saved = localStorage.getItem("elementais.lang"); } catch (e) {}
  var nl = (navigator.language || "pt").toLowerCase();
  checkDownloads();
  setLang(saved || (nl.indexOf("pt") === 0 ? "pt" : "en"));
})();
