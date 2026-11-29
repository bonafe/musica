import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import "../componentes/diagrama_acorde.js";
import "../componentes/painel_escuta.js";
import { TONS, formatarNota } from "../dominio/notas.js";
import { TIPOS, cifra, nomeDoAcorde } from "../dominio/acordes.js";
import { posicoesDoAcorde } from "../dominio/formas.js";

/** <tela-acordes>: todas as posições de uma tônica, por tipo. Recebe `dados` { catalogo }, `escuta` e `instrumento`. */
export class TelaAcordes extends ReactiveComponent {
    constructor() {
        super({ templateUrl: "tela_acordes.html", shadowDom: false }, import.meta.url);
    }

    onLoad() {
        super.onLoad();
        Object.assign(this.refs.painel, { escuta: this.escuta, instrumento: this.instrumento });
        this.#mostrar("C");
    }

    mudarTom(evento) {
        this.#mostrar(evento.target.value);
    }

    #mostrar(tom) {
        this.state = {
            tom,
            tons: TONS.map(id => ({ id, rotulo: formatarNota(id) })),
            grupos: Object.keys(TIPOS).map(tipo => ({
                id: tipo,
                titulo: nomeDoAcorde(tom, tipo),
                posicoes: posicoesDoAcorde(this.dados.catalogo, tom, tipo).map(p => ({
                    id: p.id,
                    diagrama: { cifra: cifra(tom, tipo), nome: nomeDoAcorde(tom, tipo), rotulo: p.rotulo, casas: p.casas, dedos: p.dedos }
                }))
            }))
        };
    }
}

customElements.define("tela-acordes", TelaAcordes);
