// Perfil do violão: o que as partes comuns a todo instrumento (escuta, afinador) precisam saber dele
// (docs/especificacao.md §14).
import { AFINACAO, NOMES_DAS_CORDAS } from "../dominio/formas.js";

export const VIOLAO = {
    id: "violao",
    // notas que o afinador destaca, da mais grave para a mais aguda
    referencias: AFINACAO.map((midi, i) => ({ midi, nota: NOMES_DAS_CORDAS[i], rotulo: `${AFINACAO.length - i}ª` })),
    nomeDasReferencias: "Cordas soltas na afinação padrão",
    pedido: "Toque uma corda",
    ajuste: { baixa: "aperte", alta: "afrouxe" },
    orientacao: "O afinador mostra a nota mais próxima do som: confira se é a da corda antes de girar a tarraxa. Termine sempre apertando; se passou do ponto, afrouxe um pouco abaixo e suba até afinar.",
    afinacao: "Afinação padrão E A D G B E"
};
