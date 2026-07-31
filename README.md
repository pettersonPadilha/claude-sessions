# Sessoes do Claude

App desktop (Next.js dentro de um shell Electron) que lista as sessões do Claude
Code salvas em `~/.claude/projects` e permite limpá-las.

## O que mostra

Para cada sessão: primeira mensagem do usuário como título, projeto (`cwd`),
branch do git, data da última atividade, tamanho em disco e um aviso
`em uso agora?` quando o arquivo foi tocado nos últimos 10 minutos — útil para
não apagar a sessão que está aberta.

O tamanho soma o `.jsonl` e a pasta de anexos homônima, quando existe. Sessões
de sub-agente (sidechains) ficam dentro dessa pasta e são contabilizadas na
sessão que as gerou, não listadas separadamente.

## Renomear

Duplo clique no título (ou o botão **Renomear**) abre a edição inline com o
texto já selecionado — Enter salva, Esc cancela, campo vazio volta ao título da
conversa. O apelido aparece no lugar do título e o original fica visível como
`era: ...`.

O nome é gravado **no formato do próprio Claude Code**, então aparece também no
`/resume`: uma linha
`{"type":"custom-title","customTitle":"...","sessionId":"..."}` anexada ao final
do `.jsonl` da sessão, que é exatamente o que o CLI faz ao renomear. Vale sempre
a última linha desse tipo; título vazio limpa o apelido.

Só fazemos **append** de uma linha bem formada — o arquivo nunca é reescrito. O
título é sanitizado (sem quebra de linha, aspas ou barra invertida) porque o CLI
extrai esse campo com a regex `"customTitle":"([^"]+)"` ao montar a lista do
`/resume`, e um escape ali quebraria a leitura dele.

Na listagem, a precedência segue a do `/resume`: `custom-title`, depois
`ai-title` (título gerado pela IA), depois a primeira mensagem.

## Exclusão em dois passos

- **Mover para a lixeira**: o arquivo sai de `~/.claude/projects` e vai para
  `~/.claude/sessions-trash`, preservando a estrutura de projeto. Reversível
  pela aba Lixeira.
- **Apagar de vez**: só na aba Lixeira, com confirmação. Aí sim sai do disco.

A lixeira fica **fora** de `~/.claude/projects` de propósito: qualquer pasta ali
dentro é interpretada pelo Claude Code como um projeto.

## Visual

A paleta é a do tema padrão do Fulgor (`--canvas: #0d0b12`, painéis, bordas e
`--muted` iguais), com o accent trocado pelo laranja do Claude (`#d97757`) no
lugar do `#ff9d47` original. As variáveis ficam em `app/globals.css` e são
expostas ao Tailwind por `@theme inline`.

A janela é **frameless**: a barra de título é `components/title-bar.tsx`, com os
botões redondos na ordem minimizar/maximizar/fechar, arrasto por
`-webkit-app-region` e duplo clique para maximizar. O `<select>` também é
próprio (`components/select.tsx`) — o popup nativo ignora o CSS da página no
Linux e sai com a cara do GTK.

## Rodar em desenvolvimento

```bash
pnpm dev                 # http://localhost:3000, no navegador
pnpm dev:electron        # abre a janela do Electron apontando para o dev server
```

## Gerar e instalar o .deb

```bash
pnpm dist:linux
sudo apt install --reinstall ./release/claude-sessions_0.1.0_amd64.deb
```

A janela aberta não recarrega sozinha depois de um rebuild — fechar e abrir de
novo.

## Detalhes do empacotamento

Três armadilhas resolvidas, todas anotadas no código:

1. `extraResources` do electron-builder **filtra `node_modules`** — o servidor
   Next é copiado pelo hook `afterPack` (`scripts/after-pack.js`).
2. `fs.cp({ dereference: false })` reescreve symlink relativo como absoluto, o
   que faria o pacote instalado apontar de volta para a pasta de build. A cópia
   usa `cp -a` (`scripts/copy-tree.js`).
3. O Node embutido no Electron resolve módulos com `--preserve-symlinks`, e a
   árvore `.pnpm` do standalone quebra (`Cannot find module '@swc/helpers/...'`).
   Por isso o `.npmrc` fixa `node-linker=hoisted`.

Para depurar o pacote: `CLAUDE_SESSIONS_PORT=3314 claude-sessions` fixa a porta
do servidor interno, que por padrão é efêmera.
