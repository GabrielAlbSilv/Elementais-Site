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
changelog/               uma página por versão (geradas); os textos ficam em changelog/dados/
ferramentas/             gerador dos changelogs
downloads/               PASTA RESERVADA para o .zip do Windows, o .apk do Android e o .tar.gz do Linux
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

## 5. Colocar os jogos para download (GitHub Releases)

Os jogos ficam nas **Releases** do repositório (aceitam até 2 GB por arquivo). O site lê sozinho a release mais
recente: versão, data, tamanho e link de cada arquivo. Não precisa editar nada no site.

1. Gere os builds no Unity:
   - **Windows:** *File › Build Settings › Windows* › Build. Compacte **a pasta inteira** do build em
     `Elementais-Erddran-Windows.zip`.
   - **Android:** *File › Build Settings › Android* › Build → renomeie para `Elementais-Erddran.apk`.
   - **Linux (escondido no site por enquanto):** para o botão e o card voltarem, troque `visivel: false` por
     `visivel: true` em `assets/js/config.js` (bloco `linux`). Para gerar o arquivo: no Unity, *Elementais › Gerar Executável (Linux)*. Use o
     `Elementais-Erddran-Linux.tar.gz` como sai, sem renomear nem recompactar em `.zip`.
2. No repositório, clique em **Releases** (coluna da direita) › **Draft a new release**.
3. Em **Choose a tag**, digite a versão (ex.: `v0.3`) e clique em **Create new tag**. Título: "Elementais v0.3".
4. Arraste o `.zip`, o `.apk` e o `.tar.gz` para **Attach binaries**. **Espere as barras de envio terminarem** e só então
   clique em **Publish release**.

O nome da tag vira a versão do site (`v0.3` → "Versão 0.3"). Os arquivos são reconhecidos pelo nome: o do Windows
precisa ter "windows" e terminar em `.zip`; o do Android terminar em `.apk`; o do Linux ter "linux" e terminar em `.tar.gz` (padrões em `assets/js/config.js`).
Se uma release sair sem o arquivo de uma plataforma, o botão dela continua oferecendo a versão anterior e avisa isso
embaixo do botão. O histórico de cada plataforma só mostra as releases que têm o arquivo dela.

## 6. Conferir se a versão nova subiu certo

Abra o site com **`?status`** no fim do endereço, por exemplo
`https://SEU-USUARIO.github.io/Elementais-Site/?status`, e role até **Baixar**. Aparece o painel
**Conferência da release**:

- ✓ / ✗ para cada arquivo: se está na release mais recente e se o envio terminou (um envio interrompido
  aparece como incompleto);
- tamanho comparado com a versão anterior (diferença grande = talvez seja o build errado) e aviso se o arquivo
  for idêntico ao da versão anterior;
- a versão que o site está mostrando para os visitantes;
- **arraste o `.zip`/`.apk`/`.tar.gz` do seu PC** na área tracejada: o navegador calcula o SHA-256 e compara com o do
  GitHub. "✓ igual ao arquivo do PC" = o que subiu é exatamente o seu arquivo. Se for o de uma versão antiga,
  o painel diz qual. Nada é enviado: a conta é feita no próprio navegador.

O site guarda a última resposta do GitHub no navegador e consulta de novo depois de 5 minutos; no painel, **Consultar de novo** busca na hora.

## 7. Sem internet / sem Releases (reserva)

Se o GitHub não responder, o site mostra a última resposta que o navegador guardou. Se não houver nenhuma, usa o `assets/js/config.js`: `versao` e `data`, o `link` de cada plataforma
(se preenchido) ou o arquivo na pasta `downloads/` (até 100 MB, que é o limite do GitHub dentro do repositório).

## 8. Extras (opcional)

- **Trailer:** suba o vídeo no YouTube e coloque o código dele em `trailer` no `config.js`
  (em `youtube.com/watch?v=ABC123xyz`, o código é `ABC123xyz`). Ele aparece embaixo da galeria.
- **Link do GitHub no rodapé:** preencha `github` no `config.js`.
- **Domínio próprio** (ex.: `elementais.com.br`): Settings › Pages › **Custom domain**, digite o domínio e
  siga as instruções de DNS do GitHub no seu provedor de domínio. Marque **Enforce HTTPS** quando liberar.
- **Prints novos:** troque os PNG em `assets/img/prints/` mantendo os nomes (1280×720 para as grandes,
  640×360 para as `_mini`).

## 9. Changelogs

O histórico mostra as **5 versões mais novas** de cada plataforma em "Versões recentes" e o resto em "Versões antigas".
Cada versão tem um botão **Changelog**, que abre a mini-tela dela por cima do site. O botão só aparece quando `changelog/<versão>.html` existe.
Link direto para uma versão: endereço do site + `#changelog-0.4.8`.

**Só entra arte do jogo.** Nenhuma imagem de referência e nenhuma citação a outros jogos ou obras. Os nomes proibidos ficam em
`2-Projetos_Claude/Elementais-Changelog/citacoes.txt` (um por linha, fora do site): o script recusa publicar e avisa se achar algum.

**Versão nova: a página sai sozinha.** Cada entrega do jogo anota o que mudou em `2-Projetos_Claude/Elementais-Changelog/proxima.txt`.
Quando você manda **fechar a versão** (subir o número), o Claude roda o gerador e a página fica pronta na pasta do site, antes mesmo da Release.
O que você faz:

1. No VS Code, na pasta do repositório: **Commit** e **Sync Changes**. O gerador já copiou o site para ela.
2. Publique a Release, como no passo 5. O botão **Changelog** aparece sozinho na linha dela, com a data e as plataformas.
3. Com a newsletter ligada (passo 10): depois da Release, abra o `.bat` e faça Commit e Sync Changes mais uma vez. É isso que dispara o e-mail.

