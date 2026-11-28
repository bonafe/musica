import { classe, intervalo, formatarNota, nomeDaNota } from "./notas.js";

const intervaloDe = (graus, semitons, essencial = true) => ({ graus, semitons, essencial });
const TONICA = intervaloDe(0, 0);
const TERCA_MAIOR = intervaloDe(2, 4);
const TERCA_MENOR = intervaloDe(2, 3);
const QUINTA = intervaloDe(4, 7, false);   // a única nota que uma posição pode omitir
const SETIMA_MENOR = intervaloDe(6, 10);
const SETIMA_MAIOR = intervaloDe(6, 11);
const NONA = intervaloDe(1, 2);

export const TIPOS = {
    maior: { sufixo: "", nome: "maior", intervalos: [TONICA, TERCA_MAIOR, QUINTA] },
    menor: { sufixo: "m", nome: "menor", intervalos: [TONICA, TERCA_MENOR, QUINTA] },
    setima: { sufixo: "7", nome: "com sétima", intervalos: [TONICA, TERCA_MAIOR, QUINTA, SETIMA_MENOR] },
    menor_setima: { sufixo: "m7", nome: "menor com sétima", intervalos: [TONICA, TERCA_MENOR, QUINTA, SETIMA_MENOR] },
    setima_maior: { sufixo: "7M", nome: "com sétima maior", intervalos: [TONICA, TERCA_MAIOR, QUINTA, SETIMA_MAIOR] },
    menor_nona: { sufixo: "m7(9)", nome: "menor com sétima e nona", intervalos: [TONICA, TERCA_MENOR, QUINTA, SETIMA_MENOR, NONA] }
};

function tipoDe(tipo) {
    const definicao = TIPOS[tipo];
    if (!definicao) throw new Error(`tipo de acorde desconhecido: ${tipo}`);
    return definicao;
}

export function notasDoAcorde(fundamental, tipo) {
    return tipoDe(tipo).intervalos.map(i => ({
        nota: intervalo(fundamental, i.graus, i.semitons),
        classe: (classe(fundamental) + i.semitons) % 12,
        essencial: i.essencial
    }));
}

export function cifra(fundamental, tipo, baixo) {
    const barra = baixo && baixo !== fundamental ? `/${formatarNota(baixo)}` : "";
    return formatarNota(fundamental) + tipoDe(tipo).sufixo + barra;
}

export const nomeDoAcorde = (fundamental, tipo) => `${nomeDaNota(fundamental)} ${tipoDe(tipo).nome}`;
