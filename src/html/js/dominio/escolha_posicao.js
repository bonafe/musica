import { casaDaMao } from "./formas.js";

const dedosQueFicam = (a, b) => a.dedos.filter((dedo, corda) => dedo > 0 && b.dedos[corda] === dedo && b.casas[corda] === a.casas[corda]).length;

/**
 * Índice da posição recomendada (docs/especificacao.md §7). `posicoes` vem de posicoesDoAcorde,
 * já ordenada: abertas primeiro, depois da pestana do braço para cima.
 */
export function escolherPosicao(posicoes, anterior = null) {
    if (!anterior || posicoes[0]?.aberta) return 0;
    const custo = posicao => Math.abs(casaDaMao(posicao.casas) - casaDaMao(anterior.casas)) * 10 - dedosQueFicam(anterior, posicao);
    return posicoes.reduce((melhor, posicao, i) => custo(posicao) < custo(posicoes[melhor]) ? i : melhor, 0);
}
