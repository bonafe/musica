import { VERSAO_APP } from "./versao.js";
import { MotorMetronomo } from "./audio/motor_metronomo.js";
import { CapturaMicrofone } from "./audio/captura_microfone.js";
import { Escuta } from "./audio/escuta.js";
import { VIOLAO } from "./instrumentos/violao.js";
import "./telas/tela_progressoes.js";
import "./telas/tela_acordes.js";
import "./telas/tela_afinador.js";

const ROTAS = { "#/": "tela-progressoes", "#/acordes": "tela-acordes", "#/afinador": "tela-afinador" };

const conteudo = document.querySelector("main");
const motor = new MotorMetronomo();
const escuta = new Escuta(new CapturaMicrofone());
const carregar = async arquivo => {
    const resposta = await fetch(new URL(`../dados/${arquivo}`, import.meta.url));
    if (!resposta.ok) throw new Error(`${resposta.status} ${arquivo}`);
    return resposta.json();
};

function navegar(dados) {
    const rota = ROTAS[location.hash] ? location.hash : "#/";
    // trocar a tela desconecta o metrônomo e a escuta, que param sozinhos
    conteudo.replaceChildren(Object.assign(document.createElement(ROTAS[rota]), { dados, motor, escuta, instrumento: VIOLAO }));
    document.querySelectorAll("nav a").forEach(a => {
        if (a.getAttribute("href") === rota) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
    });
}

document.querySelector("#versao").textContent = `versão ${VERSAO_APP}`;

if ("serviceWorker" in navigator) {
    // a versão na URL faz o navegador reinstalar o cache a cada release
    navigator.serviceWorker.register(`sw.js?v=${VERSAO_APP}`).catch(erro => console.warn("sem cache offline:", erro.message));
}

try {
    const [catalogo, progressoes] = await Promise.all([carregar("formas_acordes.json"), carregar("progressoes.json")]);
    window.addEventListener("hashchange", () => navegar({ catalogo, progressoes }));
    navegar({ catalogo, progressoes });
} catch (erro) {
    console.error(erro);
    conteudo.textContent = "Não foi possível carregar os acordes. Verifique a conexão e recarregue.";
}
