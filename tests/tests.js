import { TONS, classe, intervalo, formatarNota } from "../src/html/js/dominio/notas.js";
import { TIPOS, notasDoAcorde, cifra, nomeDoAcorde } from "../src/html/js/dominio/acordes.js";
import { posicoesDoAcorde, cordaDoBaixo, pestanaDe } from "../src/html/js/dominio/formas.js";
import { validarPosicao } from "../src/html/js/dominio/validacao_forma.js";
import { escolherPosicao } from "../src/html/js/dominio/escolha_posicao.js";
import { fundamentalDoGrau, montarProgressao, acordeNoCompasso } from "../src/html/js/dominio/progressoes.js";
import { limitarBpm, intervaloEntreCliques, posicaoDoClique } from "../src/html/js/dominio/compasso.js";
import { geometriaDoDiagrama, descreverPosicao, LARGURA, RAIO } from "../src/html/js/componentes/geometria_diagrama.js";
import { MotorMetronomo } from "../src/html/js/audio/motor_metronomo.js";
import "../src/html/js/telas/tela_progressoes.js";
import "../src/html/js/telas/tela_acordes.js";

const testes = [];
const teste = (nome, fn) => testes.push({ nome, fn });
const verificar = (condicao, mensagem = "falhou") => { if (!condicao) throw new Error(mensagem); };
const igual = (obtido, esperado, mensagem = "") => verificar(JSON.stringify(obtido) === JSON.stringify(esperado),
    `${mensagem} esperado ${JSON.stringify(esperado)}, veio ${JSON.stringify(obtido)}`);
const esperar = ms => new Promise(resolve => setTimeout(resolve, ms));
const ate = async (condicao, mensagem, limite = 3000) => {
    const fim = Date.now() + limite;
    while (!condicao()) {
        verificar(Date.now() < fim, mensagem);
        await esperar(15);
    }
};

const json = async arquivo => (await fetch(`../src/html/dados/${arquivo}`)).json();
const catalogo = await json("formas_acordes.json");
const progressoes = await json("progressoes.json");

const X = null;

// --- teoria ---

teste("a grafia segue o intervalo", () => {
    igual(intervalo("F", 3, 5), "Bb");
    igual(intervalo("B", 4, 7), "F#");
    igual(intervalo("Db", 1, 2), "Eb");
    igual(classe("Cb"), 11);
    igual(formatarNota("Bb"), "B♭");
});

teste("notas e cifras dos acordes", () => {
    igual(notasDoAcorde("C", "setima_maior").map(n => n.nota), ["C", "E", "G", "B"]);
    igual(notasDoAcorde("D", "menor_setima").map(n => n.nota), ["D", "F", "A", "C"]);
    igual(cifra("Bb", "setima_maior"), "B♭7M");
    igual(cifra("C", "maior", "E"), "C/E");
    igual(nomeDoAcorde("F#", "menor"), "Fá sustenido menor");
});

teste("graus saem do tom", () => {
    igual(["I", "ii", "IV", "V", "vi"].map(g => fundamentalDoGrau("F", g)), ["F", "G", "Bb", "C", "D"]);
    igual(fundamentalDoGrau("C", "bVII"), "Bb");
});

// --- regras do violão sobre o catálogo inteiro ---

teste("toda forma fixa respeita as regras de som e de mão", () => {
    const erros = catalogo.fixas.flatMap(f => validarPosicao(f, { fundamental: f.tonica, tipo: f.tipo }).map(e => `${f.id}: ${e}`));
    igual(erros, []);
});

teste("todas as posições, nos 12 tons e em todos os tipos, são válidas", () => {
    const erros = [];
    for (const tom of TONS) {
        for (const tipo of Object.keys(TIPOS)) {
            const posicoes = posicoesDoAcorde(catalogo, tom, tipo);
            if (posicoes.length < 2) erros.push(`${tom} ${tipo}: menos de 2 posições`);
            posicoes.forEach(p => validarPosicao(p, { fundamental: tom, tipo }).forEach(e => erros.push(`${tom} ${tipo} ${p.id}: ${e}`)));
            if (new Set(posicoes.map(p => p.id)).size !== posicoes.length) erros.push(`${tom} ${tipo}: ids repetidos`);
        }
    }
    igual(erros, []);
});

