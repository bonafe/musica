// Medidas do mostrador analógico: -50 cents à esquerda, 0 em cima, +50 à direita.

export const LARGURA = 240;
export const ALTURA = 138;
export const CENTRO = { x: 120, y: 126 };
export const RAIO = 104;
export const ABERTURA = 60;        // graus para cada lado
export const ESCALA = 50;          // cents em cada ponta

/** Graus a partir da vertical; fora da escala, o ponteiro para na ponta. */
export const anguloDoPonteiro = cents => Math.max(-ESCALA, Math.min(ESCALA, cents)) / ESCALA * ABERTURA;

/** Ponto na direção do valor `cents`, a `raio` do centro. */
export function ponto(cents, raio) {
    const radianos = anguloDoPonteiro(cents) * Math.PI / 180;
    return { x: CENTRO.x + raio * Math.sin(radianos), y: CENTRO.y - raio * Math.cos(radianos) };
}

/** Caminho SVG do arco entre dois valores. */
export function arco(de, ate, raio) {
    const a = ponto(de, raio), b = ponto(ate, raio);
    return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${raio} ${raio} 0 0 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
}

/** Uma marca a cada 5 cents; as de 10 em 10 são mais compridas. */
export const marcas = () => Array.from({ length: 21 }, (_, i) => {
    const cents = i * 5 - ESCALA;
    const comprimento = cents === 0 ? 16 : cents % 10 === 0 ? 11 : 6;
    return { cents, de: ponto(cents, RAIO - comprimento), ate: ponto(cents, RAIO) };
});
