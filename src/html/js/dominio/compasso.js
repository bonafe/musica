// Aritmética do metrônomo (docs/especificacao.md §8).

export const BPM_MINIMO = 40;
export const BPM_MAXIMO = 208;

// forças: 2 = primeiro tempo, 1 = apoio intermediário, 0 = fraco
export const COMPASSOS = {
    "2/4": { forcas: [2, 0], cliquesPorBatida: 1 },
    "3/4": { forcas: [2, 0, 0], cliquesPorBatida: 1 },
    "4/4": { forcas: [2, 0, 0, 0], cliquesPorBatida: 1 },
    "6/8": { forcas: [2, 0, 0, 1, 0, 0], cliquesPorBatida: 3 }   // BPM = semínima pontuada
};

export const limitarBpm = bpm => Math.min(BPM_MAXIMO, Math.max(BPM_MINIMO, Math.round(Number(bpm)) || BPM_MINIMO));

/** Segundos entre dois cliques. */
export const intervaloEntreCliques = (bpm, compasso) => 60 / limitarBpm(bpm) / COMPASSOS[compasso].cliquesPorBatida;

/** Onde cai o clique número `n` (0 = primeiro da contagem). Compasso -1 é a contagem. */
export function posicaoDoClique(n, compasso) {
    const { forcas } = COMPASSOS[compasso];
    const numero = Math.floor(n / forcas.length) - 1;
    const pulso = n % forcas.length;
    return { contagem: numero < 0, compasso: numero, pulso, forca: forcas[pulso], pulsos: forcas.length };
}
