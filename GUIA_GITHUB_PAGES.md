# Como publicar o site no GitHub Pages

Passo a passo para colocar o site do **Elementais: Erddran** no ar, de graça, em um endereço do tipo
`https://SEU-USUARIO.github.io/elementais/`.

---

## 0. O que tem nesta pasta

```
index.html               a página
.nojekyll                avisa o GitHub para servir os arquivos como estão (não apague)
assets/css/style.css     visual
assets/js/config.js      VERSÃO, DATA e LINKS DE DOWNLOAD  ← é o único arquivo que você precisa editar
assets/js/i18n.js        textos em inglês (o português está no index.html)
assets/js/main.js        animações, galeria, idioma e botões de download
assets/img/...           prints e artes do jogo
downloads/               PASTA RESERVADA para o .zip do Windows e o .apk do Android
GUIA_GITHUB_PAGES.md     este guia
```

## 1. Ver o site no seu computador (opcional)

Abrir o `index.html` com dois cliques já mostra o site, mas os botões de download ficam em "EM BREVE"
(o navegador não deixa a página conferir arquivos fora de um servidor). Para ver como vai ficar online,
abra o PowerShell **dentro da pasta do site** e rode:

```powershell
python -m http.server 8000
```

Depois acesse `http://localhost:8000` no navegador. Para parar, aperte `Ctrl+C`.

## 2. Criar a conta e o repositório

1. Crie uma conta em <https://github.com> (se ainda não tiver).
2. No canto superior direito, clique em **+** › **New repository**.
3. **Repository name:** por exemplo `elementais` (vira parte do endereço do site).
   - Se você der o nome `SEU-USUARIO.github.io`, o site fica direto em `https://SEU-USUARIO.github.io/`.
4. Marque **Public** (no plano grátis, o GitHub Pages só funciona em repositório público).
5. Não marque nenhuma opção de README/.gitignore/licença. Clique em **Create repository**.

## 3. Enviar os arquivos

### Opção A — pelo navegador (mais simples)

1. Na página do repositório recém-criado, clique em **uploading an existing file**.
2. Abra a pasta do site no Explorador de Arquivos, selecione **tudo o que está DENTRO dela**
   (`index.html`, `.nojekyll`, `assets`, `downloads`, este guia) e arraste para a página do GitHub.
   - Não arraste a pasta em si: o `index.html` precisa ficar na **raiz** do repositório.
   - O `.nojekyll` é um arquivo oculto. Se ele não aparecer, ative **Exibir › Itens ocultos** no Explorador.
3. Escreva uma mensagem (ex.: "Site v0.1") e clique em **Commit changes**.

> O envio pelo navegador aceita arquivos de até **25 MB**. Para o `.apk`/`.zip` maiores, use a opção B ou o passo 7.

### Opção B — GitHub Desktop (melhor para atualizar sempre)

1. Instale o **GitHub Desktop** (<https://desktop.github.com>) e entre com sua conta.
2. **File › Clone repository** › escolha o repositório `elementais` › escolha uma pasta no PC.
3. Copie para essa pasta todo o conteúdo do site.
4. No GitHub Desktop, escreva o resumo (ex.: "Site v0.1"), clique em **Commit to main** e depois em **Push origin**.

## 4. Ligar o GitHub Pages

1. No repositório, abra **Settings** (engrenagem, no menu de cima).
2. Na barra lateral, clique em **Pages**.
3. Em **Build and deployment › Source**, escolha **Deploy from a branch**.
4. Em **Branch**, escolha **main** e a pasta **/ (root)**. Clique em **Save**.
5. Espere de 1 a 3 minutos e recarregue a página de Settings › Pages: aparece
   **"Your site is live at https://SEU-USUARIO.github.io/elementais/"**. Pronto!

O progresso da publicação aparece na aba **Actions** (um círculo amarelo = publicando, ✔ verde = no ar).

## 5. Colocar os jogos para download

1. Gere os builds no Unity:
   - **Windows:** *File › Build Settings › Windows* › Build. Compacte **a pasta inteira** do build em
     `Elementais-Erddran-Windows.zip`.
   - **Android:** *File › Build Settings › Android* › Build → renomeie para `Elementais-Erddran.apk`.
2. Coloque os dois arquivos na pasta `downloads/` do repositório (pelo navegador: entre na pasta
   `downloads` no GitHub › **Add file › Upload files**; pelo GitHub Desktop: copie e faça Commit + Push).
3. O site percebe sozinho: os botões trocam de "EM BREVE" para "BAIXAR" e mostram o tamanho.

## 6. Lançar uma versão nova

1. Troque os arquivos em `downloads/` (mesmos nomes).
2. Edite `assets/js/config.js` (dá para editar direto no GitHub: abra o arquivo › ícone de lápis):
   ```js
   versao: "0.2",
   data: "2027-01-15",
   ```
3. **Commit changes**. Em 1 a 3 minutos o site atualiza (se não aparecer, recarregue com `Ctrl+F5`).

## 7. Builds maiores que 100 MB (GitHub Releases)

O GitHub não aceita arquivos acima de 100 MB dentro do repositório. Nesse caso:

1. No repositório, clique em **Releases** (coluna da direita) › **Create a new release**.
2. Em **Choose a tag**, digite `v0.1` e clique em **Create new tag**. Dê um título (ex.: "Elementais v0.1").
3. Arraste o `.zip` e o `.apk` para a área **Attach binaries** (aceita até 2 GB por arquivo). **Publish release**.
4. Clique com o botão direito no arquivo publicado › **Copiar endereço do link**.
5. Cole no `config.js`, no campo `link` da plataforma, e preencha o `tamanho`:
   ```js
   windows: {
     arquivo: "downloads/Elementais-Erddran-Windows.zip",
     link: "https://github.com/SEU-USUARIO/elementais/releases/download/v0.1/Elementais-Erddran-Windows.zip",
     tamanho: "180 MB",
     ...
   ```
   Com `link` preenchido, o botão usa o Release e ignora a pasta `downloads/`.

## 8. Extras (opcional)

- **Trailer:** suba o vídeo no YouTube e coloque o código dele em `trailer` no `config.js`
  (em `youtube.com/watch?v=ABC123xyz`, o código é `ABC123xyz`). Ele aparece embaixo da galeria.
- **Link do GitHub no rodapé:** preencha `github` no `config.js`.
- **Domínio próprio** (ex.: `elementais.com.br`): Settings › Pages › **Custom domain**, digite o domínio e
  siga as instruções de DNS do GitHub no seu provedor de domínio. Marque **Enforce HTTPS** quando liberar.
- **Prints novos:** troque os PNG em `assets/img/prints/` mantendo os nomes (1280×720 para as grandes,
  640×360 para as `_mini`).

## 9. Problemas comuns

| Problema | Solução |
|---|---|
| Página 404 no endereço | Confira se o `index.html` está na raiz do repositório (não dentro de uma pasta) e se o Pages está em `main` / `(root)`. Espere uns minutos. |
| Imagens não aparecem | O GitHub diferencia maiúsculas de minúsculas: o nome do arquivo tem que ser igual ao do HTML. |
| Botão continua "EM BREVE" | O nome do arquivo em `downloads/` precisa ser igual ao do `config.js`. Recarregue com `Ctrl+F5`. |
| Mudança não aparece | Espere o ✔ verde na aba **Actions** e recarregue com `Ctrl+F5`. |
| Windows diz que o app "pode ser perigoso" | Normal para jogos sem assinatura digital: "Mais informações" › "Executar assim mesmo". |
| Android não instala o APK | Permita "Instalar apps desconhecidos" para o navegador/gerenciador de arquivos usado. |
