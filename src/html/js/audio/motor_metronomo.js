// Cliques agendados no relógio do Web Audio com antecedência: o setInterval só abastece a agenda,
// então atrasos do navegador não entortam o andamento. O envelope do som e o desbloqueio por gesto
// vêm de nossotreino/js/sinal-sonoro.js.
import { intervaloEntreCliques, posicaoDoClique, limitarBpm } from "../dominio/compasso.js";

const REVISAO_MS = 25;
const ANTECEDENCIA_S = 0.12;
const FREQUENCIAS = [800, 1100, 1600];      // por força

export class MotorMetronomo extends EventTarget {
    bpm = 80;
    compasso = "4/4";

    #criarContexto;
    #contexto = null;
    #revisao = null;
    #avisos = new Set();
    #proximo = 0;
    #numero = 0;

    constructor(criarContexto = () => new AudioContext()) {
        super();
        this.#criarContexto = criarContexto;
    }

    get tocando() {
        return this.#revisao !== null;
    }

    /** Chame dentro de um gesto da pessoa: navegadores só liberam áudio assim. */
    iniciar() {
        if (this.tocando) return;
        this.#contexto ??= this.#criarContexto();
        this.#contexto.resume();
        this.bpm = limitarBpm(this.bpm);
        this.#numero = 0;
        this.#proximo = this.#contexto.currentTime + 0.1;
        this.#revisao = setInterval(() => this.#agendar(), REVISAO_MS);
        this.#agendar();
    }

    parar() {
        if (!this.tocando) return;
        clearInterval(this.#revisao);
        this.#revisao = null;
        this.#avisos.forEach(clearTimeout);
        this.#avisos.clear();
        // suspender cala também os cliques que já estavam agendados
        this.#contexto.suspend();
        this.dispatchEvent(new CustomEvent("parado"));
    }

    #agendar() {
        while (this.#proximo < this.#contexto.currentTime + ANTECEDENCIA_S) {
            const detalhe = posicaoDoClique(this.#numero, this.compasso);
            this.#soar(this.#proximo, detalhe.forca);
            const aviso = setTimeout(() => {
                this.#avisos.delete(aviso);
                this.dispatchEvent(new CustomEvent("tempo", { detail: detalhe }));
            }, Math.max(0, (this.#proximo - this.#contexto.currentTime) * 1000));
            this.#avisos.add(aviso);
            this.#proximo += intervaloEntreCliques(this.bpm, this.compasso);
            this.#numero++;
        }
    }

    #soar(quando, forca) {
        const oscilador = this.#contexto.createOscillator();
        const ganho = this.#contexto.createGain();
        oscilador.type = "square";
        oscilador.frequency.setValueAtTime(FREQUENCIAS[forca], quando);
        ganho.gain.setValueAtTime(0.0001, quando);
        ganho.gain.exponentialRampToValueAtTime(forca ? 0.4 : 0.25, quando + 0.004);
        ganho.gain.exponentialRampToValueAtTime(0.0001, quando + 0.05);
        oscilador.connect(ganho);
        ganho.connect(this.#contexto.destination);
        oscilador.start(quando);
        oscilador.stop(quando + 0.07);
    }
}
