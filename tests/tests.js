import { TONS, TONS_MENORES, relativaMenor, relativaMaior, classe, intervalo, formatarNota } from "../src/html/js/dominio/notas.js";
import { TIPOS, notasDoAcorde, cifra, nomeDoAcorde } from "../src/html/js/dominio/acordes.js";
import { posicoesDoAcorde, cordaDoBaixo, pestanaDe } from "../src/html/js/dominio/formas.js";
import { validarPosicao } from "../src/html/js/dominio/validacao_forma.js";
import { escolherPosicao } from "../src/html/js/dominio/escolha_posicao.js";
import { fundamentalDoGrau, montarProgressao, acordeNoCompasso, categorias, filtrarProgressoes, grausDaProgressao } from "../src/html/js/dominio/progressoes.js";
import { limitarBpm, intervaloEntreCliques, posicaoDoClique } from "../src/html/js/dominio/compasso.js";
import { geometriaDoDiagrama, descreverPosicao, LARGURA, RAIO } from "../src/html/js/componentes/geometria_diagrama.js";
import { MotorMetronomo } from "../src/html/js/audio/motor_metronomo.js";
import "../src/html/js/telas/tela_progressoes.js";
import "../src/html/js/telas/tela_acordes.js";
import "../src/html/js/telas/tela_afinador.js";
import { detectarAltura, nivel, sustentacao } from "../src/html/js/dominio/sinal/altura.js";
import { Janelas } from "../src/html/js/dominio/sinal/janelas.js";
import { criarAnalisadorDeAltura } from "../src/html/js/dominio/sinal/analisador_altura.js";
import { lerNota, situacaoDaAfinacao, referenciaDaNota, frequenciaDoMidi, Estabilizador } from "../src/html/js/dominio/afinacao.js";
import { CapturaMicrofone, RESTRICOES } from "../src/html/js/audio/captura_microfone.js";
import { Escuta } from "../src/html/js/audio/escuta.js";
import { criarAnalisadorDeOnda, inicioDoCiclo, PONTOS } from "../src/html/js/dominio/sinal/analisador_onda.js";
import { barrasDoEspectro, criarAnalisadorDeEspectro } from "../src/html/js/dominio/sinal/analisador_espectro.js";
import "../src/html/js/componentes/visor_espectro.js";
import { caminhoDaOnda, LARGURA as LARGURA_DA_ONDA, ALTURA as ALTURA_DA_ONDA } from "../src/html/js/componentes/geometria_onda.js";
import { VIOLAO } from "../src/html/js/instrumentos/violao.js";
import { anguloDoPonteiro, marcas, LARGURA as LARGURA_DO_MOSTRADOR, ALTURA as ALTURA_DO_MOSTRADOR } from "../src/html/js/componentes/geometria_mostrador.js";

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

teste("todas as progressões montam em todos os tons do seu modo", () => {
    for (const p of progressoes) {
        for (const tom of p.modo === "menor" ? TONS_MENORES : TONS) {
            for (const a of montarProgressao(catalogo, p, tom)) {
                igual(validarPosicao(a.posicao, a), [], `${p.id} ${tom} ${a.cifra}`);
            }
        }
    }
});

teste("o repertório dá os acordes esperados em Dó e em Lá menor", () => {
    const esperado = {
        "i-v-vi-iv": "C G Am F", "vi-iv-i-v": "Am F C G", "i-iv-v": "C F G", "i-vi-iii-vii": "Am F C G",
        "blues": "C7 F7 G7", "ii-v-i": "Dm7 G7 C7M", "bossa": "Dm7 G7 C7M A7", "samba": "C A7 Dm7 G7",
        "mpb": "C7M Em7 Am7 Dm7 G7", "folk": "C F C G", "dorico": "Am7 D7", "soul": "C7M Am7 Dm7 G7",
        "neo-soul": "F7M Em7 Am7(9) Dm7(9)", "flamenco": "Am G F E", "alegre": "C F G C",
        "dramatica": "Am G F E7", "sonhadora": "F7M C7M Em7 Am7", "misteriosa": "Am B♭ Am E7"
    };
    igual(progressoes.map(p => p.id).sort(), Object.keys(esperado).sort());
    for (const p of progressoes) {
        igual(montarProgressao(catalogo, p, p.modo === "menor" ? "A" : "C").map(a => a.cifra).join(" "), esperado[p.id], p.id);
    }
});

