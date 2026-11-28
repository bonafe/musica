import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import { COMPASSOS, BPM_MINIMO, BPM_MAXIMO, limitarBpm } from "../dominio/compasso.js";

const pulsos = (compasso, ativo = null) => COMPASSOS[compasso].forcas.map((forca, i) => ({ id: i, forte: forca > 0, ativo: i === ativo }));

/**
 * <controle-metronomo>: o motor de áudio entra pela propriedade `motor`.
 * Sai: "tempo" (posição do clique) e "parado". iniciar()/parar() também são públicos.
 */
export class ControleMetronomo extends ReactiveComponent {
    #motor = null;
    #aoEsconder = () => { if (document.hidden) this.parar(); };

    constructor() {
        super({ templateUrl: "controle_metronomo.html", shadowDom: false }, import.meta.url);
    }

    connectedCallback() {
        super.connectedCallback();
        this.state ??= {
            bpm: 80, compasso: "4/4", tocando: false, rotulo: "▶ Iniciar", situacao: "",
            minimo: BPM_MINIMO, maximo: BPM_MAXIMO, pulsos: pulsos("4/4")
        };
        document.addEventListener("visibilitychange", this.#aoEsconder);
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        document.removeEventListener("visibilitychange", this.#aoEsconder);
        this.parar();
    }

    set motor(motor) {
        this.#motor = motor;
        motor.addEventListener("tempo", ({ detail }) => this.#aoTempo(detail));
        motor.addEventListener("parado", () => this.#aoParar());
    }

    get motor() {
        return this.#motor;
    }

    iniciar() {
        if (!this.#motor || this.#motor.tocando) return;
        this.#motor.bpm = this.state.bpm;
        this.#motor.compasso = this.state.compasso;
        this.state = { ...this.state, tocando: true, rotulo: "■ Parar", situacao: "Contagem…" };
        this.#motor.iniciar();
    }

    parar() {
        this.#motor?.parar();
    }

    alternar() {
        if (this.#motor?.tocando) this.parar();
        else this.iniciar();
    }

    definirBpm(valor) {
        const bpm = limitarBpm(valor);
        if (this.#motor) this.#motor.bpm = bpm;
        this.state = { ...this.state, bpm };
    }

    deslizar(evento) { this.definirBpm(evento.target.value); }
    diminuir() { this.definirBpm(this.state.bpm - 1); }
    aumentar() { this.definirBpm(this.state.bpm + 1); }

    mudarCompasso(evento) {
        const compasso = evento.target.value;
        this.parar();
        this.state = { ...this.state, compasso, pulsos: pulsos(compasso) };
    }

    #aoTempo(detalhe) {
        this.state = {
            ...this.state,
            situacao: detalhe.contagem ? `Contagem: ${detalhe.pulso + 1}` : `Compasso ${detalhe.compasso + 1}`,
            pulsos: pulsos(this.state.compasso, detalhe.pulso)
        };
        this.dispatchEvent(new CustomEvent("tempo", { bubbles: true, detail: detalhe }));
    }

    #aoParar() {
        this.state = { ...this.state, tocando: false, rotulo: "▶ Iniciar", situacao: "", pulsos: pulsos(this.state.compasso) };
        this.dispatchEvent(new CustomEvent("parado", { bubbles: true }));
    }
}

customElements.define("controle-metronomo", ControleMetronomo);
