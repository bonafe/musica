// O desenho da onda: um trecho curto do som, pronto para mostrar (docs/especificacao.md §10).

const DURACAO_S = 0.04;        // metade é desenhada; a outra dá folga para achar o começo de um ciclo
export const PONTOS = 256;

/**
 * Onde começar o desenho para a onda não correr de um quadro para outro: na subida por zero que
 * antecede o maior pico. `trecho` é quantas amostras serão desenhadas.
 */
export function inicioDoCiclo(amostras, trecho) {
    const limite = amostras.length - trecho;
    const sobe = i => amostras[i - 1] < 0 && amostras[i] >= 0;
    let pico = 0;
    for (let i = 1; i <= limite; i++) if (amostras[i] > amostras[pico]) pico = i;
    for (let i = pico; i > 0; i--) if (sobe(i)) return i;
    for (let i = pico + 1; i <= limite; i++) if (sobe(i)) return i;
    return 0;
}

/** Analisador "onda": { pontos (amplitudes de -1 a 1), pico (a maior delas, em módulo) }. */
export const criarAnalisadorDeOnda = () => ({
    nome: "onda",

    janela(taxa) {
        const tamanho = 2 ** Math.ceil(Math.log2(taxa * DURACAO_S));
        return { tamanho, salto: tamanho / 2 };
    },

    analisar(amostras) {
        const trecho = amostras.length / 2;
        const inicio = inicioDoCiclo(amostras, trecho);
        const porPonto = trecho / PONTOS;
        const pontos = Array.from({ length: PONTOS }, (_, i) => {
            const de = inicio + Math.floor(i * porPonto), ate = inicio + Math.floor((i + 1) * porPonto);
            let soma = 0;
            for (let j = de; j < ate; j++) soma += amostras[j];
            return soma / (ate - de);
        });
        return { pontos, pico: Math.max(...pontos.map(Math.abs)) };
    }
});
