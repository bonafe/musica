// Único módulo que toca no microfone. Entrega amostras cruas; não analisa nem grava nada.

// os tratamentos feitos para voz distorcem instrumento: o redutor de ruído apaga notas sustentadas
export const RESTRICOES = { audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } };

const MOTIVOS = {
    NotAllowedError: "bloqueado", SecurityError: "bloqueado",
    NotFoundError: "sem-microfone", OverconstrainedError: "sem-microfone",
    NotReadableError: "ocupado", AbortError: "ocupado"
};

/** `motivo`: "sem-suporte" | "bloqueado" | "sem-microfone" | "ocupado" | "outro". */
export class FalhaDeMicrofone extends Error {
    constructor(motivo, causa) {
        super(`microfone indisponível: ${motivo}`, { cause: causa });
        this.motivo = motivo;
    }
}

export class CapturaMicrofone {
    #dispositivos;
    #criarContexto;
    #criarNo;
    #sessao = null;

    constructor({
        dispositivos = globalThis.navigator?.mediaDevices,      // indefinido fora de localhost e HTTPS
        criarContexto = () => new AudioContext(),
        criarNo = contexto => new AudioWorkletNode(contexto, "captura-violao")
    } = {}) {
        this.#dispositivos = dispositivos;
        this.#criarContexto = criarContexto;
        this.#criarNo = criarNo;
    }

    /**
     * Chame dentro de um gesto da pessoa. Cada bloco chega em `aoBloco(amostras, taxa)`;
     * `aoEncerrar()` avisa que o microfone sumiu sozinho. Se `parar()` vier antes de a permissão
     * sair, o microfone é solto assim que chegar.
     */
    async iniciar({ aoBloco, aoEncerrar }) {
        this.parar();
        if (!this.#dispositivos?.getUserMedia) throw new FalhaDeMicrofone("sem-suporte");

        const sessao = this.#sessao = { contexto: null, fluxo: null, no: null };
        const abandonada = () => {
            if (this.#sessao === sessao) return false;
            this.#soltar(sessao);
            return true;
        };
        try {
            // o contexto nasce antes de qualquer espera, ainda dentro do gesto
            sessao.contexto = this.#criarContexto();
            sessao.contexto.resume();
            sessao.fluxo = await this.#dispositivos.getUserMedia(RESTRICOES);
            if (abandonada()) return;
            await sessao.contexto.audioWorklet.addModule(new URL("./worklet_captura.js", import.meta.url));
            if (abandonada()) return;

            sessao.no = this.#criarNo(sessao.contexto);
            sessao.no.port.onmessage = ({ data }) => {
                if (this.#sessao === sessao) aoBloco(data, sessao.contexto.sampleRate);
            };
            sessao.contexto.createMediaStreamSource(sessao.fluxo).connect(sessao.no);
            sessao.no.connect(sessao.contexto.destination);     // sem destino o navegador não processa o nó
            sessao.fluxo.getTracks().forEach(faixa => faixa.addEventListener("ended", () => {
                if (this.#sessao === sessao) aoEncerrar?.();
            }));
        } catch (erro) {
            if (abandonada()) return;
            this.parar();
            throw new FalhaDeMicrofone(MOTIVOS[erro.name] ?? "outro", erro);
        }
    }

    parar() {
        const sessao = this.#sessao;
        this.#sessao = null;
        if (sessao) this.#soltar(sessao);
    }

    #soltar({ contexto, fluxo, no }) {
        if (no) no.port.onmessage = null;
        fluxo?.getTracks().forEach(faixa => faixa.stop());
        if (contexto && contexto.state !== "closed") contexto.close().catch(() => {});
    }
}
