# Elementais: Erddran — site oficial

Site estático (HTML, CSS e JavaScript puros, sem instalar nada) para apresentar o jogo e distribuir as versões
para **Windows** e **Android**. Feito para o **GitHub Pages**.

- Publicar: veja **[GUIA_GITHUB_PAGES.md](GUIA_GITHUB_PAGES.md)**.
- Jogos para baixar: **Releases** do GitHub. O site mostra sozinho a release mais recente (versão, data,
  tamanho). Para conferir um envio, abra o site com **`?status`** no fim do endereço (guia, passo 6).
- **Multiplayer (beta)**: aba própria nos downloads. Publique as releases dele com a tag começando por
  **`mp-v`** (ex.: `mp-v0.1.0`); elas nunca aparecem na versão offline, e as tags normais (`v0.3.18`) nunca
  aparecem no multiplayer. Pode marcar como *pre-release* no GitHub.
- Repositório das Releases, nomes dos arquivos, reserva e trailer: **`assets/js/config.js`**.
- Textos em inglês: `assets/js/i18n.js` (o português está no `index.html`).

As imagens em `assets/img/` saem da arte do próprio jogo (sprites, fundos das áreas, cartões, retratos e
salas montadas a partir do mapa), ampliadas em múltiplos inteiros para não borrar o pixel.
