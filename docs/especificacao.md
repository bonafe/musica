# Especificação do app de violão

Spec viva: mudou comportamento, atualize a seção no mesmo commit.

## 1. O que é

App que mostra progressões no violão: diagramas clássicos do braço, montados na hora, lado a lado em sequência, com metrônomo, e um afinador pelo microfone com a onda do som ao vivo. Outros instrumentos estão previstos (§14). **A coerência com as boas práticas do violão vem antes de qualquer outra coisa.**

## 2. Telas

- **Progressões** (`#/`): filtra por estilo e sensação, escolhe a progressão e o tom; mostra os acordes em sequência, com metrônomo e o painel de escuta, e permite copiar as cifras.
- **Acordes** (`#/acordes`): todas as posições de uma tônica, por tipo, para estudo e conferência no violão, com o painel de escuta à mão.
- **Afinador** (`#/afinador`): ouve pelo microfone e mostra a nota e o quanto ela está baixa ou alta (§9 e §10), com a onda do som.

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

## 9. Escuta

A base para tudo o que usa o microfone, em camadas que só conhecem a de baixo:

| Camada | Onde | Faz |
|---|---|---|
| captura | `js/audio/captura_microfone.js` + `worklet_captura.js` | único acesso ao microfone; entrega blocos de amostras |
| escuta | `js/audio/escuta.js` | monta as janelas de cada analisador e emite os resultados |
| análise | `js/dominio/sinal/` | funções puras sobre amostras |
| interpretação | `js/dominio/` (hoje `afinacao.js`) | transforma resultados em informação musical |
| tela | `<painel-escuta>`, colocado pelas telas, e os visores que ele contém (`<mostrador-afinador>`, `<visor-onda>`) | liga a escuta e desenha |

- Analisador: `{ nome, janela(taxa) → { tamanho, salto }, analisar(amostras, taxa) }`. O painel entrega à escuta os que precisa (hoje `altura` e `onda`); cada um recebe janelas do seu tamanho e emite um evento com o seu nome.
- Todo evento traz `tempo`, em segundos de som ouvido. Nenhuma amostra é descartada.
- O som chega sem cancelamento de eco, redução de ruído ou ganho automático, que distorcem o instrumento.
- O microfone só liga a pedido da pessoa e é solto ao desligar, trocar de tela ou esconder a aba. Nada é gravado nem enviado.

Detectar acordes ou trocas de acorde (ainda não existe) entra como novos analisadores, uma nova interpretação e um novo visor no painel, sem mudar captura, escuta ou afinador. Para casar com o metrônomo, `tempo` ainda precisará ser relacionado ao relógio de áudio dele.

## 10. Painel de escuta: afinador e onda

O painel de escuta reúne o afinador e a onda, com um só botão de microfone.

- Inteiro na aba Afinador; compacto, no rodapé, em Progressões (com o metrônomo) e Acordes: ponteiro, nota, direção e onda, sem a escala em números nem as cordas.
- Em cada tela o microfone é ligado a pedido; trocar de tela desliga. Parar o metrônomo ou trocar de progressão ou tom não desliga.

### Arrumação

O painel compacto se arruma pela largura que recebe:

| Situação | Arrumação |
|---|---|
| largo (700 px de painel ou mais) | ponteiro, nota, onda e botão na mesma linha, com cents e frequência |
| estreito | afinador e botão em cima, onda embaixo |
| tela estreita e com até 700 px de altura | onda atrás do afinador, sem ocupar altura |
| desligado, com 480 px de painel ou mais | botão sobre a linha de repouso da onda |

Em Progressões, escuta e metrônomo dividem a linha a partir de 860 px de tela (700 px no aparelho deitado, com até 500 px de altura). Na aba Afinador, com 720 px ou mais, a onda fica ao lado do mostrador.

### Onda

- Mostra a forma do som: um trecho de cerca de 20 ms, começando sempre no mesmo ponto do ciclo para o desenho não correr, atualizado a cada 20 ms.
- É ampliada para encher o visor, com um limite para o ruído de fundo não parecer som. Por isso a altura do desenho não mede o volume.
- Fica verde quando a nota está afinada. É decorativa para o leitor de tela: tudo o que informa a afinação está em texto.

### Espectro

- `<visor-espectro>` mostra barras de frequência (5, de 100 Hz a 4 kHz, em escala logarítmica), a partir do analisador "espectro". Serve a espaços muito pequenos, em que a forma da onda não se lê.
- O componente e o analisador existem e são testados, mas **nenhuma tela do app os usa**. É decorativo para o leitor de tela.

### Afinador

