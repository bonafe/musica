// Regras de som e de mão (docs/especificacao.md §3 e §4).
import { classe } from "./notas.js";
import { notasDoAcorde } from "./acordes.js";
import { AFINACAO, cordaDoBaixo } from "./formas.js";

const ABERTURA_MAXIMA = 4;      // casas cobertas pela mão

function errosDeSom({ casas }, { fundamental, tipo, baixo = fundamental }) {
    const erros = [];
    const notas = notasDoAcorde(fundamental, tipo);
    const tocadas = casas.flatMap((casa, corda) => casa === null ? [] : [(AFINACAO[corda] + casa) % 12]);
    if (!tocadas.length) return ["nenhuma corda tocada"];

    if (tocadas.some(t => !notas.some(n => n.classe === t))) erros.push("há nota fora do acorde");
    for (const nota of notas) {
        if (nota.essencial && !tocadas.includes(nota.classe)) erros.push(`falta a nota ${nota.nota}`);
    }
    const grave = cordaDoBaixo(casas);
    if ((AFINACAO[grave] + casas[grave]) % 12 !== classe(baixo)) erros.push(`o baixo deveria ser ${baixo}`);
    return erros;
}

function errosDeMao({ casas, dedos }) {
    const erros = [];
    const presas = [];
    casas.forEach((casa, corda) => {
        const dedo = dedos[corda];
        if (casa === null || casa === 0) {
            if (dedo !== 0) erros.push(`corda ${6 - corda}: solta ou não tocada não leva dedo`);
        } else if (![1, 2, 3, 4].includes(dedo)) {
            erros.push(`corda ${6 - corda}: casa presa precisa de um dedo de 1 a 4`);
        } else {
            presas.push({ corda, casa, dedo });
        }
    });
    if (!presas.length) return erros;

    const menor = Math.min(...presas.map(p => p.casa));
    const maior = Math.max(...presas.map(p => p.casa));
    if (maior - menor >= ABERTURA_MAXIMA) erros.push("abertura maior que 4 casas");

    for (let dedo = 1; dedo <= 4; dedo++) {
        const doDedo = presas.filter(p => p.dedo === dedo);
        if (doDedo.length < 2) continue;
        const casa = doDedo[0].casa;
        if (doDedo.some(p => p.casa !== casa)) erros.push(`dedo ${dedo} em duas casas`);
        if (dedo !== 1) erros.push(`só o dedo 1 faz pestana (dedo ${dedo} repetido)`);
        if (casa !== menor) erros.push("a pestana precisa estar na casa mais baixa");
        const sob = casas.slice(doDedo[0].corda, doDedo.at(-1).corda + 1);
        if (sob.some(c => c === null || c < casa)) erros.push("corda solta ou abafada sob a pestana");
    }

    for (const a of presas) {
        for (const b of presas) {
            if (a.dedo >= b.dedo) continue;
            if (a.casa > b.casa) erros.push(`dedos cruzados: ${a.dedo} acima do ${b.dedo}`);
            // a pestana (dedo repetido) atravessa o braço, então não entra na ordem entre cordas
            else if (a.casa === b.casa && a.corda > b.corda && presas.filter(p => p.dedo === a.dedo).length === 1) {
                erros.push(`dedos cruzados na casa ${a.casa}: ${a.dedo} e ${b.dedo}`);
            }
        }
    }
    return [...new Set(erros)];
}

/** Lista de problemas da posição para o acorde; vazia se estiver correta. */
export function validarPosicao(posicao, acorde) {
    if (posicao.casas.length !== 6 || posicao.dedos.length !== 6) return ["a posição precisa de 6 cordas"];
    return [...errosDeSom(posicao, acorde), ...errosDeMao(posicao)];
}
