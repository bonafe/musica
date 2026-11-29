import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import "./mostrador_afinador.js";
import "./visor_onda.js";
import { criarAnalisadorDeAltura } from "../dominio/sinal/analisador_altura.js";
import { criarAnalisadorDeOnda } from "../dominio/sinal/analisador_onda.js";
import { Estabilizador } from "../dominio/afinacao.js";

const SITUACOES = {
    desligada: () => "Microfone desligado.",
    ligando: () => "Libere o microfone quando o navegador pedir.",
    ligada: instrumento => instrumento ? `Ouvindo. ${instrumento.pedido} de cada vez.` : "Ouvindo."
};
const FALHAS = {
    "sem-suporte": "Sem acesso ao microfone aqui. Abra o app por HTTPS ou localhost, em um navegador atual.",
    "bloqueado": "Microfone bloqueado. Libere o acesso nas permissões do navegador e tente de novo.",
    "sem-microfone": "Nenhum microfone encontrado.",
    "ocupado": "Não foi possível abrir o microfone. Veja se outro aplicativo está usando.",
    "outro": "Não foi possível ligar o microfone."
};

/**
 * <painel-escuta [compacto]>: reúne o que mostra o som do instrumento. Liga o microfone a pedido,
 * pede à escuta os analisadores e entrega os resultados aos visores que contém: visor novo (o de
 * acordes, por exemplo) entra aqui, com o analisador dele.
 * Entram: `escuta` e `instrumento` (js/instrumentos/). O microfone é solto ao sair da tela ou
 * esconder a aba. Sai: "leitura" (a leitura estabilizada, ou null).
 */
export class PainelEscuta extends ReactiveComponent {
    #escuta = null;
    #instrumento = null;
    #estabilizador = new Estabilizador();
    #ouvintes = null;

    constructor() {
        super({ templateUrl: "painel_escuta.html", shadowDom: false }, import.meta.url);
    }

    connectedCallback() {
        super.connectedCallback();
        this.state ??= this.#estadoDe("desligada");
        this.#assinar();
    }

    disconnectedCallback() {
        super.disconnectedCallback();
        this.#ouvintes?.abort();
        this.#escuta?.desligar();
    }

    onLoad() {
        super.onLoad();
        this.#apresentar();
    }

    set instrumento(instrumento) {
        this.#instrumento = instrumento;
        this.#apresentar();
    }

    get instrumento() {
        return this.#instrumento;
    }

    set escuta(escuta) {
        this.#escuta = escuta;
        this.#assinar();
    }

    get escuta() {
        return this.#escuta;
    }

    async alternar() {
        if (!this.#escuta) return;
        if (this.#escuta.estado !== "desligada") {
            this.#escuta.desligar();
            return;
        }
        this.#estabilizador = new Estabilizador();
        try {
            await this.#escuta.ligar([criarAnalisadorDeAltura(), criarAnalisadorDeOnda()]);
        } catch (erro) {
            console.warn(erro.message, erro.cause ?? "");
            this.state = { ...this.state, situacao: FALHAS[erro.motivo] ?? FALHAS.outro, erro: true };
        }
    }

    /** A escuta é compartilhada entre telas: só quem está na página fica inscrito nela. */
    #assinar() {
        this.#ouvintes?.abort();
        if (!this.isConnected || !this.#escuta) return;
        const { signal } = this.#ouvintes = new AbortController();
        document.addEventListener("visibilitychange", () => {
            if (document.hidden) this.#escuta.desligar();
        }, { signal });
        this.#escuta.addEventListener("estado", ({ detail }) => this.#refletir(detail.estado), { signal });
        this.#escuta.addEventListener("altura", ({ detail }) => this.#aoOuvir(detail), { signal });
        this.#escuta.addEventListener("onda", ({ detail }) => this.refs.onda?.mostrar(detail), { signal });
        this.#apresentar();
    }

    /** Antes de o template carregar não há onde mostrar; onLoad chama de novo. */
    #apresentar() {
        if (!this.refs.mostrador) return;
        this.refs.mostrador.instrumento = this.#instrumento;
        this.#refletir(this.#escuta?.estado ?? "desligada");
    }

    #aoOuvir({ frequencia, tempo }) {
        const leitura = this.#estabilizador.atualizar(frequencia, tempo);
        this.refs.mostrador?.mostrar(leitura);
        this.dispatchEvent(new CustomEvent("leitura", { bubbles: true, detail: leitura }));
    }

    #estadoDe(estado) {
        const compacto = this.hasAttribute("compacto");
        const ligada = compacto ? "Desligar" : "Desligar microfone";
        return {
            rotulo: { desligada: "Ligar microfone", ligando: "Cancelar", ligada }[estado],
            situacao: SITUACOES[estado](this.#instrumento),
            erro: false,
            ligado: estado === "ligada",
            destaque: !compacto
        };
    }

    #refletir(estado) {
        this.state = this.#estadoDe(estado);
        if (estado === "ligada") return;
        this.refs.mostrador?.mostrar(null);
        this.refs.onda?.limpar();
    }
}

customElements.define("painel-escuta", PainelEscuta);
