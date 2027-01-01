/* =====================================================================
   CHANGELOG
   No site: o botao Changelog do historico abre a versao numa mini-tela
   (<dialog id="clm">), com o conteudo de changelog/<versao>.html.
   Na pagina da versao (link direto): idioma, indice e visualizador.
   As paginas saem de ferramentas/changelog.py.
   ===================================================================== */
(function () {
  "use strict";
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;

  /* visualizador das imagens; devolve { open(), close() } */
  function viewer(lb, figs) {
    var img = $("img", lb), cap = $("figcaption", lb), cur = 0, from = null, tx = 0;
    function show(i) {
      cur = (i + figs.length) % figs.length;
      var src = $("img", figs[cur]);
      img.src = src.currentSrc || src.src;
      img.alt = src.alt;
      cap.innerHTML = $("figcaption", figs[cur]).innerHTML;
    }
    function close() { lb.hidden = true; if (from) from.focus(); }
    figs.forEach(function (f, i) {
      var b = $("button", f);
      b.addEventListener("click", function () { from = b; show(i); lb.hidden = false; $(".lightbox__close", lb).focus(); });
    });
    $(".lightbox__close", lb).onclick = close;
    $(".prev", lb).onclick = function () { show(cur - 1); };
    $(".next", lb).onclick = function () { show(cur + 1); };
    lb.onclick = function (e) { if (e.target === lb) close(); };
    lb.ontouchstart = function (e) { tx = e.touches[0].clientX; };
    lb.ontouchend = function (e) { var d = e.changedTouches[0].clientX - tx; if (Math.abs(d) > 50) show(cur + (d < 0 ? 1 : -1)); };
    return {
      close: close,
      key: function (e) {
        if (lb.hidden) return false;
        if (e.key === "ArrowLeft") show(cur - 1);
        if (e.key === "ArrowRight") show(cur + 1);
        return true;
      }
    };
  }

  /* -------------------------------------------------- pagina de uma versao */
  if (document.body.classList.contains("cl")) {
    var btn = $("#lang");
    btn.textContent = root.lang === "en" ? "PT" : "EN";
    btn.addEventListener("click", function () {
      var l = root.lang === "en" ? "pt" : "en";
      root.lang = l === "en" ? "en" : "pt-BR";
      btn.textContent = l === "en" ? "PT" : "EN";
      try { localStorage.setItem("elementais.lang", l); } catch (e) {}
    });
    var links = {};
    $$(".cl-indice a").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    if ("IntersectionObserver" in window) {
      var so = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) Object.keys(links).forEach(function (k) { links[k].classList.toggle("is-active", k === e.target.id); });
        });
      }, { rootMargin: "-20% 0px -70% 0px" });
      Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) so.observe(s); });
    }
    var figs = $$(".cl-fig");
    if (figs.length) {
      var pv = viewer($("#lightbox"), figs);
      document.addEventListener("keydown", function (e) { if (pv.key(e) && e.key === "Escape") pv.close(); });
    }
    return;
  }

  /* -------------------------------------------------- mini-tela no site */
  var dlg = $("#clm"), list = window.CHANGELOGS || {};
  if (!dlg || !dlg.showModal || !window.fetch || !window.DOMParser) return;   // sem isso, o botao abre a pagina da versao
  var body = $(".clm__corpo", dlg), head = $("#clm-titulo"), zoom = null, asked = "", opener = null, cache = {};
  var TAG = "#changelog-";

  function load(v) {
    if (!cache[v]) cache[v] = fetch(list[v], { cache: "no-cache" }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    });
    return cache[v].catch(function (e) { delete cache[v]; throw e; });
  }
  // pagina feita antes da Release: a data e as plataformas vem dela (main.js, relInfo)
  function complete(v, doc) {
    var k = $(".kicker", doc), chips = $(".cl-chips", doc), info = window.relInfo && window.relInfo(v);
    if (!info || !k || $("[data-l]", k)) return;
    var o = { day: "numeric", month: "long", year: "numeric", timeZone: "America/Sao_Paulo" };
    k.appendChild(doc.createTextNode(" \u00b7 "));
    [["pt", "pt-BR"], ["en", "en-US"]].forEach(function (l) {
      var s = doc.createElement("span");
      s.setAttribute("data-l", l[0]);
      s.textContent = new Date(info.date).toLocaleDateString(l[1], o);
      k.appendChild(s);
    });
    if (chips) info.plats.slice().reverse().forEach(function (p) {
      var c = doc.createElement("span");
      c.className = "chip";
      c.textContent = p;
      chips.insertBefore(c, chips.firstChild);
    });
  }
  function fill(v, html) {
    var doc = new DOMParser().parseFromString(html, "text/html");
    // a pagina fica uma pasta abaixo do site
    $$("[src], [srcset]", doc).forEach(function (el) {
      ["src", "srcset"].forEach(function (k) { if (el.hasAttribute(k)) el.setAttribute(k, el.getAttribute(k).replace(/^\.\.\//, "")); });
    });
    complete(v, doc);
    head.innerHTML = $("h1", doc).innerHTML;
    body.textContent = "";
    $$(".cl-hero .wrap > *", doc).forEach(function (el) { if (el.tagName !== "H1") body.appendChild(document.adoptNode(el)); });
    var c = $(".cl-corpo", doc), secs = {};
    $$("section[id]", c).forEach(function (s) { secs[s.id] = s; s.removeAttribute("id"); });   // o site ja usa ids como #online
    $$(".cl-indice a", c).forEach(function (a) {
      var s = secs[a.getAttribute("href").slice(1)];
      a.addEventListener("click", function (e) {
        e.preventDefault();
        body.scrollTo({ top: s.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop - 18, behavior: "smooth" });
      });
    });
    body.appendChild(document.adoptNode(c));
    body.scrollTop = 0;
    var figs = $$(".cl-fig", body);
    zoom = figs.length ? viewer($(".lightbox", dlg), figs) : null;
  }
  function open(v, push) {
    if (!list[v]) return;
    asked = v;
    head.textContent = v;
    body.innerHTML = '<p class="clm__msg"><span data-l="pt">Carregando…</span><span data-l="en">Loading…</span></p>';
    if (!dlg.open) dlg.showModal();
    body.focus();
    root.style.overflow = "hidden";
    if (push) history.pushState({ changelog: v }, "", TAG + v);
    load(v).then(function (h) { if (asked === v && dlg.open) fill(v, h); }).catch(function () { location.href = list[v]; });
  }
  function shut() {
    $(".lightbox", dlg).hidden = true;
    if (dlg.open) dlg.close();
    root.style.overflow = "";
    if (opener && document.contains(opener)) opener.focus();
  }
  // o botao Voltar do celular tambem fecha a mini-tela
  function leave() {
    if (history.state && history.state.changelog) history.back();
    else { history.replaceState(null, "", location.pathname + location.search + "#baixar"); shut(); }
  }
  function fromHash() {
    var v = location.hash.indexOf(TAG) === 0 ? decodeURIComponent(location.hash.slice(TAG.length)) : "";
    if (v && list[v]) { if (!dlg.open || asked !== v) open(v, false); } else if (dlg.open) shut();
  }
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a.hist__log");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    var v = Object.keys(list).filter(function (k) { return list[k] === a.getAttribute("href"); })[0];
    if (!v) return;
    e.preventDefault();
    opener = a;
    open(v, true);
  });
  $(".clm__x", dlg).addEventListener("click", leave);
  dlg.addEventListener("click", function (e) { if (e.target === dlg) leave(); });   // fora do card
  dlg.addEventListener("cancel", function (e) {                                      // Esc: primeiro a imagem, depois o card
    e.preventDefault();
    if (!$(".lightbox", dlg).hidden) zoom.close(); else leave();
  });
  dlg.addEventListener("keydown", function (e) { if (zoom) zoom.key(e); });
  window.addEventListener("popstate", fromHash);
  fromHash();
})();
