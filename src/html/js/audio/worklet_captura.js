// Roda na thread de áudio: entrega as amostras do microfone em blocos (de 128 em 128 inundaria a página).
// Adaptado de ultima-agora/transcription/whisper/pcm_worklet.js.
const TAMANHO_DO_BLOCO = 1024;

class CapturaViolao extends AudioWorkletProcessor {
    #bloco = new Float32Array(TAMANHO_DO_BLOCO);
    #cheias = 0;

    process(entradas) {
        const canal = entradas[0]?.[0];
        if (!canal) return true;
        for (const amostra of canal) {
            this.#bloco[this.#cheias++] = amostra;
            if (this.#cheias === TAMANHO_DO_BLOCO) {
                this.port.postMessage(this.#bloco, [this.#bloco.buffer]);
                this.#bloco = new Float32Array(TAMANHO_DO_BLOCO);
                this.#cheias = 0;
            }
        }
        return true;        // a saída fica em silêncio: nada é tocado de volta
    }
}

registerProcessor("captura-violao", CapturaViolao);
