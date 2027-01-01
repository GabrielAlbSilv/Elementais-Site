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
    refreshDownloads();
    galRefresh();
    try { localStorage.setItem("elementais.lang", lang); } catch (e) {}
  }
  $("#lang").addEventListener("click", function () { setLang(lang === "pt" ? "en" : "pt"); });

  /* ------------------------------------------------------------ versao, ano, links */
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
  // Fonte principal: a release mais recente do GitHub (CFG.releases.repo), lida pela API publica. Cada plataforma
  // procura o arquivo pelo nome (downloads.<plataforma>.padrao); se a ultima release nao tiver o arquivo daquela
  // plataforma, oferece a release anterior que tiver. Sem rede/API: volta para versao/data/link/arquivo do config.js.
  var dlState = {};   // plataforma -> { ok, href, size, ver, date, older }
  var REL = null;     // { ver, date, latest (objeto da API), list }
  function fmtSize(b) {
    if (!b) return "";
    var mb = b / 1048576;
    var n = function (x, d) { return x.toLocaleString(T("date.locale"), { maximumFractionDigits: d }); };
    return mb >= 1 ? n(mb, mb >= 100 ? 0 : 1) + " MB" : Math.max(1, Math.round(b / 1024)) + " KB";
  }
  function fmtDate(d, time) {
    if (!d || isNaN(d)) return "";
    var o = { day: "numeric", month: "long", year: "numeric" };
    if (time) { o.hour = "2-digit"; o.minute = "2-digit"; }
    return d.toLocaleString(T("date.locale"), o);
  }
  function verOf(tag) { return String(tag || "").replace(/^mp-?/i, "").replace(/^v\.?/i, ""); }   // "v0.4", "v.0.3.18", "mp-v0.4" -> "0.4..."
  function fill(k, map) { return T(k).replace(/\{(\w+)\}/g, function (m, n) { return map[n] != null ? map[n] : m; }); }
  function cfgDate() {
    if (!CFG.data) return null;
    var p = CFG.data.split("-");
    return new Date(+p[0], +p[1] - 1, +p[2]);
  }
  // downloads de uma plataforma em todas as releases, menos os de antes de o contador comecar (config.js, "contador")
  function countOf(k) {
    return REL.list.reduce(function (n, r) {
      var a = assetFor(r, k), old = ((CFG.contador || {})[r.tag_name] || {})[k] || 0;
      return n + (a ? Math.max(0, (a.download_count || 0) - old) : 0);
    }, 0);
  }
  function refreshDownloads() {
    var ver = REL ? REL.ver : (CFG.versao || "0.1"), date = REL ? REL.date : cfgDate();
    $("#hero-version").textContent = "v" + ver;
    $$("[data-dl]").forEach(function (a) {
      var k = a.getAttribute("data-dl"), s = dlState[k];
      var label = $("[data-i18n]", a), size = $(".dl-size", a), info = $('[data-info="' + k + '"]');
      if (s && s.ok) {
        a.classList.remove("is-off");
        a.href = s.href;
        a.removeAttribute("aria-disabled");
        if (!/^https?:/i.test(s.href)) a.setAttribute("download", ""); else a.removeAttribute("download");
        label.textContent = T("dl.get");
        var sz = typeof s.size === "number" ? fmtSize(s.size) : s.size;   // bytes (Release) ou texto do config.js
        size.textContent = sz ? "· " + sz : "";
      } else {
        a.classList.add("is-off");
        a.removeAttribute("href");
        a.setAttribute("aria-disabled", "true");
        label.textContent = T("dl.soon");
        size.textContent = "";
      }
      if (!info) return;
      info.classList.toggle("is-old", !(s && s.ok) || !!s.older);
      if (s && s.ok && s.ver) {
        info.textContent = s.older ? fill("dl.info.old", { v: s.ver, n: ver })
                                   : fill("dl.info.ok", { v: s.ver, d: fmtDate(s.date) });
      } else if (s && s.ok && /\/releases\/latest\//.test(s.href)) info.textContent = T("dl.info.latest");   // reserva: sempre a mais nova
      else if (s && s.ok) info.textContent = fill("dl.info.ok", { v: ver, d: fmtDate(date) });   // reserva do config.js
      else info.textContent = notYet(k, ver) ? fill("dl.info.from", { n: CFG.downloads[k].desde }) : REL ? fill("dl.info.none", { n: ver }) : "";
    });
    $$("[data-count]").forEach(function (el) {   // sem resposta do GitHub = escondido
      el.hidden = !REL;
      if (!REL) return;
      var n = countOf(el.getAttribute("data-count"));
      el.textContent = n === 1 ? T("dl.count.1") : fill("dl.count", { n: n.toLocaleString(T("date.locale")) });
    });
    renderHistory();
    relcheckRender();
  }
  /* plataforma escolhida nos botoes: troca o painel e filtra o historico. Comeca pela do visitante. */
  // plataforma com "visivel: false" no config.js fica fora do site inteiro: no HTML ela ja nasce escondida (data-so)
  var PLAT = { windows: "Windows", android: "Android", linux: "Linux" };
  Object.keys(PLAT).forEach(function (k) {
    if (((CFG.downloads || {})[k] || {}).visivel === false) delete PLAT[k];
    else $$('[data-so="' + k + '"]').forEach(function (e) { e.hidden = false; });
  });
  var plat = /android/i.test(navigator.userAgent) ? "android" : PLAT.linux && /linux/i.test(navigator.userAgent) ? "linux" : "windows";
  function setPlatform(k, focus) {
    plat = k;
    histOld = false;
    $$(".plat-tab").forEach(function (b) {
      var on = b.getAttribute("data-plat") === k;
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
      if (on && focus) b.focus();
    });
    $$(".platform").forEach(function (p) { p.hidden = p.getAttribute("data-platform") !== k; });
    renderHistory();
  }
  $$(".plat-tab").filter(function (b) { return PLAT[b.getAttribute("data-plat")]; }).forEach(function (b, i, all) {
    b.addEventListener("click", function () { setPlatform(b.getAttribute("data-plat")); });
    b.addEventListener("keydown", function (e) {
      var d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
      if (!d) return;
      e.preventDefault();
      setPlatform(all[(i + d + all.length) % all.length].getAttribute("data-plat"), true);
    });
  });
  // "0.4.10" > "0.4.6": compara numero a numero
  function verLess(a, b) {
    var x = String(a).split("."), y = String(b).split(".");
    for (var i = 0; i < Math.max(x.length, y.length); i++) {
      var d = (parseInt(x[i], 10) || 0) - (parseInt(y[i], 10) || 0);
      if (d) return d < 0;
    }
    return false;
  }
  // a plataforma so existe a partir de uma versao (config.js, "desde") que ainda nao saiu?
  function notYet(k, ver) { var d = (CFG.downloads || {})[k]; return !!(d && d.desde && verLess(ver, d.desde)); }

  // Historico: uma linha por release que tem o arquivo da plataforma escolhida (mais nova no topo, em destaque) e as
  // notas da release (texto da Release no GitHub), recolhidas. Sem resposta do GitHub = escondido.
  // As RECENTES mais novas ficam na aba "Versoes recentes"; o resto, em "Versoes antigas". O botao Changelog so aparece na
  // versao que tem pagina (changelog-lista.js, gerado por ferramentas/changelog.py).
  var RECENTES = 5, histOld = false, histTabs = $$(".hist-tab");
  function setHistTab(old, focus) {
    histOld = old;
    renderHistory();
    if (focus) histTabs[old ? 1 : 0].focus();
  }
  histTabs.forEach(function (b, i) {
    b.addEventListener("click", function () { setHistTab(i === 1); });
    b.addEventListener("keydown", function (e) {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      setHistTab(i === 0, true);
    });
  });
  function logId(rel) { return (/^mp-/i.test(rel.tag_name || "") ? "mp-" : "") + verOf(rel.tag_name); }
  // data e plataformas de uma versao, para o changelog feito antes da Release (changelog.js)
  window.relInfo = function (id) {
    var r = REL && REL.list.filter(function (x) { return logId(x) === id; })[0];
    return r ? { date: r.published_at, plats: Object.keys(PLAT).filter(function (k) { return assetFor(r, k); }).map(function (k) { return PLAT[k]; }) } : null;
  };
  function renderHistory() {
    var box = $("#history"), ol = $("#history-list"), name = PLAT[plat] || plat;
    if (!REL) { box.hidden = true; return; }
    var list = REL.list.filter(function (rel) { return assetFor(rel, plat); });
    box.hidden = false;
    ol.textContent = "";
    $("#history-plat").textContent = name;
    $("#history-lead").textContent = list.length ? fill("dl.hist.lead", { p: name })
      : notYet(plat, REL.ver) ? fill("dl.hist.from", { p: name, n: CFG.downloads[plat].desde })
      : fill("dl.hist.empty", { p: name });
    var olds = Math.max(0, list.length - RECENTES), first = histOld && olds ? RECENTES : 0;
    $("#history-tabs").hidden = !olds;
    histTabs.forEach(function (b, i) {
      var on = (first > 0) === (i === 1);
      b.setAttribute("aria-selected", on ? "true" : "false");
      b.tabIndex = on ? 0 : -1;
      $("b", b).textContent = i ? olds : Math.min(RECENTES, list.length);
    });
    list.forEach(function (rel, i) {
      if (i < first || (!first && i >= RECENTES)) return;
      var li = document.createElement("li");
      li.className = "hist" + (i === 0 ? " hist--latest" : "");
      var head = document.createElement("div");
      head.className = "hist__head";
      var v = document.createElement("strong");
      v.className = "hist__ver";
      // releases antigas do multiplayer separado (tag mp-v...) aparecem como "MP v..."
      v.textContent = (/^mp-/i.test(rel.tag_name || "") ? "MP v" : "v") + verOf(rel.tag_name);
      head.appendChild(v);
      if (i === 0) {
        var badge = document.createElement("span");
        badge.className = "hist__badge";
        badge.textContent = T("dl.hist.latest");
        head.appendChild(badge);
      }
      var d = document.createElement("span");
      d.className = "hist__date";
      d.textContent = fmtDate(new Date(rel.published_at));
      head.appendChild(d);
      li.appendChild(head);
      var files = document.createElement("div");
      files.className = "hist__files";
      var a = assetFor(rel, plat), link = document.createElement("a");
      link.className = "btn hist__dl" + (i === 0 ? " btn--gold" : " btn--ghost");
      link.href = a.browser_download_url;
      link.textContent = T("dl.get") + " · " + fmtSize(a.size);
      var page = (window.CHANGELOGS || {})[logId(rel)];
      if (page) {
        var log = document.createElement("a");   // abre a mini-tela (changelog.js)
        log.className = "hist__log";
        log.href = page;
        log.textContent = T("dl.hist.log");
        log.setAttribute("aria-label", T("dl.hist.log") + " " + v.textContent);
        files.appendChild(log);
      }
      files.appendChild(link);
      li.appendChild(files);
      var body = String(rel.body || "").trim();
      if (body) {
        var det = document.createElement("details");
        det.className = "hist__notes";
        var sum = document.createElement("summary");
        sum.textContent = T("dl.hist.notes");
        var txt = document.createElement("p");
        txt.textContent = body.replace(/\r/g, "");   // texto puro (sem interpretar HTML da release)
        det.appendChild(sum);
        det.appendChild(txt);
        li.appendChild(det);
      }
      ol.appendChild(li);
    });
  }
  function checkDownloads() {   // reserva: arquivos na pasta downloads/ ou link fixo no config.js
    var dls = CFG.downloads || {};
    Object.keys(dls).forEach(function (k) {
      var d = dls[k];
      if (d.link) { dlState[k] = { ok: true, href: d.link, size: d.tamanho || "" }; refreshDownloads(); return; }
      dlState[k] = { ok: false };
      if (!d.arquivo || !/^https?:/.test(location.protocol)) return;
      fetch(d.arquivo, { method: "HEAD", cache: "no-store" }).then(function (r) {
        if (!r.ok) return;
        var len = +r.headers.get("content-length");
        dlState[k] = { ok: true, href: d.arquivo, size: d.tamanho || len };
        refreshDownloads();
      }).catch(function () {});
    });
  }
  function patternOf(k) {
    try { return new RegExp(((CFG.downloads || {})[k] || {}).padrao || "$^", "i"); } catch (e) { return /$^/; }
  }
  // arquivo da plataforma numa release: nome bate com o padrao, upload completo e com tamanho
  function assetFor(rel, k) {
    var re = patternOf(k);
    for (var i = 0; i < (rel.assets || []).length; i++) {
      var a = rel.assets[i];
      if (re.test(a.name) && a.state === "uploaded" && a.size > 0) return a;
    }
    return null;
  }
  // Ultima resposta boa do GitHub, guardada no navegador: aparece na hora ao reabrir o site e vale se o GitHub nao
  // responder (a API publica aceita 60 consultas por hora por internet, e redes de celular dividem esse limite).
  var RELKEY = "elementais.releases", RELFRESH = 300000;   // por 5 minutos nem consulta de novo
  function savedReleases() {
    try {
      var h = JSON.parse(localStorage.getItem(RELKEY) || "null");
      return h && h.repo === CFG.releases.repo && h.list && h.list.length ? h : null;
    } catch (e) { return null; }
  }
  function saveReleases(list) {
    var slim = list.map(function (r) {
      return { tag_name: r.tag_name, name: r.name, published_at: r.published_at, draft: r.draft, body: r.body,
        assets: (r.assets || []).map(function (a) {
          return { name: a.name, state: a.state, size: a.size, browser_download_url: a.browser_download_url,
                   updated_at: a.updated_at, digest: a.digest, download_count: a.download_count };
        }) };
    });
    try { localStorage.setItem(RELKEY, JSON.stringify({ repo: CFG.releases.repo, t: Date.now(), list: slim })); } catch (e) {}
  }
  function fetchReleases() {
    var repo = CFG.releases && CFG.releases.repo;
    if (!repo || !window.fetch) return Promise.reject(new Error("releases.repo vazio no config.js"));
    return fetch("https://api.github.com/repos/" + repo + "/releases?per_page=100", {
      headers: { Accept: "application/vnd.github+json" }, cache: "no-store"
    }).then(function (r) {
      if (!r.ok) throw new Error("GitHub respondeu " + r.status + (r.status === 403 ? " (limite de consultas; tente em alguns minutos)" : ""));
      return r.json();
    });
  }
  function applyReleases(list) {
    var rels = (list || []).filter(function (r) { return !r.draft; });
    rels.sort(function (a, b) { return new Date(b.published_at) - new Date(a.published_at); });   // mais nova primeiro
    if (!rels.length) throw new Error("nenhuma release publicada");
    var latest = rels[0];
    REL = { ver: verOf(latest.tag_name), date: new Date(latest.published_at), latest: latest, list: rels };
    Object.keys(CFG.downloads || {}).forEach(function (k) {
      dlState[k] = { ok: false };
      for (var i = 0; i < rels.length; i++) {
        var a = assetFor(rels[i], k);
        if (a) {
          dlState[k] = { ok: true, href: a.browser_download_url, size: a.size, ver: verOf(rels[i].tag_name),
                         date: new Date(rels[i].published_at), older: i > 0 };
          break;
        }
      }
    });
    refreshDownloads();
  }
  function startDownloads(force) {
    var hit = relcheck ? null : savedReleases();   // no ?status so vale a resposta de agora
    if (hit) {
      try { applyReleases(hit.list); } catch (e) { hit = null; }
      if (hit && REL && verLess(REL.ver, CFG.versao || "0")) { hit = null; REL = null; }   // config.js mais novo que o guardado
      if (!force && hit && Math.abs(Date.now() - hit.t) < RELFRESH) return Promise.resolve();
    }
    return fetchReleases().then(function (list) {
      applyReleases(list);
      saveReleases(list);
    }).catch(function (e) {
      if (hit) return;   // continua com a ultima resposta boa
      REL = null;
      if (relcheck) relcheck.error = (e && e.message) || "sem resposta";
      checkDownloads();
      refreshDownloads();
    });
  }

  /* ------------------------------------------------------------ newsletter */
  // O formulario vai direto para o Brevo, dentro de um quadro escondido (a pagina nao sai do lugar). O site nao recebe a
  // resposta, entao o aviso pede para confirmar pelo e-mail. Endereco vazio ou errado no config.js = nada aparece.
  (function () {
    // aceita o codigo inteiro do formulario ou so o endereco
    var url = (String(CFG.newsletter || "").match(/https:\/\/(?:[\w-]+\.)*sibforms\.com\/serve\/[\w-]+/) || [""])[0], box = $("#newsletter");
    if (!box || !url) return;
    var form = $("form", box);
    form.action = url;
    box.hidden = false;
    form.addEventListener("submit", function () {
      form.elements.locale.value = lang;
      setTimeout(function () { form.hidden = true; $("#news-ok").hidden = false; }, 0);   // depois de o navegador enviar
    });
  })();

  /* ------------------------------------------------------------ contato */
  (function () {
    var b = $("#contact-copy"), a = $(".contact__mail a"), volta;
    if (!b || !a) return;
    if (!navigator.clipboard) { b.hidden = true; return; }   // sem permissao de copiar (pagina sem https): fica so o endereco
    b.addEventListener("click", function () {
      navigator.clipboard.writeText(a.textContent).then(function () {
        b.textContent = T("ct.copied");
        clearTimeout(volta);
        volta = setTimeout(function () { b.textContent = T("ct.copy"); }, 2000);
      }).catch(function () {});
    });
  })();

  /* ------------------------------------------------------------ pagina sempre atual */
  // Ao reabrir, o navegador pode devolver a pagina guardada de dias atras sem perguntar ao servidor. Aqui ela confere:
  // se os numeros ?v= do index.html publicado mudaram, recarrega sozinha (no maximo uma vez por minuto, sem laco).
  function pageSig(html) { return (html.match(/assets\/(?:css|js)\/[\w.-]+\?v=\d+/g) || []).join("|"); }
  var mySig = pageSig($$('link[rel="stylesheet"], script[src]').map(function (e) {
    return e.getAttribute("href") || e.getAttribute("src");
  }).join(" "));
  function checkPage() {
    if (!window.fetch || !/^https?:/.test(location.protocol)) return;
    fetch(location.pathname + location.search, { cache: "reload" }).then(function (r) { return r.ok ? r.text() : ""; }).then(function (html) {
      var sig = pageSig(html), last = 0;
      if (!sig || sig === mySig) return;
      try {
        last = +sessionStorage.getItem("elementais.reload") || 0;
        if (Math.abs(Date.now() - last) < 60000) return;
        sessionStorage.setItem("elementais.reload", Date.now());
      } catch (e) { return; }
      location.reload();
    }).catch(function () {});
  }
  // aba que ficou aberta, ou voltou da memoria do navegador: confere de novo
  var checkedAt = Date.now();
  function comeBack() {
    if (document.visibilityState === "hidden" || Math.abs(Date.now() - checkedAt) < RELFRESH) return;
    checkedAt = Date.now();
    checkPage();
    if (!relcheck) startDownloads();
  }
  document.addEventListener("visibilitychange", comeBack);
  window.addEventListener("pageshow", function (e) { if (e.persisted) comeBack(); });

  /* ------------------------------------------------------------ conferencia da release (?status) */
  // Painel para o autor conferir uma versao nova: abra o site com ?status no fim do endereco. So em portugues.
  var relcheck = /[?&]status\b/.test(location.search) ? { hashes: {} } : null;
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function relcheckRender() {
    var box = $("#relcheck");
    if (!relcheck || !box) return;
    box.hidden = false;
    if (!REL) {
      box.innerHTML = "<h3>Conferência da release</h3><p class=\"rc-bad\">" + (relcheck.error
        ? "✗ Não consegui ler as Releases do GitHub (" + esc(relcheck.error) + "). Confira a internet e o campo <code>releases.repo</code> do config.js."
        : "Consultando o GitHub...") + "</p>";
      return;
    }
    var L = REL.latest, prev = REL.list[1], rows = [], checks = [];
    function ok(c, txt, warn) {
      checks.push('<li class="' + (c ? "rc-ok" : warn ? "rc-warn" : "rc-bad") + '">' + (c ? "✓ " : warn ? "! " : "✗ ") + txt + "</li>");
    }
    ok(true, "Release mais recente: <b>" + esc(L.tag_name) + "</b> (" + esc(L.name || "sem título") + "), publicada em " +
       esc(fmtDate(new Date(L.published_at), true)));
    Object.keys(CFG.downloads || {}).forEach(function (k) {
      if (!PLAT[k]) return;   // escondida no site
      var a = assetFor(L, k), re = patternOf(k), any = null;
      (L.assets || []).forEach(function (x) { if (re.test(x.name)) any = x; });
      var nome = PLAT[k] || k;
      if (a) {
        ok(true, nome + ": <b>" + esc(a.name) + "</b> enviado por completo (" + fmtSize(a.size) + ")");
        var pa = prev && assetFor(prev, k);
        if (pa) {
          var r = a.size / pa.size, normal = r > 0.6 && r < 1.6;
          ok(normal, nome + ": tamanho " + (r >= 1 ? "+" : "") + Math.round((r - 1) * 100) + "% em relação à " + esc(prev.tag_name) +
             (normal ? "" : " — diferença grande, confira se é o build certo"), true);
          if (a.digest && a.digest === pa.digest) ok(false, nome + ": o arquivo é IDÊNTICO ao da " + esc(prev.tag_name) + " — subiu o build antigo?");
        }
      } else if (any) ok(false, nome + ": <b>" + esc(any.name) + "</b> está incompleto (estado: " + esc(any.state) + ") — envie de novo");
      else if (notYet(k, verOf(L.tag_name))) ok(false, nome + ": começa na versão " + esc(CFG.downloads[k].desde), true);
      else ok(false, nome + ": nenhum arquivo nesta release com o nome esperado (padrão <code>" + esc(CFG.downloads[k].padrao) + "</code>)");
    });
    if (prev) ok(verOf(L.tag_name) !== verOf(prev.tag_name), "Versão anterior: " + esc(prev.tag_name));
    ok(true, "O site está mostrando a versão <b>" + esc(REL.ver) + "</b>");
    (L.assets || []).forEach(function (a) {
      var h = relcheck.hashes[a.name], hs = "";
      if (h) hs = h === "..." ? " · calculando..."
        : (a.digest === "sha256:" + h ? ' <span class="rc-ok">✓ igual ao arquivo do PC</span>' : ' <span class="rc-bad">✗ diferente do arquivo do PC' + oldMatch(h) + "</span>");
      rows.push("<tr><td>" + esc(a.name) + "</td><td>" + fmtSize(a.size) + "<small>" + a.size.toLocaleString("pt-BR") + " bytes</small></td><td>" +
        esc(a.state) + "</td><td>" + esc(fmtDate(new Date(a.updated_at), true)) + "</td><td><code>" +
        esc((a.digest || "—").replace("sha256:", "").slice(0, 12)) + "</code>" + hs + "</td><td>" + a.download_count + "</td></tr>");
    });
    box.innerHTML = "<h3>Conferência da release</h3><ul class=\"rc-list\">" + checks.join("") + "</ul>" +
      "<div class=\"rc-table\"><table><thead><tr><th>Arquivo</th><th>Tamanho</th><th>Estado</th><th>Enviado em</th><th>SHA-256</th><th>Baixados</th></tr></thead><tbody>" +
      rows.join("") + "</tbody></table></div>" +
      "<label class=\"rc-drop\" id=\"rc-drop\"><input type=\"file\" multiple hidden>Arraste aqui o .zip / .apk / .tar.gz do seu PC (ou clique) para conferir se é " +
      "exatamente o arquivo que subiu. Nada é enviado: a conta é feita no próprio navegador.</label>" +
      "<p class=\"rc-foot\"><button type=\"button\" class=\"btn btn--ghost\" id=\"rc-reload\">Consultar de novo</button>" +
      "<a href=\"https://github.com/" + esc(CFG.releases.repo) + "/releases\" target=\"_blank\" rel=\"noopener\">Abrir as Releases</a></p>";
    var drop = $("#rc-drop"), input = $("input", drop);
    function take(files) { Array.prototype.forEach.call(files, hashFile); }
    input.addEventListener("change", function () { take(input.files); });
    drop.addEventListener("dragover", function (e) { e.preventDefault(); drop.classList.add("is-over"); });
    drop.addEventListener("dragleave", function () { drop.classList.remove("is-over"); });
    drop.addEventListener("drop", function (e) { e.preventDefault(); drop.classList.remove("is-over"); take(e.dataTransfer.files); });
    $("#rc-reload").addEventListener("click", function () {
      startDownloads(true);
    });
  }
  // o arquivo do PC e de uma release antiga? (ajuda a perceber que subiu/separou o build errado)
  function oldMatch(h) {
    for (var i = 1; i < REL.list.length; i++)
      for (var j = 0; j < (REL.list[i].assets || []).length; j++)
        if (REL.list[i].assets[j].digest === "sha256:" + h) return " (o do PC é o da " + esc(REL.list[i].tag_name) + ")";
    return "";
  }
  function hashFile(f) {
    if (!window.crypto || !crypto.subtle) { alert("Este navegador não calcula SHA-256 aqui (precisa de https)."); return; }
    var L = REL && REL.latest, match = L && (L.assets || []).filter(function (a) { return a.name === f.name; })[0];
    if (!match) { alert("“" + f.name + "” não tem o mesmo nome de nenhum arquivo da " + (L ? L.tag_name : "release") + "."); return; }
    relcheck.hashes[f.name] = "...";
    relcheckRender();
    f.arrayBuffer().then(function (buf) { return crypto.subtle.digest("SHA-256", buf); }).then(function (d) {
      relcheck.hashes[f.name] = Array.prototype.map.call(new Uint8Array(d), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      relcheckRender();
    });
  }

  /* ------------------------------------------------------------ navegacao */
  var nav = $("#nav"), progress = $("#progress"), burger = $("#burger"), lastY = 0;
  function onScroll() {
    var y = window.scrollY;
    nav.classList.toggle("is-solid", y > 40);
    var hide = y > window.innerHeight * 0.9 && y > lastY + 4 && !nav.classList.contains("is-open");
    if (hide) nav.classList.add("is-hidden"); else if (y < lastY - 4 || y < 80) nav.classList.remove("is-hidden");
    lastY = y;
    var full = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.transform = "scaleX(" + (full > 0 ? Math.min(1, y / full) : 0).toFixed(4) + ")";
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

  /* ------------------------------------------------------------ trilha: uma musica de cada vez */
  var songs = $$(".track audio");
  songs.forEach(function (s) {
    s.addEventListener("play", function () { songs.forEach(function (o) { if (o !== s) o.pause(); }); });
  });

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

  /* ------------------------------------------------------------ personagens e cenas animados */
  // no HTML fica o quadro parado (.png); com movimento liberado troca pela versao animada (.webp)
  if (!reduce) $$("img[data-anim]").forEach(function (im) {
    im.src = im.getAttribute("src").replace(/\.png(\?|$)/, ".webp$1");
  });

  /* ------------------------------------------------------------ particulas (canvas.fx) */
  // data-fx: brasas (sobem, com cinza caindo), almas (cianos, devagar), runas (signos que acendem e somem)
  var FX = {
    brasas: { n: 80, cor: ["255,140,60", "255,210,120", "255,96,40"], vy: [-58, -18], s: [2, 2, 2, 4], cinza: 0.25 },
    almas:  { n: 40, cor: ["111,214,232", "160,240,214"], vy: [-22, -6], s: [2, 2, 4], cinza: 0 },
    runas:  { n: 26, cor: ["255,150,70", "255,196,110"], vy: [-14, -4], s: [3], cinza: 0, signo: true }
  };
  // signos em grade 5x5, desenhados em quadradinhos (inventados, como no jogo)
  var SIGNOS = ["0010001010010101000111111", "0010001010101010101000100", "1111110001101111000011111", "1111101010001000101011111", "0111010001101011010110101"];
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(l) { return l[Math.floor(Math.random() * l.length)]; }
  function startFx(cv) {
    var C = FX[cv.getAttribute("data-fx")], ctx = cv.getContext("2d"), P = [], W = 0, H = 0, on = false, last = 0;
    if (!C) return;
    var max = +cv.getAttribute("data-n") || C.n;
    function spawn(p, any) {
      p.ash = Math.random() < C.cinza;
      p.x = Math.random() * W; p.vx = rnd(-8, 8); p.w = Math.random() * 6.28;
      p.vy = p.ash ? rnd(12, 30) : rnd(C.vy[0], C.vy[1]);
      p.y = any || C.signo ? Math.random() * H : p.ash ? -6 : H + 6;
      p.s = p.ash ? 2 : pick(C.s); p.c = p.ash ? "150,145,165" : pick(C.cor);
      p.life = rnd(0.4, 1); p.t = any ? rnd(0, 5) : 0; p.dur = rnd(4, 8); p.g = pick(SIGNOS);
      return p;
    }
    function resize() {
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W; cv.height = H;   // 1:1 = pixel aparente, barato no celular
      var n = Math.round(Math.min(max, W * H / 9000 + 6));
      while (P.length < n) P.push(spawn({}, true));
      P.length = n;
    }
    function frame(now) {
      if (!on) return;
      var dt = Math.min(0.05, (now - last) / 1000); last = now;
      ctx.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i], a;
        p.w += dt * 2; p.t += dt; p.y += p.vy * dt; p.x += (p.vx + Math.sin(p.w) * 10) * dt;
        if (p.y < -12 || p.y > H + 12 || (C.signo && p.t > p.dur)) { spawn(p, false); continue; }
        if (C.signo) a = Math.sin(Math.PI * Math.min(1, p.t / p.dur)) * p.life * 0.7;
        else if (p.ash) a = 0.35 * p.life;
        else a = Math.min(1, p.y / H) * p.life * (0.75 + 0.25 * Math.sin(p.w * 5));
        ctx.fillStyle = "rgba(" + p.c + "," + Math.max(0, a).toFixed(3) + ")";
        var x = Math.round(p.x), y = Math.round(p.y);
        if (!C.signo) { ctx.fillRect(x, y, p.s, p.s); continue; }
        for (var k = 0; k < 25; k++) if (p.g.charCodeAt(k) === 49) ctx.fillRect(x + (k % 5) * p.s, y + Math.floor(k / 5) * p.s, p.s, p.s);
      }
      requestAnimationFrame(frame);
    }
    function set(v) { if (v === on) return; on = v; if (on) { last = performance.now(); requestAnimationFrame(frame); } }
    window.addEventListener("resize", resize);
    resize();
    if ("IntersectionObserver" in window) new IntersectionObserver(function (es) { set(es[es.length - 1].isIntersecting); }).observe(cv);
    else set(true);
  }
  if (!reduce) $$("canvas.fx").forEach(startFx);

  /* ------------------------------------------------------------ luz de tocha e profundidade (so com mouse) */
  var mouse = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
  if (mouse && !reduce) {
    var torch = $("#torchlight"), hero = $(".hero"), art = $(".hero__art"), logo = $(".hero__logo");
    var mx = window.innerWidth / 2, my = window.innerHeight / 2, lx = mx, ly = my, live = false;
    var follow = function (now) {
      lx += (mx - lx) * 0.14; ly += (my - ly) * 0.14;
      torch.style.transform = "translate3d(" + lx.toFixed(1) + "px," + ly.toFixed(1) + "px,0)";
      torch.style.opacity = (0.85 + 0.1 * Math.sin(now / 130) + 0.05 * Math.sin(now / 47)).toFixed(3);
      if (window.scrollY < hero.offsetHeight) {
        var dx = lx / window.innerWidth - 0.5, dy = ly / window.innerHeight - 0.5;
        art.style.transform = "translate3d(" + (dx * -22).toFixed(1) + "px," + (dy * -12).toFixed(1) + "px,0)";
        logo.style.transform = "translate3d(" + (dx * 14).toFixed(1) + "px," + (dy * 8).toFixed(1) + "px,0)";
      }
      requestAnimationFrame(follow);
    };
    window.addEventListener("pointermove", function (e) {
      mx = e.clientX; my = e.clientY;
      if (!live) { live = true; lx = mx; ly = my; torch.classList.add("is-on"); requestAnimationFrame(follow); }
      var s = e.target.closest && e.target.closest(".spot");       // luz dentro do quadro sob o mouse
      if (s) { var r = s.getBoundingClientRect(); s.style.setProperty("--mx", (mx - r.left) + "px"); s.style.setProperty("--my", (my - r.top) + "px"); }
    }, { passive: true });
    document.documentElement.addEventListener("mouseleave", function () { torch.classList.remove("is-on"); });
    document.documentElement.addEventListener("mouseenter", function () { if (live) torch.classList.add("is-on"); });
  }

  /* ------------------------------------------------------------ codigo da sala (demonstracao) */
  var rc = $("#roomcode");
  if (rc && !reduce && "IntersectionObserver" in window) {
    var cells = $$("b", rc), codes = ["K7QX2M", "R4TB9D", "W2NHC6"], ci = 0, timer = 0;
    var type = function () {
      cells.forEach(function (c) { c.textContent = ""; c.classList.remove("is-lit"); });
      var code = codes[ci++ % codes.length], i = 0;
      var step = function () {
        if (i < code.length) { cells[i].textContent = code[i]; cells[i].classList.add("is-lit"); i++; timer = setTimeout(step, 170); }
        else timer = setTimeout(type, 5200);
      };
      timer = setTimeout(step, 300);
    };
    new IntersectionObserver(function (es) {
      clearTimeout(timer);
      if (es[es.length - 1].isIntersecting) type();
    }).observe(rc);
  }

  /* ------------------------------------------------------------ inicio */
  var saved = null;
  try { saved = localStorage.getItem("elementais.lang"); } catch (e) {}
  var nl = (navigator.language || "pt").toLowerCase();
  setPlatform(plat);
  startDownloads();
  checkPage();
  setLang(saved || (nl.indexOf("pt") === 0 ? "pt" : "en"));
})();
