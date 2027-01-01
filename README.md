# Elementais: Erddran — site oficial

Site estático (HTML, CSS e JavaScript puros, sem instalar nada) para apresentar o jogo e distribuir as versões
para **Windows** e **Android** (o **Linux** está pronto, mas escondido: `visivel: false` no `config.js`). Feito para o **GitHub Pages**.

- Publicar: veja **[GUIA_GITHUB_PAGES.md](GUIA_GITHUB_PAGES.md)**.
- Jogos para baixar: **Releases** do GitHub. O site mostra sozinho a release mais recente (versão, data,
  tamanho). Para conferir um envio, abra o site com **`?status`** no fim do endereço (guia, passo 6).
- Versão única (offline + multiplayer, em beta): toda release publicada aparece nos downloads, inclusive as
  marcadas como *pre-release*. Tags antigas `mp-v…` contam como versão normal.
- Newsletter: desligada até `newsletter` ser preenchido no `config.js` (guia, passo 10). O e-mail sai de `changelog/feed.xml`, feito pelo `changelog.py`.
- Contador de downloads nos botões das plataformas: vem do GitHub e desconta os números de `contador` no `config.js`.
- Baixar: um botão por plataforma visível (hoje Windows e Android) trocam o painel e o histórico; o histórico só lista as releases que
  têm o arquivo da plataforma escolhida. O site abre na plataforma do visitante.
- Histórico: as 5 versões mais novas da plataforma em "Versões recentes", o resto em "Versões antigas".
- Changelogs: uma mini-tela por versão, aberta pelo histórico (conteúdo em `changelog/<versão>.html`), geradas por `ferramentas/changelog.py` a partir de `changelog/dados/`
  (guia, passo 9).
- Repositório das Releases, nomes dos arquivos, reserva e trailer: **`assets/js/config.js`**.
- Textos em inglês: `assets/js/i18n.js` (o português está no `index.html`).

As imagens em `assets/img/` saem da arte do próprio jogo (sprites, fundos das áreas, cartões, retratos e
salas montadas a partir do mapa), ampliadas em múltiplos inteiros para não borrar o pixel.

Personagens, topo e salão têm duas versões: `.png` (parada) e `.webp` (animada). O site usa a animada, menos
para quem pediu menos movimento no sistema; ao trocar uma, troque as duas.
