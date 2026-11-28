# Especificação do app de violão

Spec viva: mudou comportamento, atualize a seção no mesmo commit.

## 1. O que é

App que mostra progressões no violão: diagramas clássicos do braço, montados na hora, lado a lado em sequência, com metrônomo. **A coerência com as boas práticas do violão vem antes de qualquer outra coisa.**

## 2. Telas

- **Progressões** (`#/`): filtra por estilo e sensação, escolhe a progressão e o tom; mostra os acordes em sequência, com metrônomo, e permite copiar as cifras.
- **Acordes** (`#/acordes`): todas as posições de uma tônica, por tipo, para estudo e conferência no violão.

## 3. Som

- Afinação padrão, da 6ª à 1ª corda: Mi Lá Ré Sol Si Mi (MIDI 40, 45, 50, 55, 59, 64).
- Toda nota tocada pertence ao acorde.
- Tônica, terça e sétima sempre presentes; só a quinta pode faltar.
- A nota mais grave é a tônica (ou o baixo indicado, como em C/E). Cordas mais graves que ela não são tocadas.

Tipos desta versão:

| Tipo | Cifra | Semitons acima da tônica |
|---|---|---|
| maior | C | 0 4 7 |
| menor | Cm | 0 3 7 |
| sétima | C7 | 0 4 7 10 |
| menor com sétima | Cm7 | 0 3 7 10 |
| sétima maior | C7M | 0 4 7 11 |
| menor com sétima e nona | Cm7(9) | 0 3 7 10 14 |

A nona é obrigatória no m7(9), como a terça e a sétima.

A grafia respeita o intervalo: em Fá maior o quarto grau é Si♭, nunca Lá♯. Tons maiores oferecidos: C, D♭, D, E♭, E, F, F♯, G, A♭, A, B♭, B. Os menores são as relativas deles: Am, B♭m, Bm, Cm, C♯m, Dm, D♯m, Em, Fm, F♯m, Gm, G♯m.

## 4. Mão

- Dedos 1 a 4 (indicador a mínimo); sem polegar nesta versão.
- No máximo 4 casas de abertura.
- Um dedo só prende várias cordas em pestana, e só o dedo 1 faz pestana.
- A pestana fica na casa mais baixa da posição, sem corda solta nem abafada entre as pontas.
- Dedo de número maior nunca fica em casa mais baixa que um de número menor; na mesma casa, o número cresce da corda grave para a aguda.

Essas regras são conferidas por teste em todo o catálogo, nos 12 tons. O teste não mede conforto: toda forma nova é tocada por uma pessoa antes de publicar.

## 5. Catálogo de formas

`src/html/dados/formas_acordes.json`. Vetores sempre da 6ª para a 1ª corda; `null` = não tocar; dedo `0` = corda solta ou não tocada.

- `fixas`: formas em posição fixa (`tonica`, `tipo`, `casas`, `dedos`): as abertas e o Fá reduzido.
- `moveis`: formas com tônica na 6ª corda (modelo de Mi) ou na 5ª (modelo de Lá). `casas` é o deslocamento a partir da casa da tônica. Na casa 0 a forma móvel não é gerada: vale a forma aberta, que precisa existir. Forma com deslocamento negativo (m7(9) na 5ª corda) que não cabe antes da pestana é gerada uma oitava acima.
- Pestana não é declarada: é deduzida quando o dedo se repete na mesma casa.

## 6. Diagrama

- Em pé, 6ª corda (Mi grave) à esquerda; quatro casas.
- Quando a posição cabe até a 4ª casa, mostra a pestana do braço em traço grosso; senão, começa na casa mais baixa e a indica (ex.: `5ª`).
- `×` não tocar, `○` solta, número do dedo dentro da bolinha, pestana como barra.
- A corda do baixo é destacada. Nomes das cordas embaixo.
- Cifra brasileira. Descrição em texto para leitor de tela. Temas claro e escuro.

## 7. Progressões

`src/html/dados/progressoes.json`. Cada progressão tem `nome`, `modo` (`maior` ou `menor`), `estilos`, `sensacoes`, `descricao` e `acordes`. Cada acorde tem `grau`, `tipo` e `compassos` (duração em compassos, para a troca cair sempre no primeiro tempo).

- O `grau` é um algarismo romano relativo à escala do modo (maior, ou menor natural), com `b` ou `#` opcional. Minúsculo é acorde menor.
- A mesma sequência pode servir a vários estilos: o que muda é a levada, que o app ainda não trata. Estilo e sensação são associações frequentes, não regras.
- Filtros: estilo e sensação se combinam. Se a combinação não existe, o filtro escolhido vale e o outro volta a "todos".
- O tom é guardado como referência maior: ao passar para uma progressão menor aparece a relativa (C ↔ Am).

Posição escolhida para cada acorde:

1. a aberta, quando existe;
2. senão, a de menor deslocamento da mão em relação ao acorde anterior, preferindo a que mantém mais dedos no lugar;
3. sem acorde anterior, a mais próxima da pestana do braço.

A pessoa pode alternar a posição de cada acorde; a escolha vale até trocar de progressão ou de tom.

## 8. Metrônomo

- 40 a 208 BPM; compassos 2/4, 3/4, 4/4 e 6/8.
- Em 2/4, 3/4 e 4/4 o BPM conta a semínima. Em 6/8 conta a semínima pontuada: seis cliques por compasso, acento forte no 1º e médio no 4º.
- Um compasso de contagem antes de começar.
- Os cliques são agendados no relógio do Web Audio, com antecedência.
- Com o metrônomo ligado, o acorde atual fica destacado e o próximo é sinalizado.
- Para ao trocar de tela, de progressão, de tom ou de compasso, e ao esconder a aba.

## 9. Dados e offline

Não há banco local nesta versão: nada é criado pela pessoa. O catálogo é versionado no repositório. O app funciona offline depois do primeiro acesso.

## 10. Decisões

- **D-1 — Acordes híbridos.** Teoria calculada, formas curadas. Alternativas: catálogo completo (centenas de entradas, erro fácil) e cálculo total (posições incomuns e dedilhado ruim).
- **D-2 — SVG desenhado em JavaScript.** O `data-for` do UltimaJS depende de `<template>` HTML e não funciona dentro de SVG.
- **D-3 — Duração em compassos**, não em tempos, para a troca de acorde acompanhar o compasso escolhido.
- **D-4 — Graus relativos ao modo.** Em tom menor escreve-se i–VI–III–VII, como na prática; a alternativa (sempre relativos à escala maior) obrigaria a escrever i–♭VI–♭III–♭VII.

## 11. Fora desta versão

Criar e salvar progressões, som dos acordes, batidas e dedilhados, afinador, modo canhoto, tensões além da nona no m7(9), meio-diminutos e diminutos (logo, o campo harmônico completo), forma do blues de 12 compassos, filtro por dificuldade ou por tipo de cadência.
