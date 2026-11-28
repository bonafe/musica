import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import "../componentes/sequencia_acordes.js";
import "../componentes/controle_metronomo.js";
import { TONS, formatarNota } from "../dominio/notas.js";
import { montarProgressao, acordeNoCompasso } from "../dominio/progressoes.js";

/** <tela-progressoes>: recebe `dados` { catalogo, progressoes } e `motor`; liga sequência e metrônomo. */
export class TelaProgressoes extends ReactiveComponent {
    #escolhas = {};
    #acordes = [];
    #destaque = [];

    constructor() {
        super({ templateUrl: "tela_progressoes.html", shadowDom: false }, import.meta.url);
    }

    onLoad() {
        super.onLoad();
        this.refs.metronomo.motor = this.motor;
        const { progressoes } = this.dados;
        this.state = {
            progressoes: progressoes.map(({ id, nome }) => ({ id, nome })),
            tons: TONS.map(id => ({ id, rotulo: formatarNota(id) })),
            progressao: progressoes[0].id,
            tom: "C",
            descricao: progressoes[0].descricao
        };
        this.#montar();
    }

    mudarProgressao(evento) {
        const progressao = this.dados.progressoes.find(p => p.id === evento.target.value);
        this.#recomecar({ progressao: progressao.id, descricao: progressao.descricao });
    }

    mudarTom(evento) {
        this.#recomecar({ tom: evento.target.value });
    }

    alternarPosicao({ detail }) {
        const acorde = this.#acordes[detail.indice];
        this.#escolhas[detail.indice] = (acorde.escolhida + 1) % acorde.posicoes.length;
        this.#montar();
    }

    aoTempo({ detail }) {
        if (detail.contagem) {
            this.#destacar(null, 0);
        } else {
            const { atual, proximo } = acordeNoCompasso(this.#acordes, detail.compasso);
            this.#destacar(atual, proximo);
        }
    }

    aoParar() {
        this.#destacar();
    }

    #recomecar(mudanca) {
        this.refs.metronomo.parar();
        this.#escolhas = {};
        this.state = { ...this.state, ...mudanca };
        this.#montar();
    }

    #montar() {
        const progressao = this.dados.progressoes.find(p => p.id === this.state.progressao);
        this.#acordes = montarProgressao(this.dados.catalogo, progressao, this.state.tom, this.#escolhas);
        this.refs.sequencia.montar(this.#acordes);
        this.refs.sequencia.destacar(...this.#destaque);
    }

    #destacar(...destaque) {
        this.#destaque = destaque;
        this.refs.sequencia.destacar(...destaque);
    }
}

customElements.define("tela-progressoes", TelaProgressoes);
