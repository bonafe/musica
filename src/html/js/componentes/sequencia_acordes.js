import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import "./diagrama_acorde.js";

/**
 * <sequencia-acordes>: diagramas lado a lado.
 * Entra: montar(acordes) e destacar(atual, proximo). Sai: "alternar-posicao" { indice }.
 */
export class SequenciaAcordes extends ReactiveComponent {
    #atual = null;

    constructor() {
        super({ templateUrl: "sequencia_acordes.html", shadowDom: false }, import.meta.url);
    }

    montar(acordes) {
        this.#atual = null;
        this.state = {
            itens: acordes.map(a => ({
                id: a.indice,
                grau: a.grau,
                duracao: a.compassos === 1 ? "1 compasso" : `${a.compassos} compassos`,
                diagrama: { cifra: a.cifra, nome: a.nome, rotulo: a.posicao.rotulo, casas: a.posicao.casas, dedos: a.posicao.dedos },
                temOutras: a.posicoes.length > 1,
                contagem: `posição ${a.escolhida + 1}/${a.posicoes.length}`,
                rotuloTrocar: `Trocar a posição de ${a.nome}`,
                atual: false,
                proximo: false
            }))
        };
    }

    /** destacar() sem argumentos apaga o destaque. */
    destacar(atual = null, proximo = null) {
        if (!this.state) return;
        const itens = this.state.itens.map(item => ({
            ...item, atual: item.id === atual, proximo: item.id === proximo && proximo !== atual
        }));
        this.state = { itens };

        if (atual !== null && atual !== this.#atual) {
            this.querySelector(".acorde.atual")?.scrollIntoView({ block: "nearest" });
        }
        this.#atual = atual;
    }

    trocar(evento, escopo) {
        this.dispatchEvent(new CustomEvent("alternar-posicao", { bubbles: true, detail: { indice: escopo.item.id } }));
    }
}

customElements.define("sequencia-acordes", SequenciaAcordes);