A ordem dos passos 1 e 2 não importa. A tag da Release precisa ter o mesmo número da versão do jogo.

**Fazer sem o Claude:** dois cliques em `ferramentas/Atualizar changelogs.bat`, **o da pasta `2-Projetos_Claude`** (o da pasta do repositório só avisa PASTA ERRADA). Ele faz tudo de uma vez, copia o site para a pasta do repositório (só o que mudou; não apaga nada nem mexe na `.git`) e, no fim, lista os arquivos que mudaram
no site. Pode abrir quantas vezes quiser: sem novidade, não muda nada.
No fim ele diz se a página da versão mais nova está pronta na pasta e se ela **já está no site publicado**.
O caminho da pasta do repositório fica em `Elementais-Changelog/repositorio.txt`. Mudou a pasta de lugar: corrija ali.

- Se aparecer **AINDA NÃO FOI PARA O SITE**, ele diz as linhas com problema (texto em `??` ou citação proibida). Arrume no arquivo indicado e abra o
  `.bat` de novo.
- Se uma Release saiu e não havia `proxima.txt`, ele escreve um **rascunho** em `Elementais-Changelog/<versão>.txt`, tirado das conversas do projeto.
  Preencha os `??` (ou peça ao Claude: "revise o rascunho do changelog da 0.5.0") e abra o `.bat` de novo.

**Corrigir um texto já publicado:** edite `changelog/dados/<versão>.txt` e rode o `.bat`. Não edite os `.html` de `changelog/`:
eles são refeitos a cada vez.

Formato do `.txt`: `[secao]`, uma mudança por linha (`- **Título.** texto || **Title.** text`) e imagens em `[imagens]`
(`! nome || legenda || caption`), com o arquivo em `assets/img/changelog/<versão>/nome.webp`. Seções: `personagem`, `jogabilidade`, `itens`,
`inimigos`, `mundo`, `arte`, `interface`, `som`, `online`, `balanceamento`, `bugs`, `plataformas`.

Precisa do Python instalado; as imagens também precisam do Pillow (`pip install pillow`).

## 10. Newsletter (e-mail a cada versão nova)

O site só tem o campo de cadastro. Quem guarda os e-mails, pede a confirmação e envia é o **Brevo** (plano grátis: 300 e-mails por dia).
Enquanto `newsletter` estiver vazio no `config.js`, o campo não aparece para ninguém. Os nomes dos menus do Brevo podem mudar um pouco.

**Ligar (uma vez só):**

1. Crie a conta em `brevo.com` e uma **lista** de contatos, por exemplo "Elementais".
2. Crie um **formulário de cadastro** (Sign-up form): só o campo de e-mail (`EMAIL`), ligado a essa lista, com **confirmação dupla**
   (Double confirmation) e **sem CAPTCHA** (com ele o campo do site não funciona).
3. Na parte de compartilhar, copie o código do formulário **inteiro**. O **Iframe** é o mais fácil (uma linha só); HTML e Simple HTML também servem.
4. Cole em `newsletter` no `assets/js/config.js` da pasta `2-Projetos_Claude`, **entre os dois acentos graves** (`` ` ` ``). O site acha o endereço
   sozinho. Abra o `.bat`: no fim ele diz **NEWSLETTER: LIGADA**. Depois, Commit e Sync Changes. O campo aparece embaixo dos downloads.
   Nunca cole a chave da API: o site é público.
5. **Teste com o seu e-mail:** cadastre-se no site, confirme pelo link e veja se ele entrou na lista.
6. No Brevo, em Integrações, crie uma **RSS Campaign** com o endereço do site + `changelog/feed.xml`, a mesma lista e conferência diária. Comece com
   **salvar como rascunho**, para ver o primeiro e-mail antes de ele sair; gostou, troque para envio automático.

**A cada versão nova:** publique a Release, abra o `.bat` de novo e faça Commit e Sync Changes. Só aí a versão entra no `feed.xml`, para o e-mail nunca
chegar antes do download. O texto sai do changelog: resumo e até 6 mudanças, em português e inglês, com o link da página.

**Bom saber:**

- Se a RSS Campaign não estiver liberada na sua conta, crie uma campanha comum e cole o resumo da versão: o cadastro funciona igual.
- Sem domínio próprio, o Brevo troca o remetente do Gmail por um endereço dele (`...brevosend.com`), e há mais chance de cair no spam. Domínio próprio resolve.
- O remetente aparece para quem recebe: use um e-mail do jogo, não o pessoal.
- Mais de 300 inscritos: o plano grátis não envia para todos no mesmo dia.

## 11. Problemas comuns

| Problema | Solução |
|---|---|
| Página 404 no endereço | Confira se o `index.html` está na raiz do repositório (não dentro de uma pasta) e se o Pages está em `main` / `(root)`. Espere uns minutos. |
| Imagens não aparecem | O GitHub diferencia maiúsculas de minúsculas: o nome do arquivo tem que ser igual ao do HTML. |
| Botão continua "EM BREVE" | O nome do arquivo em `downloads/` precisa ser igual ao do `config.js`. Recarregue com `Ctrl+F5`. |
| Mudança não aparece | Espere o ✔ verde na aba **Actions** e recarregue com `Ctrl+F5`. |
| Mudou um `.js` ou `.css` do site | Aumente o número `?v=` dele no `index.html`: quem estiver com a página antiga guardada recarrega sozinho. |
| Windows diz que o app "pode ser perigoso" | Normal para jogos sem assinatura digital: "Mais informações" › "Executar assim mesmo". |
| Android não instala o APK | Permita "Instalar apps desconhecidos" para o navegador/gerenciador de arquivos usado. |
