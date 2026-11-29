// Altura (frequência fundamental) de um trecho de som, pelo método YIN
// (de Cheveigné e Kawahara, 2002). Funções puras: recebem amostras, não conhecem o microfone.

export const FREQUENCIA_MINIMA = 65;       // acima do zumbido de 60 Hz da rede; cobre afinações até o Dó grave
export const FREQUENCIA_MAXIMA = 1400;     // pouco acima do Mi da 24ª casa
export const NIVEL_MINIMO = 0.003;         // abaixo disso é silêncio

const APERIODICIDADE_MAXIMA = 0.2;         // acima disso o trecho é ruído, não nota
const TOLERANCIA = 0.05;                   // quão perto do melhor período um mais curto precisa estar

/** Volume do trecho (RMS), de 0 a 1. */
export function nivel(amostras) {
    let soma = 0;
    for (const amostra of amostras) soma += amostra * amostra;
    return Math.sqrt(soma / amostras.length);
}

/**
 * Quanto o trecho mais fraco (de 4) ainda tem do volume do mais forte, de 0 a 1. Uma nota se
 * mantém pelo trecho inteiro; um estalo, como o clique do metrônomo, concentra-se num pedaço.
 */
export function sustentacao(amostras) {
    const parte = Math.floor(amostras.length / 4);
    const niveis = [0, 1, 2, 3].map(i => nivel(amostras.subarray(i * parte, (i + 1) * parte)));
    return Math.min(...niveis) / (Math.max(...niveis) || 1);
}

/** { frequencia, clareza (0 a 1) } ou null quando não há uma nota reconhecível. */
export function detectarAltura(amostras, taxa) {
    const menorPeriodo = Math.max(2, Math.floor(taxa / FREQUENCIA_MAXIMA));
    const maiorPeriodo = Math.ceil(taxa / FREQUENCIA_MINIMA);
    const comparadas = amostras.length - maiorPeriodo - 1;
    if (comparadas < maiorPeriodo) throw new Error(`trecho curto demais: ${amostras.length} amostras a ${taxa} Hz`);

    // diferença entre o sinal e ele mesmo atrasado, e a versão normalizada pela média acumulada
    const diferenca = new Float64Array(maiorPeriodo + 2);
    const normalizada = new Float64Array(maiorPeriodo + 2);
    normalizada[0] = 1;
    let acumulada = 0;
    for (let atraso = 1; atraso <= maiorPeriodo + 1; atraso++) {
        let soma = 0;
        for (let i = 0; i < comparadas; i++) {
            const d = amostras[i] - amostras[i + atraso];
            soma += d * d;
        }
        diferenca[atraso] = soma;
        acumulada += soma;
        normalizada[atraso] = acumulada ? soma * atraso / acumulada : 1;
    }

    const vales = [];
    for (let atraso = menorPeriodo; atraso <= maiorPeriodo; atraso++) {
        if (normalizada[atraso] < normalizada[atraso - 1] && normalizada[atraso] <= normalizada[atraso + 1]) vales.push(atraso);
    }
    const melhor = Math.min(...vales.map(v => normalizada[v]));
    if (!(melhor <= APERIODICIDADE_MAXIMA)) return null;

    // o mais curto entre os quase tão bons quanto o melhor: evita ouvir a oitava de baixo (múltiplos
    // do período) sem cair na de cima quando o segundo harmônico é mais forte que a fundamental
    const periodo = vales.find(v => normalizada[v] <= melhor + TOLERANCIA);

    // interpolação parabólica: o período verdadeiro quase nunca cai numa amostra inteira
    const antes = diferenca[periodo - 1], no = diferenca[periodo], depois = diferenca[periodo + 1];
    const curvatura = antes - 2 * no + depois;
    const ajuste = curvatura > 0 ? Math.max(-1, Math.min(1, (antes - depois) / (2 * curvatura))) : 0;

    return { frequencia: taxa / (periodo + ajuste), clareza: 1 - normalizada[periodo] };
}