teste("algarismo minúsculo é acorde menor, e cada progressão está completa", () => {
    for (const p of progressoes) {
        verificar(["maior", "menor"].includes(p.modo) && p.nome && p.descricao && Array.isArray(p.estilos) && Array.isArray(p.sensacoes), p.id);
        for (const a of p.acordes) {
            const minusculo = a.grau.replace(/^[b#]/, "") === a.grau.replace(/^[b#]/, "").toLowerCase();
            igual(minusculo, a.tipo.startsWith("menor"), `${p.id} ${a.grau}`);
            verificar(a.compassos >= 1, p.id);
        }
    }
});

teste("tons menores são as relativas e voltam ao mesmo maior", () => {
    igual(relativaMenor("C"), "A");
    TONS.forEach(tom => igual(relativaMaior(relativaMenor(tom)), tom));
    igual(fundamentalDoGrau("E", "III", "menor"), "G");
    igual(fundamentalDoGrau("A", "bII", "menor"), "Bb");
});

teste("filtro por estilo e por sensação", () => {
    verificar(categorias(progressoes, "estilos").includes("Bossa nova"));
    igual(filtrarProgressoes(progressoes, { estilo: "Bossa nova", sensacao: "" }).map(p => p.id), ["bossa", "soul"]);
    igual(filtrarProgressoes(progressoes, { estilo: "", sensacao: "Melancólica" }).map(p => p.id), ["i-vi-iii-vii"]);
    igual(grausDaProgressao(progressoes.find(p => p.id === "neo-soul")), "IV7M–iii7–vi7(9)–ii7(9)");
});

teste("m7(9) sem espaço antes da pestana sobe uma oitava", () => {
    const si = posicoesDoAcorde(catalogo, "B", "menor_nona");
    verificar(si.some(p => p.id === "la-menor-nona-14"));
    verificar(posicoesDoAcorde(catalogo, "D", "menor_nona")[0].casas.join() === ",5,3,5,5,");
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
    document.querySelectorAll("tela-progressoes, tela-acordes, tela-afinador").forEach(e => e.remove());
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
    await ate(() => tela.querySelectorAll("diagrama-acorde svg").length === 4, "diagramas não apareceram");
    igual(cifras(tela), ["C", "G", "Am", "F"]);
    escolher(tela.refs.progressao, "i-iv-v");
    await ate(() => cifras(tela).join() === "C,F,G", `progressão não trocou: ${cifras(tela)}`);

    escolher(tela.refs.tom, "D");
    await ate(() => cifras(tela).join() === "D,G,A", `tom não trocou: ${cifras(tela)}`);
    igual(tela.refs.tom.value, "D");

    const rotulo = () => tela.querySelector("diagrama-acorde .posicao").textContent;
    const antes = rotulo();
    tela.querySelector(".trocar").click();
    await ate(() => rotulo() !== antes, "a posição não trocou");

    escolher(tela.refs.progressao, "i-v-vi-iv");
    await ate(() => tela.querySelectorAll("diagrama-acorde svg").length === 4, "progressão não trocou");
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

teste("tela de progressões: filtros, tom menor relativo e cópia", async () => {
    const tela = await montar("tela-progressoes", { dados: { catalogo, progressoes }, motor: new MotorMetronomo(contextoFalso) });
    escolher(tela.refs.tom, "G");
    escolher(tela.refs.sensacao, "Melancólica");
    await ate(() => cifras(tela).join() === "Em,C,G,D", `relativa menor: ${cifras(tela)}`);
    igual(tela.refs.tom.value, "E");
    igual(tela.refs.tom.selectedOptions[0].textContent.trim(), "Em");
    igual(tela.refs.progressao.options.length, 1);

    escolher(tela.refs.estilo, "Bossa nova");          // não há bossa melancólica: solta a sensação
    await ate(() => cifras(tela)[0] === "Am7", `bossa em Sol: ${cifras(tela)}`);
    igual([tela.refs.estilo.value, tela.refs.sensacao.value, tela.refs.tom.value], ["Bossa nova", "", "G"]);
    igual(tela.refs.progressao.options.length, 2);

    let copiado = null;
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async texto => { copiado = texto; } } });
    tela.refs.copiar.click();
    await ate(() => tela.refs.copiar.textContent.includes("Copiado"), "não confirmou a cópia");
    igual(copiado, "Am7 – D7 – G7M – E7");
    delete navigator.clipboard;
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
    igual(tela.querySelectorAll(".grupo").length, Object.keys(TIPOS).length);
    const total = tom => Object.keys(TIPOS).reduce((s, t) => s + posicoesDoAcorde(catalogo, tom, t).length, 0);
    await ate(() => tela.querySelectorAll("diagrama-acorde svg").length === total("C"), "diagramas incompletos");
    escolher(tela.refs.tom, "F#");
    await ate(() => cifras(tela).length === total("F#") && cifras(tela).every(c => c.startsWith("F♯")), "tônica não trocou");
});

// --- escuta e afinador ---

const desvio = (obtida, esperada) => 1200 * Math.log2(obtida / esperada);
const comCents = (frequencia, cents) => frequencia * 2 ** (cents / 1200);

/** Trecho sintético: harmônicos da fundamental mais ruído repetível. */
function som(frequencia, { taxa = 48000, amostras = 4096, harmonicos = [1, .5, .3, .15], volume = .2, ruido = 0, inicio = 0 } = {}) {
    let semente = 12345;
    const aleatorio = () => (semente = (semente * 16807) % 2147483647) / 2147483647 * 2 - 1;
    return Float32Array.from({ length: amostras }, (_, i) => volume * harmonicos.reduce(
        (soma, a, h) => soma + a * Math.sin(2 * Math.PI * frequencia * (h + 1) * (i + inicio) / taxa + h), 0) + ruido * aleatorio());
}

const CORDAS_HZ = [82.41, 110, 146.83, 196, 246.94, 329.63];

teste("a altura das seis cordas sai com erro menor que 1 cent", () => {
    const erros = [];
    for (const taxa of [44100, 48000]) {
        for (const corda of CORDAS_HZ) {
            for (const cents of [-40, -7, 0, 18, 45]) {
                const real = comCents(corda, cents);
                const altura = detectarAltura(som(real, { taxa }), taxa);
                if (!altura || Math.abs(desvio(altura.frequencia, real)) > 1) erros.push(`${taxa} ${real.toFixed(2)}: ${altura?.frequencia}`);
            }
        }
    }
    igual(erros, []);
});

teste("a altura vale do Dó grave ao Mi agudo, com ruído e com fundamental fraca", () => {
    const confere = (frequencia, opcoes, limite) => {
        const altura = detectarAltura(som(frequencia, opcoes), 48000);
        verificar(altura && Math.abs(desvio(altura.frequencia, frequencia)) <= limite, `${frequencia} Hz: veio ${altura?.frequencia}`);
    };
    for (const frequencia of [65.41, 73.42, 440, 659.26, 987.77, 1318.51]) confere(frequencia, {}, 3);
    for (const corda of CORDAS_HZ) confere(corda, { ruido: .02 }, 3);
    for (const corda of CORDAS_HZ) confere(corda, { harmonicos: [.25, 1, .3] }, 2);       // sem cair na oitava de cima
});

teste("silêncio, chiado e zumbido fraco não viram nota", () => {
    const analisador = criarAnalisadorDeAltura();
    igual(analisador.analisar(new Float32Array(4096), 48000).frequencia, null);
    igual(analisador.analisar(som(60, { harmonicos: [1], volume: .002 }), 48000).frequencia, null);
    igual(analisador.analisar(som(100, { harmonicos: [], ruido: .2 }), 48000).frequencia, null);
    verificar(Math.abs(nivel(Float32Array.of(.5, -.5, .5, -.5)) - .5) < 1e-6);
});

teste("um estalo não conta como nota sustentada", () => {
    const nota = som(220);
    verificar(sustentacao(nota) > .8, `nota: ${sustentacao(nota)}`);
    const estalo = nota.map((a, i) => i < 800 ? a : 0);
    verificar(sustentacao(estalo) < .05, `estalo: ${sustentacao(estalo)}`);
    igual(criarAnalisadorDeAltura().analisar(estalo, 48000).frequencia, null);
    igual(sustentacao(new Float32Array(4096)), 0);
});

teste("a janela de análise acompanha a taxa de amostragem", () => {
    const analisador = criarAnalisadorDeAltura();
    for (const [taxa, esperado] of [[16000, 2048], [44100, 4096], [48000, 4096], [96000, 8192]]) {
        const { tamanho } = analisador.janela(taxa);
        igual(tamanho, esperado, `${taxa}:`);
        const { frequencia } = analisador.analisar(som(82.41, { taxa, amostras: tamanho }), taxa);
        verificar(Math.abs(desvio(frequencia, 82.41)) < 2, `${taxa}: ${frequencia}`);
    }
});

teste("as janelas se sobrepõem sem perder amostras", () => {
    const janelas = new Janelas(8, 4);
    const prontas = [];
    let proxima = 0;
    for (const quantas of [3, 11, 1, 9]) {
        janelas.acrescentar(Float32Array.from({ length: quantas }, () => proxima++), (j, lidas) => prontas.push([j[0], j.at(-1), lidas]));
    }
    igual(prontas, [[0, 7, 8], [4, 11, 12], [8, 15, 16], [12, 19, 20], [16, 23, 24]]);
});

teste("nota, oitava, cents e referência do instrumento", () => {
    const resumo = f => { const { nota, oitava, cents } = lerNota(f); return [nota, oitava, cents]; };
    igual(resumo(440), ["A", 4, 0]);
    igual(resumo(comCents(82.41, -20)), ["E", 2, -20]);
    igual(resumo(261.63), ["C", 4, 0]);
    igual(resumo(246.94), ["B", 3, 0]);
    igual(CORDAS_HZ.map(f => referenciaDaNota(VIOLAO.referencias, lerNota(f).midi).rotulo), ["6ª", "5ª", "4ª", "3ª", "2ª", "1ª"]);
    igual(referenciaDaNota(VIOLAO.referencias, 69), null);
    igual([-6, -5, 0, 5, 6].map(situacaoDaAfinacao), ["baixa", "afinada", "afinada", "afinada", "alta"]);
    // na fronteira entre duas notas vale a que já estava na tela
    igual(lerNota(frequenciaDoMidi(69.53), 69).midi, 69);
    igual(lerNota(frequenciaDoMidi(69.53)).midi, 70);
    igual(lerNota(frequenciaDoMidi(69.7), 69).midi, 70);
});

teste("o estabilizador ignora saltos isolados, segura a nota e depois a esquece", () => {
    const estabilizador = new Estabilizador();
    let tempo = 0;
    const ouvir = f => estabilizador.atualizar(f, tempo += .05);
    igual([ouvir(110), ouvir(110), ouvir(110)], [null, null, null]);   // três leituras não bastam
    igual(ouvir(110).nota, "A");
    igual([ouvir(220).oitava, ouvir(110).oitava], [2, 2]);       // oitava errada num quadro isolado
    igual([ouvir(146.83), ouvir(146.83), ouvir(146.83)].map(l => l.nota), ["A", "A", "A"]);
    igual(ouvir(146.83).nota, "D");                              // nota nova confirmada
    igual(ouvir(null).presente, false);
    tempo += 2;
    igual(ouvir(null), null);
});

teste("o ponteiro para nas pontas e o mostrador cabe no desenho", () => {
    igual([-80, -50, 0, 25, 50, 80].map(anguloDoPonteiro), [-60, -60, 0, 30, 60, 60]);
    igual(marcas().length, 21);
    verificar(marcas().every(({ de, ate }) => [de, ate].every(p => p.x >= 0 && p.x <= LARGURA_DO_MOSTRADOR && p.y >= 0 && p.y <= ALTURA_DO_MOSTRADOR)));
});

teste("o desenho da onda começa sempre no mesmo ponto do ciclo", () => {
    const analisador = criarAnalisadorDeOnda();
    const { tamanho, salto } = analisador.janela(48000);
    igual([tamanho, salto, analisador.janela(44100).tamanho], [2048, 1024, 2048]);
    const quadros = [0, 137, 911, 2000].map(inicio => analisador.analisar(som(110, { amostras: tamanho, inicio }), 48000));
    for (const { pontos, pico } of quadros) {
        igual(pontos.length, PONTOS);
        verificar(Math.abs(pontos[0]) < pico * .15 && pontos[3] > pontos[0], `começa em ${pontos[0]}, pico ${pico}`);
        verificar(pontos.every((v, i) => Math.abs(v - quadros[0].pontos[i]) < pico * .15), "a onda correu entre quadros");
    }
    igual(inicioDoCiclo(new Float32Array(2048), 1024), 0);
    igual(analisador.analisar(new Float32Array(tamanho), 48000).pico, 0);
});

teste("o espectro sobe a barra da faixa em que está o som", () => {
    const som = (hz, amplitude = .5) => Float32Array.from({ length: 1024 }, (_, i) => amplitude * Math.sin(2 * Math.PI * hz * i / 48000));
    const maior = barras => barras.indexOf(Math.max(...barras));
    igual([maior(barrasDoEspectro(som(150), 48000)), maior(barrasDoEspectro(som(3000), 48000))], [0, 4]);
    igual(barrasDoEspectro(new Float32Array(1024), 48000), [0, 0, 0, 0, 0]);
    const analisador = criarAnalisadorDeEspectro(3);
    igual(analisador.janela(48000).tamanho, 1024);
    igual(analisador.analisar(som(1000)).barras.length, 3);
});

teste("o visor do espectro desenha uma barra por valor e abaixa todas ao limpar", async () => {
    const visor = document.createElement("visor-espectro");
    document.body.append(visor);
    await visor.whenLoaded();
    visor.mostrar({ barras: [0, .5, 1] });
    const alturas = () => [...visor.querySelectorAll("i")].map(i => i.style.getPropertyValue("--altura"));
    igual(alturas(), ["0.00", "0.50", "1.00"]);
    visor.limpar();
    igual(alturas(), ["0.00", "0.00", "0.00"]);
    visor.remove();
});

teste("o caminho da onda cabe no visor", () => {
    igual(caminhoDaOnda([]), `M 0 ${ALTURA_DA_ONDA / 2} L ${LARGURA_DA_ONDA} ${ALTURA_DA_ONDA / 2}`);
    igual(caminhoDaOnda([0, 1, -3], 1), "M 0.0 50.0 L 200.0 5.0 L 400.0 95.0");
});

/** Microfone e áudio falsos para a captura de verdade. */
function aparelhoFalso({ erro = null, espera = Promise.resolve() } = {}) {
    const registro = { pedidos: [], faixasParadas: 0, contextosFechados: 0, nos: [] };
    const faixa = Object.assign(new EventTarget(), { stop: () => registro.faixasParadas++ });
    const captura = new CapturaMicrofone({
        dispositivos: {
            getUserMedia: async pedido => {
                registro.pedidos.push(pedido);
                await espera;
                if (erro) throw Object.assign(new Error(erro), { name: erro });
                return { getTracks: () => [faixa] };
            }
        },
        criarContexto: () => ({
            sampleRate: 48000, state: "running", destination: {},
            resume() {}, close: async () => registro.contextosFechados++,
            audioWorklet: { addModule: async () => {} },
            createMediaStreamSource: () => ({ connect() {} })
        }),
        criarNo: () => { const no = { port: {}, connect() {} }; registro.nos.push(no); return no; }
    });
    const emitir = bloco => registro.nos.at(-1).port.onmessage?.({ data: bloco });
    return { captura, registro, emitir, faixa };
}

teste("a captura pede o som cru, entrega blocos e solta o microfone", async () => {
    const { captura, registro, emitir, faixa } = aparelhoFalso();
    const blocos = [];
    let encerrou = false;
    await captura.iniciar({ aoBloco: (b, taxa) => blocos.push([b.length, taxa]), aoEncerrar: () => { encerrou = true; } });
    igual(registro.pedidos, [RESTRICOES]);
    igual(Object.values(RESTRICOES.audio), [false, false, false]);
    emitir(new Float32Array(1024));
    igual(blocos, [[1024, 48000]]);
    faixa.dispatchEvent(new Event("ended"));
    verificar(encerrou, "não avisou que o microfone sumiu");
    captura.parar();
    igual([registro.faixasParadas, registro.contextosFechados, registro.nos[0].port.onmessage], [1, 1, null]);
});

teste("parar antes de a permissão sair solta o microfone assim que ele chega", async () => {
    let liberar;
    const { captura, registro } = aparelhoFalso({ espera: new Promise(resolve => { liberar = resolve; }) });
    const pedido = captura.iniciar({ aoBloco: () => {} });
    captura.parar();
    liberar();
    await pedido;
    igual([registro.faixasParadas, registro.nos.length], [1, 0]);
});

teste("as falhas do microfone são identificadas", async () => {
    const motivo = async captura => captura.iniciar({ aoBloco: () => {} }).then(() => "nenhum", e => e.motivo);
    igual(await motivo(aparelhoFalso({ erro: "NotAllowedError" }).captura), "bloqueado");
    igual(await motivo(aparelhoFalso({ erro: "NotFoundError" }).captura), "sem-microfone");
    igual(await motivo(aparelhoFalso({ erro: "NotReadableError" }).captura), "ocupado");
    igual(await motivo(new CapturaMicrofone({ dispositivos: null })), "sem-suporte");
});

teste("a escuta entrega a cada analisador as janelas dele e para quando desligada", async () => {
    const { captura, emitir, registro } = aparelhoFalso();
    const escuta = new Escuta(captura);
    const contador = { nome: "contagem", janela: () => ({ tamanho: 1024, salto: 1024 }), analisar: amostras => ({ quantas: amostras.length }) };
    const estados = [], alturas = [], contagens = [];
    escuta.addEventListener("estado", e => estados.push(e.detail.estado));
    escuta.addEventListener("altura", e => alturas.push(e.detail));
    escuta.addEventListener("contagem", e => contagens.push(e.detail));
    await escuta.ligar([criarAnalisadorDeAltura(), contador]);
    for (let i = 0; i < 6; i++) emitir(som(196, { amostras: 1024, inicio: i * 1024 }));
    igual([alturas.length, contagens.length], [2, 6]);
    igual(alturas.map(a => Math.round(a.tempo * 48000)), [4096, 6144]);
    verificar(Math.abs(desvio(alturas[1].frequencia, 196)) < 1, `veio ${alturas[1].frequencia}`);
    const no = registro.nos[0];
    const aoBloco = no.port.onmessage;
    escuta.desligar();
    aoBloco({ data: new Float32Array(4096) });                    // bloco atrasado não gera evento
    igual([contagens.length, escuta.estado, estados.join()], [6, "desligada", "ligando,ligada,desligada"]);
});

const prontoParaOuvir = tela => {
    const painel = tela.refs.painel;
    return painel?.refs.ligar && painel.refs.mostrador.querySelector("svg") && painel.refs.onda.querySelector("path");
};
const montarAfinador = async aparelho => {
    const tela = await montar("tela-afinador", { escuta: new Escuta(aparelho.captura), instrumento: VIOLAO });
    await ate(() => prontoParaOuvir(tela), "o painel não carregou");
    return tela;
};
const tocar = (aparelho, frequencia) => {
    for (let i = 0; i < 16; i++) aparelho.emitir(som(frequencia, { amostras: 1024, inicio: i * 1024 }));
};

teste("tela do afinador: nota, direção, corda e desligar", async () => {
    const aparelho = aparelhoFalso();
    const tela = await montarAfinador(aparelho);
    const texto = seletor => tela.querySelector(seletor).textContent.trim();
    igual(aparelho.registro.pedidos.length, 0, "pediu o microfone sem a pessoa pedir:");
    const onda = () => tela.querySelector("visor-onda .linha").getAttribute("d");
    const repouso = caminhoDaOnda([]);
    igual([onda(), tela.querySelectorAll("li").length], [repouso, 6]);
    tela.refs.painel.refs.ligar.click();
    await ate(() => tela.refs.painel.refs.ligar.textContent.includes("Desligar"), "não ligou");

    tocar(aparelho, comCents(110, -15));
    igual([texto(".letra"), texto(".nome"), texto(".aviso")], ["A", "Lá", "♭ Baixo para A: aperte"]);
    verificar(/^−15 cents · 109,1 Hz$/.test(texto(".medida")), texto(".medida"));
    igual(tela.querySelector("li.tocada small").textContent, "5ª");
    verificar(tela.querySelector(".mostrador").classList.contains("baixa"));
    igual(tela.querySelector(".ponteiro").style.transform, "rotate(-18deg)");
    verificar(onda() !== repouso && onda().split("L").length === PONTOS, "a onda não foi desenhada");

    tocar(aparelho, comCents(329.63, 20));
    igual(texto(".aviso"), "♯ Alto para E: afrouxe");
    tocar(aparelho, 82.41);
    igual([texto(".aviso"), tela.querySelector("li.tocada small").textContent], ["✓ E afinado", "6ª"]);
    verificar(tela.querySelector(".mostrador").classList.contains("afinada"));
    tocar(aparelho, 440);
    igual(tela.querySelectorAll("li.tocada").length, 0, "Lá 440 não é corda solta:");

    tela.refs.painel.refs.ligar.click();
    igual([texto(".letra"), texto(".aviso"), onda(), aparelho.registro.faixasParadas], ["–", "", repouso, 1]);
});

teste("tela do afinador: microfone bloqueado", async () => {
    const tela = await montarAfinador(aparelhoFalso({ erro: "NotAllowedError" }));
    tela.refs.painel.refs.ligar.click();
    await ate(() => tela.refs.painel.refs.situacao.textContent.includes("bloqueado"), "não explicou o bloqueio");
    verificar(tela.refs.painel.refs.situacao.classList.contains("erro") && tela.refs.painel.refs.ligar.textContent.includes("Ligar"));
});

teste("o microfone é solto ao esconder a aba e ao sair da tela", async () => {
    const aparelho = aparelhoFalso();
    const tela = await montarAfinador(aparelho);
    const ligar = async () => {
        tela.refs.painel.refs.ligar.click();
        await ate(() => tela.escuta.estado === "ligada", "não ligou");
    };
    await ligar();
    Object.defineProperty(document, "hidden", { configurable: true, value: true });
    document.dispatchEvent(new Event("visibilitychange"));
    delete document.hidden;
    igual([tela.escuta.estado, aparelho.registro.faixasParadas], ["desligada", 1]);
    await ligar();
    tela.remove();
    igual([tela.escuta.estado, aparelho.registro.faixasParadas], ["desligada", 2]);
});

teste("o clique do metrônomo sozinho não vira nota no afinador", async () => {
    // o próprio motor agenda os cliques num contexto offline, que depois é renderizado
    for (const [bpm, compasso, taxa] of [[40, "4/4", 48000], [40, "6/8", 44100], [208, "4/4", 44100], [208, "6/8", 44100], [208, "6/8", 48000]]) {
        const audio = new OfflineAudioContext(1, taxa * 3, taxa);
        let consultas = 0;
        const motor = new MotorMetronomo(() => ({
            get currentTime() { return consultas++ ? 3 : 0; },      // agenda de uma vez os 3 segundos
            resume() {}, suspend() {}, destination: audio.destination,
            createOscillator: () => audio.createOscillator(), createGain: () => audio.createGain()
        }));
        Object.assign(motor, { bpm, compasso });
        motor.iniciar();
        motor.parar();
        const som = (await audio.startRendering()).getChannelData(0);
        verificar(nivel(som) > .003, "os cliques não foram gerados");

        const analisador = criarAnalisadorDeAltura();
        const { tamanho, salto } = analisador.janela(taxa);
        const estabilizador = new Estabilizador();
        const notas = new Set();
        new Janelas(tamanho, salto).acrescentar(som, (janela, lidas) => {
            const leitura = estabilizador.atualizar(analisador.analisar(janela, taxa).frequencia, lidas / taxa);
            if (leitura) notas.add(leitura.nota);
        });
        igual([...notas], [], `${bpm} BPM ${compasso}:`);
    }
});

teste("progressões e acordes têm o painel compacto, e trocar de tela solta o microfone", async () => {
    const aparelho = aparelhoFalso();
    const escuta = new Escuta(aparelho.captura);
    const motor = new MotorMetronomo(contextoFalso);
    const abrir = async (tag, propriedades) => {
        const tela = await montar(tag, { ...propriedades, escuta, instrumento: VIOLAO });
        await ate(() => prontoParaOuvir(tela), `${tag}: sem painel de escuta`);
        return tela;
    };
    const ligar = async tela => {
        tela.refs.painel.refs.ligar.click();
        await ate(() => escuta.estado === "ligada", "não ligou");
    };

    const progressao = await abrir("tela-progressoes", { dados: { catalogo, progressoes }, motor });
    verificar(progressao.refs.painel.hasAttribute("compacto"));
    igual(aparelho.registro.pedidos.length, 0);
    await ligar(progressao);
    progressao.refs.metronomo.iniciar();
    const leituras = [];
    progressao.addEventListener("leitura", e => leituras.push(e.detail));
    tocar(aparelho, comCents(196, 12));
    igual(progressao.querySelector("painel-escuta .aviso").textContent, "♯ Alto para G: afrouxe");
    verificar(motor.tocando && leituras.at(-1).nota === "G", "metrônomo e afinador não funcionaram juntos");
    escolher(progressao.refs.tom, "D");                       // trocar o tom para o metrônomo, não o afinador
    igual([motor.tocando, escuta.estado, progressao.refs.painel.refs.ligar.textContent], [false, "ligada", "Desligar"]);

    const acordes = await abrir("tela-acordes", { dados: { catalogo } });
    igual([escuta.estado, aparelho.registro.faixasParadas], ["desligada", 1]);
    await ligar(acordes);
    const ouvidas = leituras.length;
    tocar(aparelho, 110);
    igual([acordes.querySelector("painel-escuta .letra").textContent, leituras.length], ["A", ouvidas]);
    acordes.remove();
    igual([escuta.estado, aparelho.registro.faixasParadas], ["desligada", 2]);
});

// o caminho real (permissão, AudioWorklet) só roda no Chrome headless do run.sh, com o microfone
// falso tocando o WAV de tests/gerar_som.py; num navegador comum pediria o microfone de verdade
if (navigator.userAgent.includes("Headless")) {
    teste("microfone do navegador: do AudioWorklet à nota", async () => {
        const escuta = new Escuta(new CapturaMicrofone());
        const leituras = [];
        escuta.addEventListener("altura", e => leituras.push(e.detail.frequencia));
        await escuta.ligar([criarAnalisadorDeAltura()]);
        try {
            await ate(() => leituras.filter(Boolean).length >= 10, "não chegou som do microfone", 5000);
        } finally {
            escuta.desligar();
        }
        const ordenadas = leituras.filter(Boolean).sort((a, b) => a - b);
        const mediana = ordenadas[Math.floor(ordenadas.length / 2)];
        verificar(Math.abs(desvio(mediana, comCents(110, -15))) < 3, `veio ${mediana} Hz`);
    });
}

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
