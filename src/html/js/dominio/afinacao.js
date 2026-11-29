// Da frequência à nota: temperamento igual, Lá de referência em 440 Hz (docs/especificacao.md §10).
import { AFINACAO } from "./formas.js";

export const LA_PADRAO = 440;
export const TOLERANCIA_CENTS = 5;

const CROMATICA = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
const HISTERESE = 0.55;     // em semitons: na fronteira entre duas notas, o nome não fica pulando
const SALTO = 0.6;          // diferença que já é outra nota, não a mesma sendo afinada
const CONFIRMACOES = 4;     // leituras seguidas para aceitar nota nova: um estalo que ressoa gera até 3
const RECENTES = 5;
const PERMANENCIA_S = 1.5;  // quanto a última nota continua na tela depois do silêncio

/** Número MIDI com fração: 69 = Lá 440; cada unidade é um semitom. */
export const midiDaFrequencia = (frequencia, la = LA_PADRAO) => 69 + 12 * Math.log2(frequencia / la);
export const frequenciaDoMidi = (midi, la = LA_PADRAO) => la * 2 ** ((midi - 69) / 12);

/** Nota mais próxima e o desvio em cents (centésimos de semitom). `anterior` é o MIDI que estava na tela. */
export function lerNota(frequencia, anterior = null) {
    const exato = midiDaFrequencia(frequencia);
    const midi = anterior !== null && Math.abs(exato - anterior) <= HISTERESE ? anterior : Math.round(exato);
    return {
        midi, frequencia,
        nota: CROMATICA[midi % 12],
        oitava: Math.floor(midi / 12) - 1,
        cents: Math.round((exato - midi) * 100)
    };
}

export const situacaoDaAfinacao = cents => Math.abs(cents) <= TOLERANCIA_CENTS ? "afinada" : cents < 0 ? "baixa" : "alta";

/** Número (6 a 1) da corda solta que dá essa nota na afinação padrão, ou null. */
export function cordaSolta(midi) {
    const indice = AFINACAO.indexOf(midi);
    return indice < 0 ? null : AFINACAO.length - indice;
}

const mediana = valores => {
    const ordem = [...valores].sort((a, b) => a - b);
    const meio = Math.floor(ordem.length / 2);
    return ordem.length % 2 ? ordem[meio] : (ordem[meio - 1] + ordem[meio]) / 2;
};

/** Acalma as leituras cruas: descarta saltos isolados, suaviza pela mediana e segura a nota no silêncio. */
export class Estabilizador {
    #recentes = [];
    #candidatas = [];
    #leitura = null;
    #ouvidaEm = 0;

    /** `frequencia` null = nada reconhecível. Devolve a leitura a mostrar (com `presente`) ou null. */
    atualizar(frequencia, tempo) {
        if (frequencia === null) {
            this.#candidatas = [];
            if (this.#leitura && tempo - this.#ouvidaEm > PERMANENCIA_S) this.#esquecer();
            return this.#leitura && { ...this.#leitura, presente: false };
        }
        const midi = midiDaFrequencia(frequencia);
        let anterior = this.#leitura?.midi ?? null;

        if (this.#recentes.length && Math.abs(midi - mediana(this.#recentes)) <= SALTO) {
            this.#candidatas = [];
            this.#recentes = [...this.#recentes, midi].slice(-RECENTES);
        } else {
            const segue = this.#candidatas.length && Math.abs(midi - this.#candidatas.at(-1)) <= SALTO;
            this.#candidatas = segue ? [...this.#candidatas, midi] : [midi];
            if (this.#candidatas.length < CONFIRMACOES) return this.#leitura && { ...this.#leitura, presente: false };
            this.#recentes = this.#candidatas;
            this.#candidatas = [];
            anterior = null;
        }
        this.#ouvidaEm = tempo;
        this.#leitura = lerNota(frequenciaDoMidi(mediana(this.#recentes)), anterior);
        return { ...this.#leitura, presente: true };
    }

    #esquecer() {
        this.#recentes = [];
        this.#leitura = null;
    }
}
