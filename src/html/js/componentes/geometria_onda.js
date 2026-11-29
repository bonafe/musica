// Medidas do visor da onda: o desenho é esticado para o espaço que houver.

export const LARGURA = 400;
export const ALTURA = 100;
const FOLGA = 0.9;          // parte da meia altura que o maior valor alcança

/** Caminho SVG da onda; `teto` é a amplitude que ocupa o visor. Sem pontos, a linha de repouso. */
export function caminhoDaOnda(pontos, teto = 1) {
    const meio = ALTURA / 2;
    if (pontos.length < 2) return `M 0 ${meio} L ${LARGURA} ${meio}`;
    return Array.from(pontos, (valor, i) => {
        const x = i / (pontos.length - 1) * LARGURA;
        const y = meio - Math.max(-1, Math.min(1, valor / teto)) * meio * FOLGA;
        return `${i ? "L" : "M"} ${x.toFixed(1)} ${y.toFixed(1)}`;
    }).join(" ");
}
