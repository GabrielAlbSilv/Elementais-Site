# Pasta de downloads

Coloque aqui os arquivos do jogo com **exatamente** estes nomes (ou troque os nomes em `assets/js/config.js`):

| Plataforma | Nome do arquivo                    |
|------------|------------------------------------|
| Windows    | `Elementais-Erddran-Windows.zip`   |
| Android    | `Elementais-Erddran.apk`           |

- **Windows:** compacte em `.zip` a pasta inteira do build (o `.exe`, a pasta `*_Data`, o `UnityPlayer.dll` e o resto). Só o `.exe` sozinho não abre.
- **Android:** o `.apk` gerado pelo Unity (*File › Build Settings › Android › Build*).

O site confere sozinho se o arquivo está aqui: enquanto não estiver, o botão mostra **EM BREVE**. Quando estiver, o botão vira **BAIXAR** e mostra o tamanho.

> **Limite do GitHub:** cada arquivo pode ter no máximo **100 MB** (o GitHub avisa a partir de 50 MB). Se o build for maior, publique-o em um **Release** do repositório e cole o link no campo `link` do `config.js` (veja o passo 7 do `GUIA_GITHUB_PAGES.md`).

A cada versão nova: troque os arquivos aqui e atualize `versao` e `data` no `assets/js/config.js`.
