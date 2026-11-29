import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import "../componentes/controle_afinador.js";

/** <tela-afinador>: o afinador em tamanho inteiro, com as orientações. Recebe `escuta`. */
export class TelaAfinador extends ReactiveComponent {
    constructor() {
        super({ templateUrl: "tela_afinador.html", shadowDom: false }, import.meta.url);
    }

    onLoad() {
        super.onLoad();
        this.refs.afinador.escuta = this.escuta;
    }
}

customElements.define("tela-afinador", TelaAfinador);
