// Quanto há de som em cada faixa de frequência, para um visor de barras (docs/especificacao.md §10).

export const BARRAS = 5;
const DE_HZ = 100, ATE_HZ = 4000;       // do grave de uma voz ao brilho das consoantes
const PISO_DB = -60, TETO_DB = -12;     // abaixo do piso a barra fica no chão; no teto, cheia

/** Transformada rápida de Fourier, no lugar; o tamanho tem de ser potência de 2. */
function transformar(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
        let bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; }
    }
    for (let tam = 2; tam <= n; tam *= 2) {
        const passo = -2 * Math.PI / tam;
        for (let i = 0; i < n; i += tam) {
            for (let k = 0; k < tam / 2; k++) {
                const c = Math.cos(passo * k), s = Math.sin(passo * k), a = i + k, b = a + tam / 2;
                const tr = re[b] * c - im[b] * s, ti = re[b] * s + im[b] * c;
                re[b] = re[a] - tr; im[b] = im[a] - ti;
                re[a] += tr; im[a] += ti;
            }
        }
    }
}

/** `quantas` valores de 0 a 1, do grave ao agudo, em faixas de largura igual na escala logarítmica. */
export function barrasDoEspectro(amostras, taxa, quantas = BARRAS) {
    const n = 2 ** Math.floor(Math.log2(amostras.length));
    const re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < n; i++) re[i] = amostras[i] * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)));    // janela de Hann
    transformar(re, im);
    const razao = (ATE_HZ / DE_HZ) ** (1 / quantas);
    return Array.from({ length: quantas }, (_, faixa) => {
        const de = Math.max(1, Math.round(DE_HZ * razao ** faixa * n / taxa));
        const ate = Math.min(n / 2, Math.max(de + 1, Math.round(DE_HZ * razao ** (faixa + 1) * n / taxa)));
        let maior = 0;
        for (let k = de; k < ate; k++) maior = Math.max(maior, Math.hypot(re[k], im[k]));
        const db = 20 * Math.log10(maior * 4 / n || 1e-9);           // 4/n: uma senoide de amplitude 1 dá 0 dB
        return Math.max(0, Math.min(1, (db - PISO_DB) / (TETO_DB - PISO_DB)));
    });
}

/** Analisador "espectro": { barras (de 0 a 1, do grave ao agudo) }. */
export const criarAnalisadorDeEspectro = (quantas = BARRAS) => {
    let taxaDoSom = 48000;
    return {
        nome: "espectro",

        janela(taxa) {
            taxaDoSom = taxa;
            const tamanho = 2 ** Math.round(Math.log2(taxa * 0.02));
            return { tamanho, salto: tamanho };
        },

        analisar(amostras) {
            return { barras: barrasDoEspectro(amostras, taxaDoSom, quantas) };
        }
    };
};