- Afinação padrão, temperamento igual, Lá = 440 Hz.
- Cromático: mostra a nota mais próxima do som, com cifra, nome, oitava, desvio em cents e frequência. Quando a nota é a de uma corda solta, a corda é destacada. **Não adivinha qual corda a pessoa quer afinar:** uma corda a mais de meio semitom do alvo aparece como a nota vizinha, e a tela orienta a conferir o nome antes de girar a tarraxa.
- Mostrador de ponteiro de −50 a +50 cents. Afinada: até 5 cents para cada lado. A direção vai em texto e símbolo (♭ aperte, ♯ afrouxe, ✓), não só em cor.
- Altura pelo método YIN, de 65 Hz a 1400 Hz, em janelas de cerca de 85 ms com metade de sobreposição.
- Silêncio e ruído não viram nota, nem estalos: o som precisa se manter pela janela inteira. Um salto isolado é ignorado (a nota nova precisa de quatro leituras seguidas, cerca de 0,2 s), a leitura é suavizada pela mediana e a última nota fica apagada na tela por 1,5 s.
- Com o metrônomo ligado, o clique sozinho não vira nota (D-8). Limites vistos em simulação: com a corda muito fraca, ou com o clique ressoando no ambiente em 6/8 a partir de 160 BPM, ainda pode aparecer nota falsa. Falta conferir em aparelho real.

## 11. Dados e offline

Não há banco local nesta versão: nada é criado pela pessoa. O catálogo é versionado no repositório. O app funciona offline depois do primeiro acesso.

## 12. Decisões

- **D-1 — Acordes híbridos.** Teoria calculada, formas curadas. Alternativas: catálogo completo (centenas de entradas, erro fácil) e cálculo total (posições incomuns e dedilhado ruim).
- **D-2 — SVG desenhado em JavaScript.** O `data-for` do UltimaJS depende de `<template>` HTML e não funciona dentro de SVG.
- **D-3 — Duração em compassos**, não em tempos, para a troca de acorde acompanhar o compasso escolhido.
- **D-4 — Graus relativos ao modo.** Em tom menor escreve-se i–VI–III–VII, como na prática; a alternativa (sempre relativos à escala maior) obrigaria a escrever i–♭VI–♭III–♭VII.
- **D-5 — Captura por AudioWorklet.** Entrega todas as amostras, o que a detecção de ataques e trocas vai exigir. O `AnalyserNode`, mais simples e suficiente só para afinar, é lido por amostragem e pula trechos.
- **D-6 — YIN escrito no app.** É curto, testável e evita dependência. A análise roda na thread da página; se pesar, vai para um Web Worker dentro da escuta.
- **D-7 — Afinador cromático primeiro.** É o modo tradicional. Escolher a corda-alvo, que resolve a limitação do §10, fica para depois.
- **D-8 — O clique é descartado na análise.** Duas defesas: a janela precisa se sustentar (barra o clique seco em qualquer andamento) e a nota nova precisa de 4 leituras (barra quase toda ressonância curta). Só a segunda falhava em 6/8 rápido, em que há clique em toda janela. Alternativas: trocar o som do clique por ruído (muda o metrônomo) ou ignorar os instantes do clique (exige alinhar os relógios).
- **D-9 — Perfil de instrumento antes do segundo instrumento.** O que a escuta e o afinador sabem do violão saiu deles para um perfil, só com o que já é usado. A alternativa, reorganizar tudo em pastas por instrumento agora, não teria um segundo caso para mostrar onde passa a divisão.
- **D-10 — A onda é a forma do som**, como num osciloscópio. A alternativa, um histórico de volume correndo, serve melhor para ver batidas e trocas e pode entrar como outro visor.

## 13. Fora desta versão

Criar e salvar progressões, som dos acordes, batidas e dedilhados, escolher a corda no afinador, afinações alternativas, Lá de referência ajustável, detecção de acordes e de trocas, modo canhoto, tensões além da nona no m7(9), meio-diminutos e diminutos (logo, o campo harmônico completo), forma do blues de 12 compassos, filtro por dificuldade ou por tipo de cadência.

## 14. Instrumentos

Hoje só há o violão. Teclado, saxofone, gaita e outros estão previstos.

| Comum a todos | Do violão |
|---|---|
| captura, escuta e analisadores; painel, mostrador e onda; metrônomo; notas, cifras e graus | formas e regras de acordes (§3 a §5), diagrama do braço (§6), escolha de posição, tela de acordes, perfil |

O perfil (`js/instrumentos/<id>.js`) diz ao que é comum: as notas de referência do afinador (as cordas soltas), como pedir que a pessoa toque, o conselho para subir ou descer a nota e os textos de orientação. Sem referências ou conselho, o afinador mostra só a nota e a direção.

O que um segundo instrumento ainda vai exigir:

- Escolha do instrumento (hoje fixo em `js/main.js`) e um nome de app que não seja só "Violão".
- Separar a montagem das progressões, que ainda chama direto as formas do violão, e dar a cada instrumento o seu desenho de acorde (teclas, chaves, furos soprados e aspirados), com regras conferidas por quem toca.
- Ampliar a faixa do detector de altura (65 a 1400 Hz), que não alcança os extremos do teclado nem os agudos da gaita.
- Instrumentos transpositores: no saxofone alto (Mi♭) e no tenor (Si♭) a nota escrita não é a que soa, e o afinador precisa dizer qual está mostrando.
- Rever textos e conselhos que não valem para todos: sopro não se afina em tarraxa, e teclado eletrônico não se afina.
