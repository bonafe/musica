# AGENTS.md

Guia para agentes de IA (Claude, Codex, Gemini etc.) e pessoas que trabalham neste repositório. É a **única fonte**: o `CLAUDE.md` só importa este arquivo. Edite aqui.

## O que é este projeto

Aplicativo de violão. PWA mobile-first, em português, que funciona offline.

Mostra progressões no violão: diagramas de acordes em sequência, com metrônomo, e tem um afinador pelo microfone, com a onda do som. Outros instrumentos estão previstos (spec §14). **A coerência com as boas práticas do violão é o requisito principal.** O domínio está em `docs/especificacao.md`; este arquivo é só o mapa de arquitetura e convenções.

## Princípios

- **Local-first, sem backend.** Os dados da pessoa ficam no aparelho dela. Nada sai sem ação explícita (exportar, compartilhar).
- **Offline é requisito**, não extra.
- **Sem build.** Vanilla JS (ES modules nativos), CSS puro, HTML. Sem framework de terceiros, bundler, `package.json` ou dependências npm no app.
- **Nunca CDN.** Biblioteca de terceiros é copiada para `vendor/<nome>/`, com um `README.md` que registra origem, versão ou commit, hash e licença.
- **Simples primeiro.** Não crie abstração, camada ou dependência antes de haver necessidade.

## Estrutura

```
index.html                  página de apresentação (sem service worker próprio)
src/html/                   o app (PWA)
  index.html  manifest.json  sw.js  precache.json (gerado)
  css/  icons/
  dados/                    catálogo de formas e progressões (JSON)
  js/dominio/               teoria, formas, regras do violão, progressões, compasso (puro)
  js/dominio/sinal/         análise de som (puro): janelas, altura, analisadores
  js/audio/                 Web Audio: metrônomo, captura do microfone, escuta
  js/instrumentos/          um perfil por instrumento (hoje violao.js)
  js/componentes/           <diagrama-acorde>, <sequencia-acordes>, <controle-metronomo>,
                            <painel-escuta>, <mostrador-afinador>, <visor-onda>,
                            <visor-espectro> (ainda sem tela)
  js/telas/                 <tela-progressoes>, <tela-acordes>, <tela-afinador>: ligam as partes
  js/db/                    ainda não existe; quando houver dado da pessoa, só ele fala com o banco
  vendor/ultima/            cópia do UltimaJS
docs/especificacao.md       spec viva
tests/                      testes de navegador sem dependências + run.sh
tools/gerar_precache.py     gera a lista do cache offline
temp/                       downloads e gerados, fora do git, índice em temp/LEIA-ME.md
```

Publicação: GitHub Pages a partir do branch `main`.

## Violão

- Forma nova ou alterada em `dados/formas_acordes.json` precisa passar nas regras da spec (§3 e §4) **e** ser tocada por uma pessoa antes de publicar.
- Não relaxe uma regra para fazer um teste passar: a regra só muda com decisão registrada na spec.

## Comandos

```bash
python3 -m http.server 8080     # na raiz: http://localhost:8080/src/html/
tests/run.sh                    # sintaxe, precache e testes no Chrome headless
tools/gerar_precache.py         # depois de mudar qualquer arquivo do app
```

Service worker, microfone e outras APIs sensíveis exigem `localhost` ou HTTPS: por IP na rede local podem não funcionar.

## Idioma

- Código (nomes, comentários), textos de interface, documentação e commits em **português** (pt-BR). A API do UltimaJS e das bibliotecas vendorizadas fica como é.
- Comente só o que não é óbvio: o porquê, não o quê.

## Componentes e UltimaJS

- Web Components sobre o [UltimaJS](../ultima) (`ReactiveComponent`), copiado para `src/html/vendor/ultima/` com o commit e a `ComponentBase.VERSION` no README. **Nunca edite a cópia**: mude em `../ultima`, rode os testes de lá e copie de novo.
- Dados entram por propriedades e métodos; saem por `CustomEvent`. Componente não conhece o banco nem outros componentes; quem liga os eventos é a tela que o contém.
- `shadowDom: false` enquanto o CSS for global.
- Componente que muda de arrumação se adapta ao espaço que recebe (container queries), não ao tamanho da tela; quem divide a tela entre componentes é o CSS global.
- O template carrega de forma assíncrona: toque em elementos dele só em `onLoad()`, e métodos que dependem dele esperam `whenLoaded()`.
- Não defina `state` no construtor (use `connectedCallback`). O estado vira JSON em `data-state`: nada de funções nem objetos grandes.
- `{{ }}` interpola só caminhos: entregue o texto já formatado no estado.
- Em `data-for`, use chave (`item in lista : id`).
- `data-bind`, `data-class`, `data-style` e `data-on` escritos no elemento de um componente filho são do pai (exige UltimaJS 0.4.1 ou mais novo).
- `data-for` não funciona dentro de SVG: monte o SVG com `createElementNS`.
- Resolva caminhos com `import.meta.url`, nunca a partir da raiz (o GitHub Pages serve num subcaminho).