teste("o validador acusa os erros que importam", () => {
    const C = { fundamental: "C", tipo: "maior" };
    const acusa = (casas, dedos, trecho, acorde = C) => {
        const erros = validarPosicao({ casas, dedos }, acorde);
        verificar(erros.some(e => e.includes(trecho)), `${casas}: faltou acusar "${trecho}" (veio ${erros})`);
    };
    acusa([0, 3, 2, 0, 1, 0], [0, 3, 2, 0, 1, 0], "baixo");                      // Mi grave tocado
    acusa([X, 3, 2, 2, 1, 0], [0, 3, 2, 4, 1, 0], "fora do acorde");
    acusa([X, 3, X, 0, 1, X], [0, 3, 0, 0, 1, 0], "falta a nota E");
    acusa([X, 3, 2, 0, 1, 0], [0, 1, 2, 0, 3, 0], "dedos cruzados");
    acusa([X, 3, 2, 0, 1, 0], [0, 3, 0, 0, 1, 0], "precisa de um dedo");
    acusa([X, 3, 2, 0, 1, 8], [0, 3, 2, 0, 1, 4], "abertura");
    acusa([X, 3, 2, 0, 1, 3], [0, 3, 2, 0, 1, 2], "em duas casas");
});

teste("na casa 0 vale a forma aberta, sem forma móvel repetida", () => {
    const posicoes = posicoesDoAcorde(catalogo, "E", "maior");
    verificar(posicoes[0].aberta);
    verificar(!posicoes.some(p => p.id.startsWith("mi-")));
});

teste("Fá maior com pestana na 1ª casa", () => {
    const fa = posicoesDoAcorde(catalogo, "F", "maior")[0];
    igual(fa.casas, [1, 3, 3, 2, 1, 1]);
    igual(pestanaDe(fa.casas, fa.dedos), { dedo: 1, casa: 1, de: 0, ate: 5 });
});

// --- escolha de posição ---

teste("prefere a aberta; sem ela, a mais perto da mão", () => {
    verificar(posicoesDoAcorde(catalogo, "C", "maior")[escolherPosicao(posicoesDoAcorde(catalogo, "C", "maior"))].aberta);
    const si = posicoesDoAcorde(catalogo, "Bb", "maior");
    const naOitava = { casas: [6, 8, 8, 7, 6, 6], dedos: [1, 3, 4, 2, 1, 1] };
    igual(si[escolherPosicao(si, naOitava)].casas[0], 6);
    igual(si[escolherPosicao(si)].id, "la-maior-1");
});

// --- progressões e compasso ---

teste("I–V–vi–IV em Sol", () => {
    const acordes = montarProgressao(catalogo, progressoes.find(p => p.id === "i-v-vi-iv"), "G");
    igual(acordes.map(a => a.cifra), ["G", "D", "Em", "C"]);
    verificar(acordes.every(a => a.posicao.aberta));
});

teste("ii–V–I em Dó, com os graus escritos", () => {
    const acordes = montarProgressao(catalogo, progressoes.find(p => p.id === "ii-v-i"), "C");
    igual(acordes.map(a => a.cifra), ["Dm7", "G7", "C7M"]);
    igual(acordes.map(a => a.grau), ["ii7", "V7", "I7M"]);
});

teste("todas as progressões montam em todos os tons", () => {
    for (const p of progressoes) for (const tom of TONS) verificar(montarProgressao(catalogo, p, tom).every(a => a.posicao), `${p.id} ${tom}`);
});

teste("a escolha da pessoa é respeitada", () => {
    const [primeiro] = montarProgressao(catalogo, progressoes[0], "C", { 0: 1 });
    igual(primeiro.escolhida, 1);
});

teste("o acorde acompanha os compassos e repete", () => {
    const acordes = [{ compassos: 2 }, { compassos: 1 }];
    igual([0, 1, 2, 3].map(c => acordeNoCompasso(acordes, c).atual), [0, 0, 1, 0]);
    igual(acordeNoCompasso(acordes, 2), { atual: 1, proximo: 0, ultimoCompasso: true });
});

