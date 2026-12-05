import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";

/**
 * <visor-espectro>: barras de frequência, do grave ao agudo. Só desenha o que recebe em
 * `mostrar({ barras })`, valores de 0 a 1; `limpar()` abaixa todas.
 */
export class VisorEspectro extends ReactiveComponent {
    #barras = [0, 0, 0, 0, 0];

    constructor() {
        super({ templateUrl: "visor_espectro.html", shadowDom: false }, import.meta.url);
    }

    onLoad() {
        super.onLoad();
        this.#desenhar();
    }

    mostrar({ barras }) {
        this.#barras = barras;
        this.#desenhar();
    }

    limpar() {
        this.#barras = this.#barras.map(() => 0);
        this.#desenhar();
    }

    #desenhar() {
        const caixa = this.refs.barras;
        if (!caixa) return;
        while (caixa.children.length < this.#barras.length) caixa.append(document.createElement("i"));
        while (caixa.children.length > this.#barras.length) caixa.lastElementChild.remove();
        this.#barras.forEach((valor, i) => caixa.children[i].style.setProperty("--altura", valor.toFixed(2)));
    }
}

customElements.define("visor-espectro", VisorEspectro);
