# Violão

App (PWA) que mostra progressões no violão: diagramas de acordes em sequência, com metrônomo e afinador. Em português, sem backend e sem build.

## Experimentar

```bash
python3 -m http.server 8080
```

Abra `http://localhost:8080/src/html/`.

## O que já funciona

- 18 progressões em tons maiores e menores, filtradas por estilo e por sensação, nos 12 tons, com a posição de cada acorde alternável e cópia das cifras.
- Acordes maiores, menores, 7, m7, 7M e m7(9), em posições abertas e móveis.
- Metrônomo (40 a 208 BPM; 2/4, 3/4, 4/4, 6/8) que destaca o acorde atual e o próximo.
- Afinador cromático pelo microfone, com a onda do som ao vivo, em aba própria e compacto nas outras telas (HTTPS ou localhost), conferido só com sons sintéticos: ainda falta validar com um violão em aparelhos reais.
- Uso offline.

## O que ainda não existe

Criar e salvar progressões, som dos acordes, batidas e dedilhados, detecção de acordes, escolha da corda no afinador, modo canhoto, outros tipos de acorde, outros instrumentos.

## Desenvolvimento

`tests/run.sh` roda os testes (precisa de python3, node e Chrome). Convenções em [`AGENTS.md`](AGENTS.md); domínio em [`docs/especificacao.md`](docs/especificacao.md).
