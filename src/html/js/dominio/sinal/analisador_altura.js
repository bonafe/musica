// Um analisador é o ponto de extensão da escuta (docs/especificacao.md §9):
//   { nome, janela(taxa) → { tamanho, salto }, analisar(amostras, taxa) → resultado }
// A escuta emite um evento `nome` com o resultado de cada janela. Pode guardar estado entre janelas.
import { detectarAltura, nivel, sustentacao, NIVEL_MINIMO } from "./altura.js";

const DURACAO_S = 0.08;     // cabem mais de cinco ciclos da nota mais grave
const SUSTENTACAO_MINIMA = 0.05;

export const criarAnalisadorDeAltura = () => ({
    nome: "altura",

    janela(taxa) {
        const tamanho = 2 ** Math.ceil(Math.log2(taxa * DURACAO_S));
        return { tamanho, salto: tamanho / 2 };
    },

    analisar(amostras, taxa) {
        const volume = nivel(amostras);
        const soa = volume >= NIVEL_MINIMO && sustentacao(amostras) >= SUSTENTACAO_MINIMA;
        const altura = soa ? detectarAltura(amostras, taxa) : null;
        return { nivel: volume, frequencia: altura?.frequencia ?? null, clareza: altura?.clareza ?? 0 };
    }
});