teste("contagem, acentos e andamento", () => {
    igual(posicaoDoClique(0, "3/4"), { contagem: true, compasso: -1, pulso: 0, forca: 2, pulsos: 3 });
    igual(posicaoDoClique(4, "4/4").compasso, 0);
    igual([0, 1, 2, 3, 4, 5].map(n => posicaoDoClique(n, "6/8").forca), [2, 0, 0, 1, 0, 0]);
    igual(intervaloEntreCliques(60, "4/4"), 1);
    igual(intervaloEntreCliques(60, "6/8"), 1 / 3);
    igual([limitarBpm(10), limitarBpm(999), limitarBpm("90")], [40, 208, 90]);
});

// --- diagrama ---

teste("as bolinhas das cordas das pontas cabem no desenho", () => {
    const g = geometriaDoDiagrama({ casas: [3, 2, 0, 0, 0, 3], dedos: [2, 1, 0, 0, 0, 3] });
    verificar(g.pontos.every(p => p.x - RAIO >= 0 && p.x + RAIO <= LARGURA));
});

teste("geometria do diagrama: pestana do braço, número da casa e baixo", () => {
    const aberto = geometriaDoDiagrama({ casas: [X, 3, 2, 0, 1, 0], dedos: [0, 3, 2, 0, 1, 0] });
    verificar(aberto.trastes[0].nut && !aberto.rotuloDaCasa && !aberto.pestana);
    igual(aberto.marcas.map(m => m.solta), [false, true, true]);
    igual(aberto.pontos.filter(p => p.baixo).map(p => p.dedo), [3]);
    const alto = geometriaDoDiagrama({ casas: [5, 7, 7, 6, 5, 5], dedos: [1, 3, 4, 2, 1, 1] });
    verificar(!alto.trastes[0].nut);
    igual(alto.rotuloDaCasa.texto, "5ª");
    verificar(alto.pestana.x2 > alto.pestana.x1);
    igual(alto.pontos.length, 4);       // 1 na pestana (baixo) + dedos 2, 3 e 4
    igual(cordaDoBaixo([X, X, 0, 2, 3, 2]), 2);
    verificar(descreverPosicao({ casas: [X, 0, 2, 2, 1, 0], dedos: [0, 0, 2, 3, 1, 0] }).startsWith("6ª corda não tocar; 5ª corda solta"));
});

// --- metrônomo ---

function contextoFalso() {
    const inicio = performance.now();
    const cliques = [];
    const nada = () => {};
    return {
        cliques,
        get currentTime() { return (performance.now() - inicio) / 1000; },
        resume: nada, suspend: nada, destination: {},
        createOscillator: () => ({ frequency: { setValueAtTime: nada }, connect: nada, stop: nada, start: t => cliques.push(t) }),
        createGain: () => ({ gain: { setValueAtTime: nada, exponentialRampToValueAtTime: nada }, connect: nada })
    };
}

teste("o motor agenda cliques no relógio de áudio e para de avisar ao parar", async () => {
    const contexto = contextoFalso();
    const motor = new MotorMetronomo(() => contexto);
    const avisos = [];
    motor.addEventListener("tempo", e => avisos.push(e.detail));
    motor.bpm = 208;
    motor.iniciar();
    await ate(() => avisos.length >= 3, "não avisou três tempos");
    motor.parar();
    const quantos = avisos.length;
    contexto.cliques.slice(1).forEach((t, i) => verificar(Math.abs(t - contexto.cliques[i] - 60 / 208) < 1e-9, "intervalo irregular"));
    await esperar(400);
    igual(avisos.length, quantos);
    verificar(!motor.tocando);
});

// --- componentes ---

const montar = async (tag, propriedades = {}) => {
    document.querySelectorAll("tela-progressoes, tela-acordes").forEach(e => e.remove());
    const elemento = Object.assign(document.createElement(tag), propriedades);
    document.body.append(elemento);
    await elemento.whenLoaded();
    return elemento;
};
const cifras = tela => [...tela.querySelectorAll("diagrama-acorde .cifra")].map(e => e.textContent);
const escolher = (select, valor) => { select.value = valor; select.dispatchEvent(new Event("change", { bubbles: true })); };

