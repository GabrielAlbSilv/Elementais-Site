# -*- coding: utf-8 -*-
"""
CHANGELOGS DO SITE (guia: GUIA_GITHUB_PAGES.md, secao 9)

  python ferramentas/changelog.py                    FAZ TUDO: a versao fechada no jogo (GameInfo.Version) que ainda nao tem
                                                     pagina sai do proxima.txt, sem esperar a Release; depois confere as
                                                     Releases do GitHub, monta as paginas e copia o site para a pasta do
                                                     repositorio (Elementais-Changelog/repositorio.txt diz onde ela fica)
  python ferramentas/changelog.py publicar 0.4.9     leva o rascunho revisado para o site e monta as paginas
  python ferramentas/changelog.py rascunho 0.4.9     escreve o rascunho antes de publicar a Release
  python ferramentas/changelog.py paginas            so monta as paginas (sem internet)

De onde sai cada coisa:
  changelog/dados/<versao>.txt          textos (pt || en), um arquivo por versao: e aqui que se edita
  assets/img/changelog/<versao>/        imagens (nome.webp, sem a extensao no .txt)
  changelog/<versao>.html               geradas: nao editar a mao. O site abre cada uma como mini-tela no historico
  assets/js/changelog-lista.js          quais versoes tem pagina (o botao Changelog do historico usa)

Proxima versao: cada entrega do jogo ja anota as mudancas em Elementais-Changelog/proxima.txt (regra no CLAUDE.md do
jogo; imagens em Elementais-Changelog/proxima/). Quando o autor fecha a versao, esse arquivo vira a pagina dela. Ela sai sem
data: o site completa a data e as plataformas pela Release (changelog.js) e so mostra o botao quando ela existe.

Rascunho (so quando nao ha proxima.txt): fica FORA do site (pasta Elementais-Changelog, ao lado dele), porque sai das conversas do projeto e
precisa de revisao. Le as entregas feitas entre a Release anterior e esta, e o que o CLAUDE.md do jogo diz da versao.
"""
import datetime as dt, email.utils, html, json, os, re, shutil, sys, urllib.error, urllib.request, zlib
from pathlib import Path

try:
    from PIL import Image
except ImportError:
    Image = None

SITE = Path(__file__).resolve().parent.parent
DADOS, PAGINAS, IMGS = SITE / "changelog" / "dados", SITE / "changelog", SITE / "assets" / "img" / "changelog"
JOGO = SITE.parent / "Elementais"
GAMEINFO = JOGO / "Assets/Elementais/Scripts/Core/GameInfo.cs"
RASC = SITE.parent / "Elementais-Changelog"
CONVERSAS = Path.home() / ".claude" / "projects"
FUSO = dt.timezone(dt.timedelta(hours=-3))

SECOES = [  # ordem na pagina
    ("personagem", "Personagem e classes", "Character and classes"),
    ("jogabilidade", "Jogabilidade", "Gameplay"),
    ("itens", "Itens", "Items"),
    ("inimigos", "Inimigos e chefes", "Enemies and bosses"),
    ("mundo", "Mundo e level design", "World and level design"),
    ("arte", "Arte e animação", "Art and animation"),
    ("interface", "Interface", "Interface"),
    ("som", "Som e música", "Sound and music"),
    ("online", "Multijogador", "Multiplayer"),
    ("balanceamento", "Balanceamento", "Balance"),
    ("bugs", "Bugs corrigidos", "Bug fixes"),
    ("plataformas", "Plataformas e desempenho", "Platforms and performance"),
]
PLAT = [("Windows", r"windows.*\.zip$"), ("Android", r"\.apk$"), ("Linux", r"linux.*\.tar\.gz$")]
MES = "janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro".split()
MONTH = "January February March April May June July August September October November December".split()


MUDOU = []   # o que mudou no site: a lista do que subir, no fim


# ------------------------------------------------------------------ arquivos
def ler(p):
    return Path(p).read_text(encoding="utf-8-sig").replace("\r\n", "\n")


def gravar(p, t):
    """So grava se mudou; sempre UTF-8 com LF. Devolve True se gravou."""
    p = Path(p)
    if p.exists() and ler(p) == t:
        return False
    p.parent.mkdir(parents=True, exist_ok=True)
    with open(p, "w", encoding="utf-8", newline="\n") as f:
        f.write(t)
    MUDOU.append(p)
    return True


def assinatura(p):
    return zlib.crc32(Path(p).read_bytes()) if Path(p).exists() else 0


# ------------------------------------------------------------------ dados de uma versao
def dupla(t):
    a, _, b = t.partition("||")
    a, b = a.strip(), b.strip()
    return a, (b or a)


