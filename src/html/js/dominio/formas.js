// Posições no braço a partir do catálogo curado (docs/especificacao.md §5).
// Todo vetor vai da 6ª corda (índice 0) à 1ª (índice 5).
import { classe } from "./notas.js";

export const AFINACAO = [40, 45, 50, 55, 59, 64];      // MIDI: Mi Lá Ré Sol Si Mi
export const NOMES_DAS_CORDAS = ["E", "A", "D", "G", "B", "E"];

const casasPresas = casas => casas.filter(casa => casa !== null && casa > 0);

/** Casa onde a mão se apoia: a mais baixa entre as presas. */
export function casaDaMao(casas) {
    const presas = casasPresas(casas);
    return presas.length ? Math.min(...presas) : 1;
}

/** Índice da corda que dá a nota mais grave. */
export function cordaDoBaixo(casas) {
    let baixo = null;
    casas.forEach((casa, corda) => {
        if (casa !== null && (baixo === null || AFINACAO[corda] + casa < AFINACAO[baixo] + casas[baixo])) baixo = corda;
    });
    return baixo;
}

/** Dedo repetido na mesma casa = pestana. */
export function pestanaDe(casas, dedos) {
    for (let dedo = 1; dedo <= 4; dedo++) {
        const cordas = dedos.flatMap((d, corda) => d === dedo ? [corda] : []);
        if (cordas.length > 1) return { dedo, casa: casas[cordas[0]], de: cordas[0], ate: cordas.at(-1) };
    }
    return null;
}

const rotuloMovel = (forma, casas) => `${forma.rotulo ?? `modelo de ${forma.modelo === "E" ? "Mi" : "Lá"}`} · ${casaDaMao(casas)}ª casa`;

/**
 * Todas as posições de um acorde: abertas primeiro, depois da pestana do braço para cima.
 * Cada uma: { id, rotulo, casas, dedos, aberta }.
 */
export function posicoesDoAcorde(catalogo, fundamental, tipo) {
    const alvo = classe(fundamental);

    const fixas = catalogo.fixas
        .filter(forma => forma.tipo === tipo && classe(forma.tonica) === alvo)
        .map(forma => {
            const aberta = forma.casas.includes(0);
            return {
                id: forma.id, casas: [...forma.casas], dedos: [...forma.dedos], aberta,
                rotulo: forma.rotulo ?? (aberta ? "aberta" : `${casaDaMao(forma.casas)}ª casa`)
            };
        });

    const moveis = catalogo.moveis
        .filter(forma => forma.tipo === tipo)
        .flatMap(forma => {
            const cordaTonica = forma.modelo === "E" ? 0 : 1;
            let base = (alvo - AFINACAO[cordaTonica] % 12 + 12) % 12;
            const recuo = Math.min(...forma.casas.filter(casa => casa !== null));      // 0 ou negativo
            if (base === 0 && recuo === 0) return [];          // na casa 0 vale a forma aberta
            if (base + recuo < 1) base += 12;                  // não cabe antes da pestana: uma oitava acima
            const casas = forma.casas.map(casa => casa === null ? null : casa + base);
            return [{ id: `${forma.id}-${base}`, aberta: false, rotulo: rotuloMovel(forma, casas), casas, dedos: [...forma.dedos] }];
        });

    // sort é estável: na mesma casa, a forma móvel (completa) vem antes da fixa reduzida
    return [...moveis, ...fixas].sort((a, b) => (b.aberta - a.aberta) || (casaDaMao(a.casas) - casaDaMao(b.casas)));
}