teste("tela de progressões: tom, posição e metrônomo", async () => {
    const motor = new MotorMetronomo(contextoFalso);
    const tela = await montar("tela-progressoes", { dados: { catalogo, progressoes }, motor });
    await ate(() => tela.querySelectorAll("svg").length === 3, "diagramas não apareceram");
    igual(cifras(tela), ["C", "F", "G7"]);

    escolher(tela.refs.tom, "D");
    await ate(() => cifras(tela).join() === "D,G,A7", `tom não trocou: ${cifras(tela)}`);
    igual(tela.refs.tom.value, "D");

    const rotulo = () => tela.querySelector("diagrama-acorde .posicao").textContent;
    const antes = rotulo();
    tela.querySelector(".trocar").click();
    await ate(() => rotulo() !== antes, "a posição não trocou");

    escolher(tela.refs.progressao, "i-v-vi-iv");
    await ate(() => tela.querySelectorAll("svg").length === 4, "progressão não trocou");
    igual(cifras(tela), ["D", "A", "Bm", "G"]);

    const metronomo = tela.querySelector("controle-metronomo");
    metronomo.definirBpm(208);
    metronomo.refs.iniciar.click();
    verificar(motor.tocando, "não iniciou");
    await ate(() => tela.querySelector(".acorde.proximo"), "a contagem não sinalizou o primeiro acorde");
    await ate(() => tela.querySelector(".acorde.atual"), "nenhum acorde destacado", 4000);
    verificar(tela.querySelector(".acorde.atual .cifra").textContent === "D");
    metronomo.refs.iniciar.click();
    verificar(!motor.tocando && !tela.querySelector(".acorde.atual, .acorde.proximo"), "não parou");
});

teste("o metrônomo troca de compasso e para ao sair da tela", async () => {
    const motor = new MotorMetronomo(contextoFalso);
    const tela = await montar("tela-progressoes", { dados: { catalogo, progressoes }, motor });
    const metronomo = tela.querySelector("controle-metronomo");
    metronomo.iniciar();
    escolher(metronomo.querySelector("select"), "6/8");
    verificar(!motor.tocando, "trocar o compasso deveria parar");
    igual(metronomo.querySelectorAll(".pulso").length, 6);
    igual(metronomo.querySelector("select").value, "6/8");
    metronomo.iniciar();
    igual(motor.compasso, "6/8");
    tela.remove();
    verificar(!motor.tocando, "continuou tocando fora da tela");
});

teste("tela de acordes mostra todos os tipos e troca a tônica", async () => {
    const tela = await montar("tela-acordes", { dados: { catalogo } });
    igual(tela.querySelectorAll(".grupo").length, 5);
    const total = tom => Object.keys(TIPOS).reduce((s, t) => s + posicoesDoAcorde(catalogo, tom, t).length, 0);
    await ate(() => tela.querySelectorAll("svg").length === total("C"), "diagramas incompletos");
    escolher(tela.refs.tom, "F#");
    await ate(() => cifras(tela).length === total("F#") && cifras(tela).every(c => c.startsWith("F♯")), "tônica não trocou");
});

// --- execução ---

const linhas = [];
const falhas = [];
for (const { nome, fn } of testes) {
    try {
        await Promise.race([fn(), esperar(8000).then(() => { throw new Error("tempo esgotado"); })]);
        linhas.push(`ok     ${nome}`);
    } catch (erro) {
        falhas.push(`${nome} — ${erro.message}`);
        linhas.push(`FALHOU ${nome} — ${erro.message}`);
    }
}
document.querySelector("#results").textContent = linhas.join("\n");
const resumo = `${testes.length - falhas.length}/${testes.length} passaram`;
document.querySelector("#summary").textContent = resumo;
document.title = falhas.length ? `FAIL ${resumo} | ${falhas.join(" || ")}` : `PASS ${resumo}`;
