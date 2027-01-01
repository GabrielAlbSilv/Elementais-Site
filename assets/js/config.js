/* =====================================================================
   CONFIGURACAO DO SITE
   ---------------------------------------------------------------------
   VERSOES NOVAS: publique uma Release no GitHub (repositorio abaixo) com
   o .zip (Windows), o .apk (Android) e o .tar.gz (Linux) anexados. O site le sozinho a release mais recente:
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
  versao: "0.4.7",
  data: "2026-12-24",                 // AAAA-MM-DD da versao publicada

  downloads: {
    windows: {
      padrao: "windows.*\\.zip$",     // nome do arquivo na Release (expressao regular, sem diferenciar maiusculas)
      arquivo: "downloads/Elementais-Erddran-Windows.zip",
      link: "https://github.com/GabrielAlbSilv/Elementais-Site/releases/latest/download/Elementais-Erddran-Windows.zip",   // "latest" = sempre a release mais nova
      tamanho: "",                       // vazio: com "latest" o tamanho muda a cada versao
      requisitos: { pt: "Windows 10 / 11 (64 bits)", en: "Windows 10 / 11 (64-bit)" }
    },
    android: {
      padrao: "\\.apk$",
      arquivo: "downloads/Elementais-Erddran.apk",
      link: "https://github.com/GabrielAlbSilv/Elementais-Site/releases/latest/download/Elementais-Erddran.apk",
      tamanho: "",
      requisitos: { pt: "APK · Android", en: "APK · Android" }
    },
    linux: {
      visivel: false,                 // Linux ESCONDIDO no site (botao, card e etiqueta da capa). Para voltar a mostrar: true
      padrao: "linux.*\\.tar\\.gz$",  // Elementais-Erddran-Linux.tar.gz, do menu Gerar Executavel (Linux)
      desde: "0.4.6",                 // primeira versao com Linux: antes dela o botao fica "EM BREVE" e explica
      arquivo: "downloads/Elementais-Erddran-Linux.tar.gz",
      link: "https://github.com/GabrielAlbSilv/Elementais-Site/releases/latest/download/Elementais-Erddran-Linux.tar.gz",
      tamanho: "",
      requisitos: { pt: "64 bits (x86_64) · Ubuntu 22.04 ou mais novo", en: "64-bit (x86_64) · Ubuntu 22.04 or newer" }
    }
  },

  // CONTADOR DE DOWNLOADS (botoes das plataformas): soma o que o GitHub conta em todas as Releases, menos os numeros abaixo.
  // Estes sao os downloads que ja existiam em 01/01/2027 (testes da equipe): por isso o contador comecou do zero.
  // Baixou uma versao para testar? Some aqui (versao nova = linha nova, com o nome da tag). Zerar de novo: numeros de hoje.
  contador: {
    "v.0.5.0": { windows: 1, android: 2 },
    "0.4.9": { windows: 1, android: 1 },
    "0.4.8": { windows: 1, android: 2 },
    "0.4.7": { windows: 1, android: 4, linux: 1 },
    "0.4.6": { windows: 1, android: 2, linux: 1 },
    "v.0.4.5": { windows: 2, android: 3 },
    "v.0.4.2": { windows: 2, android: 1 },
    "v.0.4.0": { windows: 1, android: 2 },
    "v.0.3.19": { windows: 1, android: 4 },
    "mp-v0.1.0": { windows: 0, android: 3 },
    "0.3.10": { windows: 2, android: 3 },
    "v.0.3.18": { windows: 6, android: 8 },
    "v.0.3.17": { windows: 1, android: 3 },
    "v.0.3.14": { windows: 1, android: 3 },
    "v.0.3.13": { windows: 1, android: 3 },
    "v.0.3.12": { windows: 1, android: 3 },
    "v.0.3.11": { windows: 1, android: 2 },
    "v0.2": { windows: 1, android: 3 },
    "v0.1": { windows: 1, android: 4 }
  },

  // NEWSLETTER (cadastro de e-mail embaixo dos downloads): cole ENTRE OS DOIS ACENTOS GRAVES o codigo do formulario do
  // Brevo, inteiro (HTML, Simple HTML ou Iframe) ou so o endereco dele (https://....sibforms.com/serve/...). O site acha o
  // endereco sozinho. Vazio = o cadastro nem aparece. Nunca cole aqui a chave da API. Passo a passo: GUIA, passo 10.
  newsletter: ``,

  trailer: "",                        // ID de um video do YouTube (ex.: "dQw4w9WgXcQ"); vazio = sem trailer
  github: ""                          // link do repositorio (aparece no rodape); vazio = escondido
};