def carregar(p):
    v = {"imagens": [], "secoes": {}, "arquivo": p, "avisos": []}
    sec = None
    nomes = {s[0] for s in SECOES}
    for n, l in enumerate(ler(p).split("\n"), 1):
        l = l.strip()
        if not l or l.startswith("#"):
            continue
        m = re.match(r"\[(\w+)\]$", l)
        if m:
            sec = m.group(1)
            if sec != "imagens" and sec not in nomes:
                v["avisos"].append("linha %d: secao desconhecida [%s]" % (n, sec))
        elif sec is None:
            k, _, x = l.partition("=")
            v[k.strip()] = x.strip()
        elif l.startswith("!"):
            nome, _, leg = l[1:].partition("||")
            v["imagens"].append((nome.strip(), dupla(leg)))
        elif l.startswith("-"):
            if "||" not in l:
                v["avisos"].append("linha %d: sem o texto em ingles" % n)
            v["secoes"].setdefault(sec, []).append(dupla(l[1:]))
        else:
            v["avisos"].append("linha %d: nao entendi: %s" % (n, l[:50]))
    v["id"] = v.get("versao") or p.stem
    return v


def data_de(v):
    t = v.get("publicada", "")
    try:
        return dt.datetime.strptime(t, "%Y-%m-%dT%H:%MZ").replace(tzinfo=dt.timezone.utc)
    except ValueError:
        return None


def nome_versao(i):
    return "MP " + i[3:] if i.startswith("mp-") else i


# ------------------------------------------------------------------ Releases do GitHub
def releases():
    m = re.search(r'repo:\s*"([^"]+)"', ler(SITE / "assets/js/config.js"))
    if not m:
        return None
    req = urllib.request.Request("https://api.github.com/repos/%s/releases?per_page=100" % m.group(1),
                                 headers={"User-Agent": "changelog-site", "Accept": "application/vnd.github+json"})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            lista = json.load(r)
    except Exception as e:
        print("  sem resposta do GitHub (%s): montando so com o que ja esta na pasta" % e)
        return None
    sai = {}
    for r in lista:
        if r.get("draft"):
            continue
        tag = r["tag_name"]
        i = ("mp-" if re.match(r"mp-", tag, re.I) else "") + re.sub(r"^v\.?", "", re.sub(r"^mp-?", "", tag, flags=re.I), flags=re.I)
        nomes = [a["name"] for a in r.get("assets", []) if a.get("state", "uploaded") == "uploaded"]
        sai[i] = {"publicada": r["published_at"][:16] + "Z",
                  "plataformas": ", ".join(n for n, re_ in PLAT if any(re.search(re_, a, re.I) for a in nomes))}
    return sai


def por_campos(p, campos):
    """Atualiza/insere 'campo = valor' no cabecalho do .txt, sem mexer no resto."""
    ls = ler(p).split("\n")
    for k, x in campos.items():
        if not x:
            continue
        fim = next((i for i, l in enumerate(ls) if l.startswith("[")), len(ls))
        i = next((i for i in range(fim) if re.match(k + r"\s*=", ls[i])), None)
        if i is None:
            ls.insert(1, "%s = %s" % (k, x))
        else:
            ls[i] = "%s = %s" % (k, x)
    gravar(p, "\n".join(ls))


# ------------------------------------------------------------------ paginas
def e(t):
    return re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", html.escape(t, quote=False))


def bi(par, tag="span", cls=""):
    c = ' class="%s"' % cls if cls else ""
    return '<%s%s data-l="pt">%s</%s><%s%s data-l="en" lang="en">%s</%s>' % (tag, c, e(par[0]), tag, tag, c, e(par[1]), tag)


def datas(d):
    if not d:   # a Release ainda nao saiu: o site completa
        return ("", "")
    x = d.astimezone(FUSO)
    return ("%d de %s de %d" % (x.day, MES[x.month - 1], x.year), "%s %d, %d" % (MONTH[x.month - 1], x.day, x.year))


