import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import { LARGURA, ALTURA, caminhoDaOnda } from "./geometria_onda.js";

const SVG = "http://www.w3.org/2000/svg";
const TETO_MINIMO = 0.04;      // o ruído de fundo não é ampliado até parecer som
const QUEDA = 0.95;            // por quadro: a ampliação volta devagar, para o desenho não pulsar

const criar = (nome, atributos) => {
    const elemento = document.createElementNS(SVG, nome);
    for (const [atributo, valor] of Object.entries(atributos)) elemento.setAttribute(atributo, valor);
    return elemento;
};

/**
 * <visor-onda>: a onda do som, ampliada para caber bem. Só desenha o que recebe em
 * `mostrar({ pontos, pico })`; `limpar()` volta à linha de repouso.
 */
export class VisorOnda extends ReactiveComponent {
    #linhas = [];
    #caminho = caminhoDaOnda([]);
    #teto = TETO_MINIMO;

    constructor() {
        super({ templateUrl: "visor_onda.html", shadowDom: false }, import.meta.url);
    }

    onLoad() {
        super.onLoad();
        const svg = criar("svg", { viewBox: `0 0 ${LARGURA} ${ALTURA}`, preserveAspectRatio: "none", "aria-hidden": "true" });
        const repouso = criar("line", { class: "eixo-zero", x1: 0, y1: ALTURA / 2, x2: LARGURA, y2: ALTURA / 2 });
        this.#linhas = ["brilho", "linha"].map(classe => criar("path", { class: classe }));
        svg.append(repouso, ...this.#linhas);
        this.refs.desenho.replaceChildren(svg);
        this.#desenhar(this.#caminho);
    }

    mostrar({ pontos, pico }) {
        this.#teto = Math.max(pico, this.#teto * QUEDA, TETO_MINIMO);
        this.#desenhar(caminhoDaOnda(pontos, this.#teto));
    }

    limpar() {
        this.#teto = TETO_MINIMO;
        this.#desenhar(caminhoDaOnda([]));
    }

    #desenhar(caminho) {
        this.#caminho = caminho;
        for (const linha of this.#linhas) linha.setAttribute("d", caminho);
    }
}

customElements.define("visor-onda", VisorOnda);
