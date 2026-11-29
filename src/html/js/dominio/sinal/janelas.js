/**
 * Junta os blocos que chegam do microfone em janelas de `tamanho` amostras, uma a cada `salto`,
 * sem perder amostra nenhuma (detectar ataques e trocas de acorde depende disso).
 */
export class Janelas {
    #amostras;
    #salto;
    #cheias = 0;
    #lidas = 0;

    constructor(tamanho, salto) {
        if (!(salto > 0 && salto <= tamanho)) throw new Error(`salto inválido: ${salto}`);
        this.#amostras = new Float32Array(tamanho);
        this.#salto = salto;
    }

    /** Chama `aoCompletar(janela, lidas)` a cada janela pronta; `lidas` conta as amostras até o fim dela. */
    acrescentar(bloco, aoCompletar) {
        const tamanho = this.#amostras.length;
        for (let inicio = 0; inicio < bloco.length;) {
            const quantas = Math.min(bloco.length - inicio, tamanho - this.#cheias);
            this.#amostras.set(bloco.subarray(inicio, inicio + quantas), this.#cheias);
            this.#cheias += quantas;
            this.#lidas += quantas;
            inicio += quantas;
            if (this.#cheias === tamanho) {
                aoCompletar(this.#amostras.slice(), this.#lidas);
                this.#amostras.copyWithin(0, this.#salto);
                this.#cheias -= this.#salto;
            }
        }
    }
}