def imagem(v, nome):
    """(caminho no site, largura, altura, caminho da versao parada ou None)"""
    base = (IMGS / v["id"] / nome).resolve()
    for ext in (".webp", ".png", ".jpg"):
        p = base.with_name(base.name + ext)
        if not p.exists():
            continue
        w = h = 0
        parada = None
        if Image:
            with Image.open(p) as im:
                w, h = im.size
                if getattr(im, "n_frames", 1) > 1:   # quem pede menos movimento ve um quadro so
                    parada = p.with_name(p.stem + ".parada.webp")
                    if not parada.exists():
                        im.seek(im.n_frames // 2)
                        im.convert("RGB").save(parada, quality=80)
                        MUDOU.append(parada)
        rel = lambda q: q.relative_to(SITE.resolve()).as_posix()
        return rel(p) + "?v=%d" % (assinatura(p) % 100000), w, h, rel(parada) if parada else None
    return None


def tag_img(im, alt, lazy=True):
    src, w, h, parada = im
    t = '<img src="../%s" alt="%s"%s%s>' % (src, html.escape(alt), ' width="%d" height="%d"' % (w, h) if w else "", ' loading="lazy"' if lazy else "")
    return '<picture><source media="(prefers-reduced-motion: reduce)" srcset="../%s">%s</picture>' % (parada, t) if parada else t


CABECA = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{titulo}</title>
  <meta name="description" content="{desc}">
  <meta name="theme-color" content="#0b0a12">
  <link rel="icon" type="image/png" href="../assets/img/ui/icone.ico">
  <meta property="og:title" content="{titulo}">
  <meta property="og:description" content="{desc}">
  <meta property="og:type" content="article">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@500;700;900&family=Silkscreen&family=Inter:wght@400;500;700&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="../assets/css/style.css?v={css}">
  <link rel="stylesheet" href="../assets/css/changelog.css?v={css2}">
  <script>try{{if(localStorage.getItem("elementais.lang")==="en")document.documentElement.lang="en"}}catch(e){{}}</script>
</head>
<body class="cl">
<!-- pagina gerada por ferramentas/changelog.py: editar changelog/dados, nao aqui -->
<header class="nav is-solid">
  <a class="nav__brand" href="../index.html" aria-label="Elementais: Erddran"><img src="../assets/img/ui/logo_1x.png" alt="Elementais: Erddran" width="200" height="48"></a>
  <nav class="cl-nav" aria-label="Menu">
    <a class="cl-nav__cta" href="../index.html#baixar">""" + bi(("Baixar", "Download")) + """</a>
  </nav>
  <button class="lang" id="lang" type="button" aria-label="Idioma / Language">EN</button>
</header>
"""
PE = """
<footer class="foot">
  <div class="wrap foot__in">
    <img src="../assets/img/ui/logo_1x.png" alt="Elementais: Erddran" class="px" width="200" height="48">
    <p class="foot__links"><a href="../index.html">""" + bi(("Página inicial", "Home")) + """</a></p>
    <p class="fine">© {ano} Elementais: Erddran</p>
  </div>
</footer>
<div class="lightbox" id="lightbox" hidden role="dialog" aria-modal="true" aria-label="Imagem">
  <button type="button" class="lightbox__close" aria-label="Fechar">×</button>
  <button type="button" class="lightbox__nav prev" aria-label="Anterior">‹</button>
  <figure><img alt=""><figcaption></figcaption></figure>
  <button type="button" class="lightbox__nav next" aria-label="Próximo">›</button>
</div>
<script src="../assets/js/changelog.js?v={js}"></script>
</body>
</html>
"""


def moldura(titulo, desc, corpo):
    v = re.search(r"style\.css\?v=(\d+)", ler(SITE / "index.html"))
    return (CABECA.format(titulo=html.escape(titulo), desc=html.escape(desc), css=v.group(1) if v else 1, css2=assinatura(SITE / "assets/css/changelog.css"))
            + corpo + PE.format(ano=dt.date.today().year, js=assinatura(SITE / "assets/js/changelog.js")))


def chips(v):
    t = "".join('<span class="chip">%s</span>' % html.escape(x.strip()) for x in v.get("plataformas", "").split(",") if x.strip())
    if v.get("inclui"):
        a = dupla(v["inclui"])
        t += '<span class="chip chip--inc">' + bi(("Inclui " + a[0], "Includes " + a[1])) + "</span>"
    return t


def fileiras(figs, largura=924, altura=215, vao=16):
    """Reordena de leve: puxa para a fileira a proxima imagem que cabe nela (medidas do .cl-galeria), sem deixar buraco."""
    falta, sai = list(figs), []
    while falta:
        ar, h = falta.pop(0)
        sai.append(h)
        sobra = largura - max(220, ar * altura)
        for x in list(falta):
            w = max(220, x[0] * altura) + vao
            if w <= sobra:
                falta.remove(x)
                sai.append(x[1])
                sobra -= w
    return sai


def pagina(v):
    tit, res, d = dupla(v.get("titulo", "")), dupla(v.get("resumo", "")), data_de(v)
    nome = nome_versao(v["id"])
    capa = imagem(v, v.get("capa", "")) if v.get("capa") else None
    o = ['<main>\n<section class="cl-hero">']
    if capa:
        o.append('  <div class="cl-hero__bg" style="background-image:url(../%s)"></div>' % (capa[3] or capa[0]))
    o.append('  <div class="wrap">\n    <p class="kicker">Changelog%s</p>' % (" · " + bi(datas(d)) if d else ""))
    o.append('    <h1><span class="cl-ver">%s</span> <span class="cl-tit">%s</span></h1>' % (nome, bi(tit)))
    o.append("    " + bi(res, "p", "lead"))
    o.append('    <p class="cl-chips">%s</p>' % chips(v))
    if v.get("nota"):
        o.append("    " + bi(dupla(v["nota"]), "p", "cl-nota"))
    o.append("  </div>\n</section>")
    secs = [(k, pt, en, v["secoes"][k]) for k, pt, en in SECOES if v["secoes"].get(k)]
    figs = []
    for n, leg in v["imagens"]:
        im = imagem(v, n)
        if not im:
            v["avisos"].append("imagem nao encontrada: " + n)
            continue
        ar = im[1] / im[2] if im[2] else 1.78
        figs.append((ar, '      <figure class="cl-fig" style="--ar:%.3f"><button type="button" aria-label="%s">%s</button><figcaption>%s</figcaption></figure>'
                    % (ar, html.escape(leg[0]), tag_img(im, leg[0]), bi(leg))))
    figs = fileiras(figs)
    o.append('<div class="wrap cl-corpo">\n  <nav class="cl-indice" aria-label="Nesta página">')
    if figs:
        o.append('    <a href="#imagens">%s <b>%d</b></a>' % (bi(("Imagens", "Images")), len(figs)))
    for k, pt, en, it in secs:
        o.append('    <a href="#%s">%s <b>%d</b></a>' % (k, bi((pt, en)), len(it)))
    o.append('  </nav>\n  <div class="cl-texto">')
    if figs:
        o.append('    <section id="imagens">\n      <h2>%s</h2>\n      <div class="cl-galeria">' % bi(("Imagens", "Images")))
        o += figs
        o.append("      </div>\n    </section>")
    for k, pt, en, it in secs:
        o.append('    <section id="%s" class="cl-sec">\n      <h2>%s</h2>\n      <ul>' % (k, bi((pt, en))))
        o += ["        <li>%s</li>" % bi(x) for x in it]
        o.append("      </ul>\n    </section>")
    o.append("  </div>\n</div>")
    o.append("</main>")
    return moldura("Changelog %s: %s | Elementais: Erddran" % (nome, tit[0]), res[0], "\n".join(o))


def resumo_email(v, n):
    """Corpo de uma versao no feed: o resumo e os titulos das primeiras mudancas de cada secao (n = 0 portugues, 1 ingles)."""
    tits = []
    for volta in range(3):   # uma de cada secao por vez, para mostrar um pouco de tudo
        for k, _, _ in SECOES:
            it = [m.group(1) for x in v["secoes"].get(k, []) for m in [re.match(r"\*\*(.+?)\*\*", x[n])] if m]
            if k not in ("bugs", "plataformas") and volta < len(it):
                tits.append(it[volta].rstrip(".,:;"))
    o = "<p>%s</p>" % html.escape(dupla(v.get("resumo", ""))[n], quote=False)
    return o + ("<ul>%s</ul>" % "".join("<li>%s</li>" % html.escape(x, quote=False) for x in tits[:6]) if tits else "")


def feed(vs):
    """changelog/feed.xml: o que o Brevo le para mandar o e-mail da versao nova. So entra versao com a Release publicada."""
    m = re.search(r'repo:\s*"([^"/]+)/([^"]+)"', ler(SITE / "assets/js/config.js"))
    if not m:
        return
    base = "https://%s.github.io/%s/" % (m.group(1).lower(), m.group(2))
    o = ['<?xml version="1.0" encoding="UTF-8"?>', '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:media="http://search.yahoo.com/mrss/">', "<channel>",
         "<title>Elementais: Erddran</title>", "<link>%s</link>" % base, "<description>Versões novas do jogo | New versions of the game</description>",
         '<atom:link href="%schangelog/feed.xml" rel="self" type="application/rss+xml"/>' % base]
    for v in [v for v in vs if data_de(v)][:10]:
        t, url = dupla(v.get("titulo", "")), base + "changelog/%s.html" % v["id"]
        capa = imagem(v, v["capa"]) if v.get("capa") else None
        o += ["<item>", "<title>%s</title>" % html.escape("%s: %s | %s" % (nome_versao(v["id"]), t[0], t[1]), quote=False), "<link>%s</link>" % url,
              '<guid isPermaLink="true">%s</guid>' % url, "<pubDate>%s</pubDate>" % email.utils.format_datetime(data_de(v))]
        if capa:
            o.append('<media:content url="%s" medium="image"/>' % (base + (capa[3] or capa[0])))
        o += ["<description><![CDATA[%s<hr>%s]]></description>" % (resumo_email(v, 0), resumo_email(v, 1)), "</item>"]
    gravar(PAGINAS / "feed.xml", "\n".join(o + ["</channel>", "</rss>", ""]))


def montar():
    vs = [carregar(p) for p in sorted(DADOS.glob("*.txt"))]
    agora = dt.datetime.now(dt.timezone.utc)
    vs.sort(key=lambda v: data_de(v) or agora, reverse=True)   # sem data = a Release ainda nao saiu
    n = 0
    for v in vs:
        n += gravar(PAGINAS / (v["id"] + ".html"), pagina(v))
    feed(vs)
    lista = {v["id"]: "changelog/%s.html" % v["id"] for v in vs}
    gravar(SITE / "assets/js/changelog-lista.js", "/* gerado por ferramentas/changelog.py: versoes que tem pagina de changelog */\nwindow.CHANGELOGS = %s;\n"
           % json.dumps(lista, indent=2, ensure_ascii=False))
    h = ler(SITE / "index.html")
    for a in ("assets/js/config.js", "assets/js/changelog-lista.js", "assets/js/changelog.js", "assets/css/changelog.css"):
        h = re.sub("(" + re.escape(a) + r"\?v=)\d+", lambda m: m.group(1) + str(assinatura(SITE / a)), h)
    gravar(SITE / "index.html", h)
    cita = citacoes()
    for v in vs:
        v["avisos"] += ["citacao de referencia externa: " + m.group(0) for m in cita.finditer(ler(v["arquivo"]))]
        for a in v["avisos"]:
            print("  AVISO %s: %s" % (v["id"], a))
        if not data_de(v):
            print("  %s: pagina pronta. O botao dela aparece no site quando a Release sair" % v["id"])
    print("  %d versoes com pagina (%d arquivos mudaram)" % (len(vs), n))
    return vs


# ------------------------------------------------------------------ rascunho de uma versao nova
PESSOA = [  # primeira pessoa -> equipe (so no comeco da frase; o resto fica para a revisao)
    (r"^(Também )?(corrigi|criei|refiz|troquei|tirei|mudei|adicionei|acrescentei|aumentei|diminu[ií]|deixei|coloquei|reduzi|redesenhei|ajustei|movi|escrevi|revisei|juntei|separei|encurtei|guardei|limpei|incluí|removi)\b",
     {"corrigi": "corrigiu", "criei": "criou", "refiz": "refez", "troquei": "trocou", "tirei": "tirou", "mudei": "mudou", "adicionei": "adicionou",
      "acrescentei": "acrescentou", "aumentei": "aumentou", "diminui": "diminuiu", "diminuí": "diminuiu", "deixei": "deixou", "coloquei": "colocou",
      "reduzi": "reduziu", "redesenhei": "redesenhou", "ajustei": "ajustou", "movi": "moveu", "escrevi": "escreveu", "revisei": "revisou",
      "juntei": "juntou", "separei": "separou", "encurtei": "encurtou", "guardei": "guardou", "limpei": "limpou", "incluí": "incluiu", "removi": "removeu"}),
]
FORA = re.compile(r"\b(teste|testes|testei|verificaç|falhas?\b.*\bverific|check_|rodar\.sh|CLAUDE|script|Pasta|Versão:|commit|\.py\b|\.cs\b|\.txt\b|\.md\b|Unity|Arquivo/|Ferramentas|Resources|copie|abra|me diga|quer que|posso|você|voce|não consegui|medi\b)", re.I)
ARQUIVO = re.compile(r"\.(png|wav|sh|html|js|css|json|apk|zip|iss|exe)\b|\w/\w+/|_\w+_|^(\*\*)?(novos?|alterad[oa]s?|removid[oa]s?)\b[^.]*:", re.I)
# frase com outra primeira pessoa no meio (fiz, escolhi, meu...): sai inteira do rascunho
EU = re.compile(r"\b(eu|meu|minha|meus|minhas|comigo|fiz|escolhi|baixei|achei|usei|gerei|vi|vou|estou|tentei|encontrei|descobri|segui|copiei|rodei|conferi|consigo|pude|preciso|sugiro|recomendo|"
                r"(?:%s))\b" % "|".join(PESSOA[0][1]), re.I)
TEMA = [
    ("bugs", r"corrigi|bug|erro|falha|não aparecia|sumia|travava|conserta"),
    ("online", r"multijogador|multiplayer|online|convidad|anfitri"),
    ("som", r"\bsom\b|\bsons\b|música|trilha|\bcoro\b|\bvoz"),
    ("interface", r"\btelas?\b|menu|inventário|ícone|aviso|\bHUD\b|opç|interface|mapa na tela|card"),
    ("inimigos", r"inimig|chefe|soldado solary|esqueleto|carniçal|morcego|arqueiro|cozinheiro|carrasco|lunari|\bIA\b"),
    ("itens", r"\bitem|\bitens|espada|\barco\b|lança|armadura|poção|escudo|\banel|amuleto|drop|faca|besta"),
    ("personagem", r"hanna|classe|ladino|batedor|soldado|habilidade|árvore"),
    ("mundo", r"\bsalas?\b|mapa|área|corredor|parede|plataforma|escada|água|cenário|decora"),
    ("arte", r"sprite|quadros|animaç|desenho|arte|\bluz\b|cor\b"),
    ("plataformas", r"android|linux|windows|desempenho|instala"),
    ("balanceamento", r"dano|chance|\bvida\b|nível|%"),
]


def entregas(ini, fim):
    """Textos de entrega (os que terminam com Versao + Pasta) e imagens enviadas nas conversas, entre as duas datas."""
    a, b = ini.strftime("%Y-%m-%dT%H:%M"), fim.strftime("%Y-%m-%dT%H:%M")
    textos, fotos, vistos = [], [], set()
    for p in CONVERSAS.glob("*Elementais*/*.jsonl"):
        if p.stat().st_mtime < ini.timestamp():
            continue
        with open(p, "rb") as f:
            for l in f:
                texto = b"Pasta:" in l and b'"type":"assistant"' in l
                foto = b'"SendUserFile"' in l and b'"tool_use"' in l
                if not (texto or foto):
                    continue
                m = re.search(rb'"timestamp":"([^"]{16})', l)
                if not m or not a <= m.group(1).decode() < b:
                    continue
                try:
                    j = json.loads(l)
                except ValueError:
                    continue
                if j.get("type") != "assistant" or j.get("isSidechain"):
                    continue
                for c in j["message"].get("content") or []:
                    if c.get("type") == "text" and re.search(r"Versão", c["text"]) and "Pasta:" in c["text"]:
                        k = c["text"][:200]
                        if k not in vistos:
                            vistos.add(k)
                            textos.append((m.group(1).decode(), c["text"]))
                    elif c.get("type") == "tool_use" and c.get("name") == "SendUserFile":
                        for q in c["input"].get("files") or []:
                            if q.lower().endswith((".png", ".gif", ".webp", ".jpg")) and q not in vistos:
                                vistos.add(q)
                                fotos.append((q, c["input"].get("caption") or ""))
    return sorted(textos), fotos


def citacoes():
    """Nomes de fora (jogos, filmes, marcas) que nao podem aparecer: um por linha em Elementais-Changelog/citacoes.txt, fora do site."""
    p = RASC / "citacoes.txt"
    n = [re.escape(l.strip()) for l in ler(p).split("\n") if l.strip() and not l.startswith("#")] if p.exists() else []
    return re.compile(r"\b(%s)\b" % "|".join(n), re.I) if n else re.compile(r"$^")


def da_equipe(t):
    for reg, tab in PESSOA:
        m = re.match(reg, t, re.I)
        if m:
            t = "A equipe %s%s%s" % ("também " if m.group(1) else "", tab[m.group(2).lower()], t[m.end():])
    return t


def rascunho(ver, rel):
    datas_ = sorted((dt.datetime.strptime(r["publicada"], "%Y-%m-%dT%H:%MZ").replace(tzinfo=dt.timezone.utc), k) for k, r in (rel or {}).items())
    fim = next((d for d, k in datas_ if k == ver), dt.datetime.now(dt.timezone.utc))
    ini = max([d for d, k in datas_ if d < fim], default=fim - dt.timedelta(days=7))
    destino = RASC / (ver + ".txt")
    if destino.exists():
        print("  rascunho da %s ja existe (nao mexi nele): %s" % (ver, destino))
        return
    textos, fotos = entregas(ini, fim)
    cita = citacoes()
    grupos, ja = {}, set()
    for _, t in textos:
        t = re.sub(r"```.*?```", "", t, flags=re.S)
        for l in t.split("\n"):
            m = re.match(r"\s*(?:[-*]|\d+\.)\s+(.*)", l)
            if not m:
                continue
            x = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", m.group(1)).replace("`", "").replace("||", "/").strip()
            if ARQUIVO.search(x) or cita.search(x):
                continue
            x = " ".join(f for f in re.split(r"(?<=[.!?])\s+", da_equipe(x)) if not EU.search(f)).strip()
            if len(x) < 25 or x.endswith(":") or re.match(r"\*\*[^*]+\*\*$", x) or FORA.search(x) or x.lower() in ja:
                continue
            ja.add(x.lower())
            tema = next((k for k, r in TEMA if re.search(r, x, re.I)), "jogabilidade")
            grupos.setdefault(tema, []).append(x)
    imgs = []
    for q, leg in fotos:
        q = Path(q)
        if Image and q.is_file():
            nome = re.sub(r"[^a-z0-9]+", "-", q.stem.lower()).strip("-")
            alvo = RASC / ver / (nome + ".webp")
            alvo.parent.mkdir(parents=True, exist_ok=True)
            with Image.open(q) as im:
                if getattr(im, "n_frames", 1) > 1:
                    im.save(alvo, save_all=True, quality=62)
                else:
                    im = im.convert("RGB")
                    im.thumbnail((1600, 4000))
                    im.save(alvo, quality=88)
            imgs.append("! %s || %s || ??" % (nome, re.sub(r"\s+", " ", leg).replace("||", "/") or "??"))
    o = ["versao = " + ver]
    o += ["%s = %s" % kv for kv in ((rel or {}).get(ver) or {}).items() if kv[1]]
    o += ["titulo = ?? || ??", "resumo = ?? || ??", "capa = ??", "",
          "# RASCUNHO de %d entregas (%s a %s)." % (len(textos), ini.astimezone(FUSO).strftime("%d/%m %H:%M"), fim.astimezone(FUSO).strftime("%d/%m %H:%M")),
          "# Revisar: juntar repetidos, conferir a secao, escrever o ingles depois do ||, sempre como \"a equipe\".",
          "# Tirar toda imagem ou citacao de referencia externa: so a arte do jogo.",
          "# Todo ?? precisa ser preenchido. Depois: python ferramentas/changelog.py publicar " + ver, ""]
    if imgs:
        o += ["[imagens]"] + imgs + [""]
    for k, _, _ in SECOES:
        if grupos.get(k):
            o += ["[%s]" % k] + ["- %s || ??" % x for x in grupos[k]] + [""]
    if (JOGO / "CLAUDE.md").exists():
        notas = [l.strip() for l in ler(JOGO / "CLAUDE.md").split("\n") if re.search(r"v" + re.escape(ver) + r"(?!\d)", l)]
        if notas:
            o += ["# O que o CLAUDE.md do jogo diz desta versao (so consulta):"] + ["#   " + l[:300] for l in notas]
    gravar(destino, "\n".join(o) + "\n")
    print("  rascunho da %s: %d itens, %d imagens -> %s" % (ver, sum(map(len, grupos.values())), len(imgs), destino))


def publicar(ver, rel):
    p = RASC / (ver + ".txt")
    if not p.exists():
        sys.exit("Nao ha rascunho da %s em %s" % (ver, RASC))
    if (DADOS / p.name).exists():
        sys.exit("A %s ja esta no site: edite changelog/dados/%s" % (ver, p.name))
    falta = [n for n, l in enumerate(ler(p).split("\n"), 1) if "??" in l and not l.startswith("#")]
    if falta:
        sys.exit("Ainda faltam textos (??) nas linhas: " + ", ".join(map(str, falta)))
    cita = citacoes()
    fora = [n for n, l in enumerate(ler(p).split("\n"), 1) if cita.search(l) and not l.startswith("#")]
    if fora:
        sys.exit("Ha citacao de referencia externa nas linhas: " + ", ".join(map(str, fora)))
    v = carregar(p)
    for n in {v.get("capa", "")} | {x[0] for x in v["imagens"]}:   # so as imagens citadas vao para o site
        f = RASC / ver / (n + ".webp")
        if n and f.exists():
            (IMGS / ver).mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, IMGS / ver / f.name)
            MUDOU.append(IMGS / ver / f.name)
    # as anotacoes (#) saem das conversas: ficam no rascunho, nunca no site
    gravar(DADOS / p.name, "\n".join(l for l in ler(p).split("\n") if not l.startswith("#")))
    if rel and ver in rel:
        por_campos(DADOS / p.name, rel[ver])


def fechada():
    """Versao fechada pelo autor no jogo (GameInfo.Version); None se a pasta do jogo nao esta ao lado do site."""
    m = re.search(r'Version\s*=\s*"([^"]+)"', ler(GAMEINFO)) if GAMEINFO.exists() else None
    return m.group(1) if m else None


def tentar(ver, rel):
    """Publica o .txt que ja esta em Elementais-Changelog/<versao>.txt; se falta algo, diz o que e nao mexe no site."""
    try:
        publicar(ver, rel)
        print("  %s: changelog novo no site" % ver)
    except SystemExit as x:
        print("  %s: AINDA NAO FOI PARA O SITE. %s\n    Arrume em %s e rode de novo" % (ver, x, RASC / (ver + ".txt")))


def usar_proxima(ver, rel):
    """proxima.txt vira o changelog da versao. Devolve False se nao ha o que usar."""
    p = RASC / "proxima.txt"
    if not p.exists() or (RASC / (ver + ".txt")).exists() or (RASC / ver).exists():
        return False
    p.rename(RASC / (ver + ".txt"))
    if (RASC / "proxima").is_dir():
        (RASC / "proxima").rename(RASC / ver)
    por_campos(RASC / (ver + ".txt"), {"versao": ver})
    tentar(ver, rel)
    return True


TEXTO = {".html", ".xml", ".css", ".js", ".txt", ".md", ".py", ".bat", ".json", ".svg", ""}


def iguais(a, b):
    """Mesmo conteudo? Nos textos, CRLF e LF valem igual (o git troca um pelo outro)."""
    if not b.exists():
        return False
    x, y = a.read_bytes(), b.read_bytes()
    return x == y or (a.suffix.lower() in TEXTO and x.replace(b"\r\n", b"\n") == y.replace(b"\r\n", b"\n"))


def copiar():
    """Leva o site para a pasta do repositorio (caminho em Elementais-Changelog/repositorio.txt, fora do site). So copia o que
    mudou, nunca apaga nada e nunca mexe na .git. Devolve True se a pasta do repositorio ficou igual ao site."""
    cfg = RASC / "repositorio.txt"
    linhas = [l.strip() for l in ler(cfg).split("\n") if l.strip() and not l.startswith("#")] if cfg.exists() else []
    if not linhas:
        return False
    dest = Path(linhas[0])
    dest = (dest if dest.is_absolute() else RASC / dest).resolve()
    if not (dest / ".git").exists() or dest == SITE:
        print("\n  NAO COPIEI: esta pasta nao e a do repositorio:\n    %s\n    Arrume o caminho em %s" % (dest, cfg))
        return False
    n = 0
    try:
        for raiz, pastas, arqs in os.walk(SITE):
            pastas[:] = [p for p in pastas if p not in (".git", "__pycache__")]
            for a in arqs:
                f = Path(raiz) / a
                d = dest / f.relative_to(SITE)
                if a != ".git" and not iguais(f, d):
                    d.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copyfile(f, d)
                    n += 1
    except OSError as x:
        print("\n  A COPIA PAROU NO MEIO: %s\n    Feche o arquivo que estiver aberto e rode de novo" % x)
        return False
    topo = SITE.parent.parent
    print("\n  PASTA DO REPOSITORIO: %s\n    %s" % ("%d arquivos copiados" % n if n else "ja estava igual", dest.relative_to(topo) if topo in dest.parents else dest))
    return True


def situacao(v, copiado=False):
    """Diz se a pagina da versao mais nova esta pronta aqui e se o site publicado ja tem ela."""
    p = PAGINAS / (v["id"] + ".html")
    print("\n  PAGINA DA %s: PRONTA\n    %s" % (v["id"], p.relative_to(SITE.parent.parent)))
    m = re.search(r'repo:\s*"([^"/]+)/([^"]+)"', ler(SITE / "assets/js/config.js"))
    if not m:
        return
    url = "https://%s.github.io/%s/changelog/%s?t=%d" % (m.group(1).lower(), m.group(2), p.name, dt.datetime.now().timestamp())
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "changelog-site"}), timeout=15) as r:
            igual = r.read().decode("utf-8", "replace").replace("\r\n", "\n") == ler(p)
    except urllib.error.HTTPError as x:
        igual = None if x.code == 404 else "?"
    except Exception:
        igual = "?"
    if igual is True:
        print("  NO SITE PUBLICADO: JA ESTA NO AR")
    elif igual == "?":
        print("  NO SITE PUBLICADO: nao consegui conferir (sem internet?)")
    else:
        print("  NO SITE PUBLICADO: %s\n" % ("AINDA NAO ESTA" if igual is None else "ESTA A VERSAO ANTIGA DELA") +
              ("    Falta: no VS Code, Commit e Sync Changes\n" if copiado else
               "    Falta: 1) copiar este site para a pasta do repositorio (tudo, menos .git)\n"
               "           2) no VS Code: Commit e Sync Changes\n") +
              "    Se voce acabou de enviar, espere uns 3 minutos.")


def main():
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    arg = sys.argv[1:] or ["atualizar"]
    print("Changelogs do site")
    if arg[0] == "paginas":
        montar()
        return
    if not JOGO.is_dir():   # copia do site (a do repositorio): sem o jogo e o proxima.txt ao lado, sairia so um rascunho inutil
        sys.exit("\n  PASTA ERRADA: este e o site copiado para o repositorio.\n"
                 "  Abra o .bat que fica em 2-Projetos_Claude\\Elementais-Site\\ferramentas\n"
                 "  Ele mesmo copia o site para ca. Nada foi alterado.")
    if arg[0] in ("publicar", "rascunho") and len(arg) < 2:
        sys.exit("Diga a versao. Ex.: python ferramentas/changelog.py %s 0.4.9" % arg[0])
    rel = releases()
    if arg[0] == "publicar":
        publicar(arg[1], rel)
    elif arg[0] == "rascunho":
        rascunho(arg[1], rel)
        return
    elif arg[0] != "atualizar":
        sys.exit(__doc__)
    f = fechada() if arg[0] == "atualizar" else None
    if f and not (DADOS / (f + ".txt")).exists() and f not in (rel or {}) and not usar_proxima(f, rel) and (RASC / (f + ".txt")).exists():
        tentar(f, rel)
    nova = max(rel, key=lambda k: rel[k]["publicada"]) if rel else None   # o proxima.txt e sempre da Release mais nova
    for k, r in (rel or {}).items():
        p = DADOS / (k + ".txt")
        if p.exists():
            por_campos(p, r)
        elif arg[0] == "atualizar" and not (k == nova and usar_proxima(k, rel)):
            if (RASC / (k + ".txt")).exists():
                tentar(k, rel)
            else:
                rascunho(k, rel)
    vs = montar()
    sobe = sorted({Path(p).resolve().relative_to(SITE).as_posix() for p in MUDOU if SITE in Path(p).resolve().parents})
    print("\n  Nenhum arquivo mudou agora (o changelog ja tinha sido gerado)." if not sobe else "\n  Arquivos que mudaram:\n    " + "\n    ".join(sobe))
    copiado = copiar()
    if vs:
        situacao(vs[0], copiado)
    m = re.search(r"^\s*newsletter:\s*(`[^`]*`|\"[^\"\n]*\")", ler(SITE / "assets/js/config.js"), re.M)
    x = m.group(1).strip("`\" \n") if m else ""
    print("\n  NEWSLETTER: " + ("LIGADA" if re.search(r"https://(?:[\w-]+\.)*sibforms\.com/serve/[\w-]+", x) else
                             "NAO LIGOU. O texto colado em newsletter (config.js) nao tem o endereco do formulario do Brevo" if x else "desligada (config.js)"))


if __name__ == "__main__":
    main()
