// Liga a captura aos analisadores (docs/especificacao.md §9). É o único lugar que sabe onde a
// análise roda: se ela ficar pesada, muda para um Web Worker aqui, sem tocar em telas nem analisadores.
import { Janelas } from "../dominio/sinal/janelas.js";

/**
 * Eventos: "estado" ({ estado }) e um por analisador, com o nome dele, trazendo o resultado de cada
 * janela mais `tempo` (segundos de som ouvidos até o fim da janela).
 */
export class Escuta extends EventTarget {
    #captura;
    #estado = "desligada";
    #sessao = null;

    constructor(captura) {
        super();
        this.#captura = captura;
    }

    /** "desligada" | "ligando" | "ligada" */
    get estado() {
        return this.#estado;
    }

    /** Chame dentro de um gesto da pessoa. Rejeita com FalhaDeMicrofone. */
    async ligar(analisadores) {
        if (this.#sessao) return;
        const sessao = this.#sessao = { linhas: null };
        this.#mudar("ligando");
        try {
            await this.#captura.iniciar({
                aoBloco: (bloco, taxa) => {
                    sessao.linhas ??= analisadores.map(analisador => {
                        const { tamanho, salto } = analisador.janela(taxa);
                        return { analisador, janelas: new Janelas(tamanho, salto) };
                    });
                    this.#analisar(sessao, bloco, taxa);
                },
                aoEncerrar: () => this.desligar()
            });
        } catch (erro) {
            if (this.#sessao !== sessao) return;
            this.desligar();
            throw erro;
        }
        if (this.#sessao === sessao) this.#mudar("ligada");
    }

    desligar() {
        if (!this.#sessao) return;
        this.#sessao = null;
        this.#captura.parar();
        this.#mudar("desligada");
    }

    #analisar(sessao, bloco, taxa) {
        for (const { analisador, janelas } of sessao.linhas) {
            janelas.acrescentar(bloco, (janela, lidas) => {
                if (this.#sessao !== sessao) return;      // quem ouve pode ter desligado no meio
                const detail = { ...analisador.analisar(janela, taxa), tempo: lidas / taxa };
                this.dispatchEvent(new CustomEvent(analisador.nome, { detail }));
            });
        }
    }

    #mudar(estado) {
        this.#estado = estado;
        this.dispatchEvent(new CustomEvent("estado", { detail: { estado } }));
    }
}
