/* =====================================================================
   CONFIGURACAO DO SITE
   ---------------------------------------------------------------------
   VERSOES NOVAS: publique uma Release no GitHub (repositorio abaixo) com
   o .zip e o .apk anexados. O site le sozinho a release mais recente:
   versao (nome da tag, ex.: v0.3), data, tamanho e link de cada arquivo.
   Nao precisa mexer neste arquivo a cada versao.
   Para conferir se subiu certo: abra o site com ?status no fim do
   endereco (ex.: .../Elementais-Site/?status).

   Se o GitHub nao responder, o site usa a reserva abaixo: versao/data,
   "link" ou o arquivo na pasta downloads/.
   ---------------------------------------------------------------------
   Downloads: coloque os arquivos na pasta  downloads/  com os nomes de
   "arquivo" abaixo (ou mude os nomes aqui). O site confere sozinho se o
   arquivo existe: se nao existir, o botao aparece como "EM BREVE".
   Arquivo maior que 100 MB nao cabe no GitHub: suba em um Release e cole
   o link em "link" (ele ganha do "arquivo").
   ===================================================================== */
window.ELEMENTAIS = {
  releases: {
    repo: "GabrielAlbSilv/Elementais-Site"   // <usuario>/<repositorio> das Releases; vazio = nao consulta o GitHub
  },

  // reserva (so quando o GitHub nao responde)
  versao: "0.1",
  data: "2026-12-07",                 // AAAA-MM-DD da versao publicada

  downloads: {
    windows: {
      padrao: "windows.*\\.zip$",     // nome do arquivo na Release (expressao regular, sem diferenciar maiusculas)
      arquivo: "downloads/Elementais-Erddran-Windows.zip",
      link: "https://github.com/GabrielAlbSilv/Elementais-Site/releases/download/v0.2/Elementais-Erddran-Windows.zip",                       // ex.: https://github.com/<usuario>/<repo>/releases/download/v0.1/Elementais-Windows.zip
      tamanho: "43.4 MB",                    // ex.: "85 MB" (vazio = o site tenta descobrir sozinho)
      requisitos: { pt: "Windows 10 / 11 (64 bits)", en: "Windows 10 / 11 (64-bit)" }
    },
    android: {
      padrao: "\\.apk$",
      arquivo: "downloads/Elementais-Erddran.apk",
      link: "https://github.com/GabrielAlbSilv/Elementais-Site/releases/download/v0.2/Elementais-Erddran.apk",
      tamanho: "41.5 MB",
      requisitos: { pt: "APK · Android", en: "APK · Android" }
    }
  },

  // MULTIPLAYER (BETA): aba propria nos downloads. Publique as releases do multiplayer com a tag comecando por
  // "mp-v" (ex.: mp-v0.1.0, mp-v0.1.1). Releases com essa tag NUNCA aparecem na versao offline, e as tags normais
  // (v0.3.18...) nunca aparecem no multiplayer. Pode marcar a release como "pre-release" no GitHub (o site mostra igual).
  multiplayer: {
    tag: "mp-v",                      // comeco da tag das releases do multiplayer (sem diferenciar maiusculas)
    downloads: {
      windows: { padrao: "windows.*\\.zip$", requisitos: { pt: "Windows 10 / 11 (64 bits)", en: "Windows 10 / 11 (64-bit)" } },
      android: { padrao: "\\.apk$", requisitos: { pt: "APK · Android", en: "APK · Android" } }
    }
  },

  trailer: "",                        // ID de um video do YouTube (ex.: "dQw4w9WgXcQ"); vazio = sem trailer
  github: ""                          // link do repositorio (aparece no rodape); vazio = escondido
};
