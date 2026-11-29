import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import { LARGURA, ALTURA, CENTRO, RAIO, ESCALA, anguloDoPonteiro, ponto, arco, marcas } from "./geometria_mostrador.js";
import { situacaoDaAfinacao, referenciaDaNota, TOLERANCIA_CENTS } from "../dominio/afinacao.js";
import { formatarNota, nomeDaNota } from "../dominio/notas.js";

const SVG = "http://www.w3.org/2000/svg";
const AVISOS = {
    baixa: (nota, ajuste) => `♭ Baixo para ${nota}${ajuste ? `: ${ajuste.baixa}` : ""}`,
    alta: (nota, ajuste) => `♯ Alto para ${nota}${ajuste ? `: ${ajuste.alta}` : ""}`,
    afinada: nota => `✓ ${nota} afinado`
};
const decimal = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const comSinal = new Intl.NumberFormat("pt-BR", { signDisplay: "exceptZero" });

const criar = (nome, atributos, texto) => {
    const elemento = document.createElementNS(SVG, nome);
    for (const [atributo, valor] of Object.entries(atributos)) elemento.setAttribute(atributo, valor);
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
};

function estadoDa(leitura, instrumento) {
    const situacao = leitura && situacaoDaAfinacao(leitura.cents);
    const nota = leitura ? formatarNota(leitura.nota) : "–";
    const referencias = instrumento?.referencias ?? [];
    const referencia = leitura && referenciaDaNota(referencias, leitura.midi);
    return {
        nota,
        oitava: leitura?.oitava ?? "",
        nome: leitura ? nomeDaNota(leitura.nota) : "",
        medida: leitura ? `${comSinal.format(leitura.cents).replace("-", "−")} cents · ${decimal.format(leitura.frequencia)} Hz` : "",
        aviso: leitura ? AVISOS[situacao](nota, instrumento?.ajuste) : "",
        pedido: instrumento?.pedido ?? "",
        nomeDasReferencias: instrumento?.nomeDasReferencias ?? "",
        vazio: !leitura,
        apagado: leitura ? !leitura.presente : false,
        baixa: situacao === "baixa",
        alta: situacao === "alta",
        afinada: situacao === "afinada",
        referencias: referencias.map(r => {
            const tocada = r === referencia;
            return { id: r.rotulo, rotulo: r.rotulo, nota: formatarNota(r.nota), tocada, atual: tocada ? "true" : null };
        })
    };
}

/**
 * <mostrador-afinador>: mostrador analógico, nota e notas de referência do instrumento (as cordas
 * soltas, no violão). Recebe `instrumento` e só desenha o que chega em `mostrar(leitura)`:
 * { midi, nota, oitava, cents, frequencia, presente } ou null.
 */
export class MostradorAfinador extends ReactiveComponent {
    #leitura = null;
    #instrumento = null;
    #ponteiro = null;

    constructor() {
        super({ templateUrl: "mostrador_afinador.html", shadowDom: false }, import.meta.url);
    }

    onLoad() {
        super.onLoad();
        this.refs.desenho.replaceChildren(this.#desenhar());
        this.mostrar(this.#leitura);
    }

    set instrumento(instrumento) {
        this.#instrumento = instrumento;
        this.mostrar(this.#leitura);
    }

    mostrar(leitura) {
        this.#leitura = leitura;
        if (!this.#ponteiro) return;        // antes do template carregar; onLoad redesenha
        this.#ponteiro.style.transform = `rotate(${anguloDoPonteiro(leitura?.cents ?? -ESCALA).toFixed(1)}deg)`;
        this.state = estadoDa(leitura, this.#instrumento);
    }

    #desenhar() {
        const svg = criar("svg", { viewBox: `0 0 ${LARGURA} ${ALTURA}`, "aria-hidden": "true" });
        svg.append(
            criar("path", { class: "trilho", d: arco(-ESCALA, ESCALA, RAIO) }),
            criar("path", { class: "faixa-certa", d: arco(-TOLERANCIA_CENTS, TOLERANCIA_CENTS, RAIO) })
        );
        for (const { de, ate } of marcas()) {
            svg.append(criar("line", { class: "marca", x1: de.x, y1: de.y, x2: ate.x, y2: ate.y }));
        }
        for (const [cents, texto] of [[-ESCALA, "−50"], [0, "0"], [ESCALA, "+50"]]) {
            const { x, y } = ponto(cents, RAIO + 12);
            svg.append(criar("text", { class: "numero", x, y: y + 3 }, texto));
        }
        svg.append(
            criar("text", { class: "sinal", x: 34, y: 120 }, "♭"),
            criar("text", { class: "sinal", x: LARGURA - 34, y: 120 }, "♯")
        );
        this.#ponteiro = criar("line", { class: "ponteiro", x1: CENTRO.x, y1: CENTRO.y, x2: CENTRO.x, y2: CENTRO.y - RAIO + 8 });
        this.#ponteiro.style.transformOrigin = `${CENTRO.x}px ${CENTRO.y}px`;
        svg.append(this.#ponteiro, criar("circle", { class: "eixo", cx: CENTRO.x, cy: CENTRO.y, r: 7 }));
        return svg;
    }
}

customElements.define("mostrador-afinador", MostradorAfinador);
