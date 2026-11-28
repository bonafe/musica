import { intervalo } from "./notas.js";
import { cifra, nomeDoAcorde, TIPOS } from "./acordes.js";
import { posicoesDoAcorde } from "./formas.js";
import { escolherPosicao } from "./escolha_posicao.js";

const ROMANOS = ["I", "II", "III", "IV", "V", "VI", "VII"];
const ESCALAS = {
    maior: [0, 2, 4, 5, 7, 9, 11],
    menor: [0, 2, 3, 5, 7, 8, 10]      // menor natural: i, III, VI e VII saem sem acidente
};

/** "ii", "V", "bII" → fundamental no tom, relativa à escala do modo. */
export function fundamentalDoGrau(tom, grau, modo = "maior") {
    const partes = /^([b#]?)([ivIV]+)$/.exec(grau);
    const indice = partes ? ROMANOS.indexOf(partes[2].toUpperCase()) : -1;
    if (indice < 0) throw new Error(`grau inválido: ${grau}`);
    const alteracao = partes[1] === "b" ? -1 : partes[1] === "#" ? 1 : 0;
    return intervalo(tom, indice, ESCALAS[modo][indice] + alteracao);
}

// O algarismo minúsculo já diz que é menor: "iim7" repetiria a informação
const rotuloDoGrau = (grau, tipo) => grau.replace("b", "♭").replace("#", "♯") + TIPOS[tipo].sufixo.replace(/^m/, "");

export const grausDaProgressao = progressao => progressao.acordes.map(a => rotuloDoGrau(a.grau, a.tipo)).join("–");

/** Valores distintos de `estilos` ou `sensacoes`, em ordem alfabética. */
export const categorias = (progressoes, campo) => [...new Set(progressoes.flatMap(p => p[campo]))].sort((a, b) => a.localeCompare(b, "pt-BR"));

/** Filtro vazio não restringe. */
export const filtrarProgressoes = (progressoes, { estilo, sensacao }) => progressoes.filter(p =>
    (!estilo || p.estilos.includes(estilo)) && (!sensacao || p.sensacoes.includes(sensacao)));

/**
 * Acordes da progressão num tom, cada um com a posição escolhida.
 * `escolhas` guarda o que a pessoa alternou: { índice do acorde: índice da posição }.
 */
export function montarProgressao(catalogo, progressao, tom, escolhas = {}) {
    let anterior = null;
    return progressao.acordes.map((item, indice) => {
        const fundamental = fundamentalDoGrau(tom, item.grau, progressao.modo);
        const posicoes = posicoesDoAcorde(catalogo, fundamental, item.tipo);
        const escolhida = escolhas[indice] ?? escolherPosicao(posicoes, anterior);
        anterior = posicoes[escolhida];
        return {
            indice, fundamental, tipo: item.tipo, compassos: item.compassos,
            grau: rotuloDoGrau(item.grau, item.tipo),
            cifra: cifra(fundamental, item.tipo), nome: nomeDoAcorde(fundamental, item.tipo),
            posicoes, escolhida, posicao: posicoes[escolhida]
        };
    });
}

/** Qual acorde soa no compasso `compasso` (a progressão repete) e qual vem depois. */
export function acordeNoCompasso(acordes, compasso) {
    const total = acordes.reduce((soma, a) => soma + a.compassos, 0);
    let resto = compasso % total;
    let atual = 0;
    while (resto >= acordes[atual].compassos) resto -= acordes[atual++].compassos;
    return { atual, proximo: (atual + 1) % acordes.length, ultimoCompasso: resto === acordes[atual].compassos - 1 };
}
