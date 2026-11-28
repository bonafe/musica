import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import { geometriaDoDiagrama, descreverPosicao, LARGURA, ALTURA, RAIO } from "./geometria_diagrama.js";

const SVG = "http://www.w3.org/2000/svg";

function criar(nome, atributos, texto) {
    const elemento = document.createElementNS(SVG, nome);
    Object.entries(atributos).forEach(([chave, valor]) => elemento.setAttribute(chave, valor));
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

const classes = (...nomes) => nomes.filter(Boolean).join(" ");

/**
 * <diagrama-acorde>: estado { cifra, nome, rotulo, casas, dedos }.
 * O SVG é montado aqui porque o data-for do UltimaJS não funciona dentro de SVG (D-2).
 */
export class DiagramaAcorde extends ReactiveComponent {
    constructor() {
        super({ templateUrl: "diagrama_acorde.html", shadowDom: false }, import.meta.url);
    }

    render() {
        super.render();
        if (this.loaded && this.state?.casas) this.#desenhar(this.state);
    }

    #desenhar({ casas, dedos, nome, rotulo }) {
        const g = geometriaDoDiagrama({ casas, dedos });
        const svg = criar("svg", {
            viewBox: `0 0 ${LARGURA} ${ALTURA}`, role: "img",
            "aria-label": `${nome}, ${rotulo}: ${descreverPosicao({ casas, dedos })}`
        });

        g.cordas.forEach(c => svg.append(
            criar("line", { class: "corda", x1: c.x, x2: c.x, y1: c.y1, y2: c.y2 }),
            criar("text", { class: "nome-corda", x: c.x, y: c.yNome }, c.nome)
        ));
        g.trastes.forEach(t => svg.append(criar("line", { class: classes("traste", t.nut && "nut"), x1: t.x1, x2: t.x2, y1: t.y, y2: t.y })));
        if (g.rotuloDaCasa) svg.append(criar("text", { class: "numero-casa", x: g.rotuloDaCasa.x, y: g.rotuloDaCasa.y }, g.rotuloDaCasa.texto));
        if (g.pestana) svg.append(criar("line", { class: "pestana", x1: g.pestana.x1, x2: g.pestana.x2, y1: g.pestana.y, y2: g.pestana.y }));

        g.marcas.forEach(m => svg.append(criar("text", {
            class: classes("marca", m.solta ? "solta" : "abafada", m.baixo && "baixo"), x: m.x, y: m.y
        }, m.solta ? "○" : "×")));
        g.pontos.forEach(p => svg.append(
            criar("circle", { class: classes("ponto", p.baixo && "baixo"), cx: p.x, cy: p.y, r: RAIO }),
            criar("text", { class: classes("dedo", p.baixo && "baixo"), x: p.x, y: p.y }, p.dedo)
        ));

        this.refs.desenho.replaceChildren(svg);
    }
}

customElements.define("diagrama-acorde", DiagramaAcorde);
