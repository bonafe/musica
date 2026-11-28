// Geometria do diagrama clássico (em pé, 6ª corda à esquerda), sem DOM.
import { casaDaMao, cordaDoBaixo, pestanaDe, NOMES_DAS_CORDAS } from "../dominio/formas.js";

export const CASAS_VISIVEIS = 4;
export const LARGURA = 140;      // a bolinha da 1ª corda precisa caber inteira
export const ALTURA = 146;
export const RAIO = 8.5;
const ESQUERDA = 28;
const TOPO = 26;
const ENTRE_CORDAS = 20;
const ENTRE_CASAS = 25;

const x = corda => ESQUERDA + corda * ENTRE_CORDAS;
const y = linha => TOPO + (linha - 0.5) * ENTRE_CASAS;      // centro da casa de número `linha` (1 a 4)

export function geometriaDoDiagrama({ casas, dedos }) {
    // Cabendo nas primeiras casas, o desenho mostra a pestana do braço
    const primeiraCasa = Math.max(...casas.filter(c => c !== null)) <= CASAS_VISIVEIS ? 1 : casaDaMao(casas);
    const baixo = cordaDoBaixo(casas);
    const pestana = pestanaDe(casas, dedos);
    const base = TOPO + CASAS_VISIVEIS * ENTRE_CASAS;

    const marcas = [];      // × e ○ acima do braço
    const pontos = [];      // bolinhas com o dedo
    casas.forEach((casa, corda) => {
        if (casa === null || casa === 0) {
            marcas.push({ x: x(corda), y: TOPO - 12, solta: casa === 0, baixo: corda === baixo });
        } else {
            const sobPestana = pestana && dedos[corda] === pestana.dedo;
            // a pestana é uma barra só; a bolinha aparece nela apenas para marcar o baixo ou o número
            if (!sobPestana || corda === baixo || corda === pestana.de) {
                pontos.push({ x: x(corda), y: y(casa - primeiraCasa + 1), dedo: dedos[corda], baixo: corda === baixo });
            }
        }
    });

    return {
        primeiraCasa,
        rotuloDaCasa: primeiraCasa > 1 ? { texto: `${primeiraCasa}ª`, x: ESQUERDA - 11, y: y(1) } : null,
        cordas: NOMES_DAS_CORDAS.map((nome, corda) => ({ nome, x: x(corda), y1: TOPO, y2: base, yNome: base + 13 })),
        trastes: Array.from({ length: CASAS_VISIVEIS + 1 }, (_, i) => ({ y: TOPO + i * ENTRE_CASAS, x1: x(0), x2: x(5), nut: i === 0 && primeiraCasa === 1 })),
        pestana: pestana && { x1: x(pestana.de), x2: x(pestana.ate), y: y(pestana.casa - primeiraCasa + 1) },
        marcas, pontos
    };
}

/** Texto para leitor de tela. */
export function descreverPosicao({ casas, dedos }) {
    return casas.map((casa, corda) => {
        const nome = `${6 - corda}ª corda`;
        if (casa === null) return `${nome} não tocar`;
        if (casa === 0) return `${nome} solta`;
        return `${nome} casa ${casa} dedo ${dedos[corda]}`;
    }).join("; ");
}
