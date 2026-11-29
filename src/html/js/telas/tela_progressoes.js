import { ReactiveComponent } from "../../vendor/ultima/reactive_component.js";
import "../componentes/sequencia_acordes.js";
import "../componentes/controle_metronomo.js";
import "../componentes/painel_escuta.js";
import { TONS, TONS_MENORES, formatarNota, relativaMenor, relativaMaior } from "../dominio/notas.js";
import { montarProgressao, acordeNoCompasso, categorias, filtrarProgressoes, grausDaProgressao } from "../dominio/progressoes.js";

const COPIAR = "Copiar";
const opcoes = valores => valores.map(id => ({ id, nome: id }));

/** <tela-progressoes>: recebe `dados` { catalogo, progressoes }, `motor`, `escuta` e `instrumento`; liga sequência, metrônomo e escuta. */
export class TelaProgressoes extends ReactiveComponent {
    #referencia = "C";      // tom maior de referência: nos tons menores aparece a relativa (C ↔ Am)
    #filtro = { estilo: "", sensacao: "" };
    #progressao = null;
    #escolhas = {};
    #acordes = [];
    #destaque = [];

    constructor() {
        super({ templateUrl: "tela_progressoes.html", shadowDom: false }, import.meta.url);
    }

    onLoad() {
        super.onLoad();
        this.refs.metronomo.motor = this.motor;
        Object.assign(this.refs.painel, { escuta: this.escuta, instrumento: this.instrumento });
        this.#progressao = this.dados.progressoes[0];
        this.#montar();
    }

    mudarEstilo(evento) {
        this.#filtrar("estilo", "sensacao", evento.target.value);
    }

    mudarSensacao(evento) {
        this.#filtrar("sensacao", "estilo", evento.target.value);
    }

    mudarProgressao(evento) {
        this.#trocar(this.dados.progressoes.find(p => p.id === evento.target.value));
    }

    mudarTom(evento) {
        const tom = evento.target.value;
        this.#referencia = this.#progressao.modo === "menor" ? relativaMaior(tom) : tom;
        this.#recomecar();
    }

    alternarPosicao({ detail }) {
        const acorde = this.#acordes[detail.indice];
        this.#escolhas[detail.indice] = (acorde.escolhida + 1) % acorde.posicoes.length;
        this.#montar();
    }

    async copiar() {
        try {
            await navigator.clipboard.writeText(this.state.cifras);
            this.state = { ...this.state, rotuloCopiar: "Copiado ✓" };
        } catch {
            // sem acesso à área de transferência: deixa o texto selecionado para copiar à mão
            getSelection().selectAllChildren(this.refs.cifras);
            this.state = { ...this.state, rotuloCopiar: "Selecionado: copie" };
        }
    }

    aoTempo({ detail }) {
        if (detail.contagem) {
            this.#destacar(null, 0);
        } else {
            const { atual, proximo } = acordeNoCompasso(this.#acordes, detail.compasso);
            this.#destacar(atual, proximo);
        }
    }

    aoParar() {
        this.#destacar();
    }

    /** Aplica um filtro; se a combinação não existe, solta o outro para a lista nunca ficar vazia. */
    #filtrar(campo, outro, valor) {
        this.#filtro = { ...this.#filtro, [campo]: valor };
        if (!filtrarProgressoes(this.dados.progressoes, this.#filtro).length) this.#filtro[outro] = "";
        const visiveis = filtrarProgressoes(this.dados.progressoes, this.#filtro);
        if (visiveis.includes(this.#progressao)) this.#montar();
        else this.#trocar(visiveis[0]);
    }

    #trocar(progressao) {
        this.#progressao = progressao;
        this.#recomecar();
    }

    #recomecar() {
        this.refs.metronomo.parar();
        this.#escolhas = {};
        this.#montar();
    }

    #montar() {
        const { progressoes, catalogo } = this.dados;
        const progressao = this.#progressao;
        const menor = progressao.modo === "menor";
        const tom = menor ? relativaMenor(this.#referencia) : this.#referencia;
        this.#acordes = montarProgressao(catalogo, progressao, tom, this.#escolhas);

        this.state = {
            ...this.#filtro,
            estilos: opcoes(categorias(progressoes, "estilos")),
            sensacoes: opcoes(categorias(progressoes, "sensacoes")),
            progressoes: filtrarProgressoes(progressoes, this.#filtro).map(p => ({ id: p.id, nome: `${grausDaProgressao(p)} · ${p.nome}` })),
            tons: (menor ? TONS_MENORES : TONS).map(id => ({ id, rotulo: formatarNota(id) + (menor ? "m" : "") })),
            progressao: progressao.id,
            tom,
            descricao: progressao.descricao,
            etiquetas: [...progressao.estilos, ...progressao.sensacoes].join(" · "),
            cifras: this.#acordes.map(a => a.cifra).join(" – "),
            rotuloCopiar: COPIAR
        };
        this.refs.sequencia.montar(this.#acordes);
        this.refs.sequencia.destacar(...this.#destaque);
    }

    #destacar(...destaque) {
        this.#destaque = destaque;
        this.refs.sequencia.destacar(...destaque);
    }
}

customElements.define("tela-progressoes", TelaProgressoes);
