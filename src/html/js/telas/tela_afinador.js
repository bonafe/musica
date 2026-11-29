import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import "../componentes/painel_escuta.js";

/** <tela-afinador>: o painel de escuta em tamanho inteiro, com as orientações. Recebe `escuta` e `instrumento`. */
export class TelaAfinador extends ReactiveComponent {
    constructor() {
        super({ templateUrl: "tela_afinador.html", shadowDom: false }, import.meta.url);
    }

    onLoad() {
        super.onLoad();
        const { orientacao, afinacao } = this.instrumento;
        this.state = { orientacao, afinacao };
        Object.assign(this.refs.painel, { escuta: this.escuta, instrumento: this.instrumento });
    }
}

customElements.define("tela-afinador", TelaAfinador);