## Domínio

- Algoritmos e regras de negócio são funções puras em `js/dominio/`, testáveis sem DOM.
- Captura de hardware (microfone, sensores etc.) fica isolada em módulo próprio e entra nos componentes por injeção.
- Função nova que ouve o instrumento entra como analisador da escuta (spec §9) e, se desenha algo, como visor no `<painel-escuta>`, sem outro acesso ao microfone.
- O que é de um instrumento fica no perfil dele (spec §14): escuta, painel e afinador não importam regras do violão.

## Dados

- Só `js/db/` fala com IndexedDB. `localStorage` apenas para preferência de navegador (ex.: consentimento).
- Falha de gravação não quebra a tela.
- Exportar e importar backup acompanham qualquer dado que a pessoa crie. Backup tem número de versão.
- Dado pessoal nunca entra no repositório. Conteúdo do catálogo do app (não pessoal) é versionado e buscado por `fetch`.
- **Migrações:** antes da primeira publicação, o formato pode mudar livremente (avise no resumo se invalidar dados locais). Depois dela, toda mudança em banco ou backup exige migração idempotente e segura em caso de falha; migração publicada não se edita. Registre aqui a data em que a regra passar a valer.

## PWA e offline

- A lista do cache é **gerada** (`tools/gerar_precache.py` escreve `precache.json`, versão = hash do conteúdo), nunca escrita à mão. `--check` roda dentro de `tests/run.sh`.
- A instalação do service worker busca com `cache: "reload"`, para não guardar versão velha do cache HTTP.
- Versão visível no rodapé (`js/versao.js`, `VERSAO_APP`): suba a cada commit que muda código, e regenere o precache.
- Tudo o que o app importa precisa estar publicado **e** no precache; os testes verificam isso.

## Interface

- Mobile primeiro. Teste em viewport de celular com toque; alvos de toque de pelo menos 40 px.
- **Nada feio em nenhum tema:** confira claro e escuro. Defina `color` e `background` juntos, por variáveis CSS; fundo claro fixo precisa de par escuro; botão não fica com o estilo padrão do navegador.
- `<dialog>.showModal()` torna o resto da página inerte. Se algo atrás precisa responder, use `show()` ou uma tela dedicada.
- Sem `alert`, `confirm` ou `prompt`.
- Acessibilidade: elementos semânticos, rótulos, foco visível, informação que não dependa só de cor.

## Privacidade e comunidade

Quando essas funções existirem, seguem o padrão dos projetos irmãos (Nosso Treino, PlantaTerra):

- Analytics só com consentimento: o script carrega depois do "Aceitar", e recusar não tira função. Dado da pessoa nunca vai para o analytics.
- Apoio via Pix só **exibe** strings "copia e cola" geradas pelo banco; o código nunca monta o payload.
- Feedback por link do WhatsApp com mensagem pré-preenchida. Conteúdo gerado com IA pode errar: cada item do catálogo oferece como reportar, com tag `[ref:<dominio>:<id>:<categoria>]`.
- Microfone, câmera e localização só com ação da pessoa, e o processamento fica no aparelho.
- Conteúdo de terceiros (músicas, letras, cifras, partituras, imagens, áudio) só entra com licença que permita; registre origem e licença.

## Documentação

- `docs/especificacao.md` é a spec viva: mudou comportamento, atualize a seção **no mesmo commit**.
- Decisões relevantes ficam registradas com o motivo e as alternativas (`D-<n>`).
- `CHANGELOG.md` recebe toda mudança visível para quem usa.
- README e site **não afirmam mais do que o código faz**: "funciona" só para o que existe e roda; o resto é "planejado", com o limite dito.
- Todo download vai para `temp/` e é registrado em `temp/LEIA-ME.md`.

## Testes e verificação

- Testes de navegador sem dependências, no formato do UltimaJS (`tests/index.html`, `tests.js`, `run.sh`), rodando no CI (`.github/workflows/testes.yml`).
- Todo bug corrigido ganha um teste.
- Mudança de interface é verificada no navegador antes de ser dada como pronta.
- No resumo, diga o que foi testado, o que **não** foi (ex.: aparelho real, microfone) e o que falhou.

## Git

- Branch principal `main`; sem force-push nela.
- Commit e push só quando pedidos.
- Mensagem em português, dizendo o que mudou e por quê; um assunto por commit.
- Agentes assinam com `Co-Authored-By`.

## Nunca

- Commitar segredos, `.env`, `.claude/settings.local.json`, `temp/` ou dados pessoais.
- Colocar no repositório coisas da rede ou das máquinas do dono (hosts, IPs, caminhos de home, provisionamento); isso vive em `../rede_papagaio`.
- Editar arquivos em `vendor/`.
- Ampliar o escopo pedido: o que notar fora dele, relate em vez de corrigir.
