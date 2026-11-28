// Notas como texto: letra + acidentes ("C", "Bb", "F#"). A letra importa: Bb e A# soam igual,
// mas só uma delas está certa em cada tom.

const LETRAS = ["C", "D", "E", "F", "G", "A", "B"];
const NATURAIS = [0, 2, 4, 5, 7, 9, 11];
const NOMES = ["Dó", "Ré", "Mi", "Fá", "Sol", "Lá", "Si"];

export const TONS = ["C", "Db", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

const modulo = (n, m) => ((n % m) + m) % m;

function separar(nota) {
    const partes = /^([A-G])(#{0,2}|b{0,2})$/.exec(nota);
    if (!partes) throw new Error(`nota inválida: ${nota}`);
    const acidentes = partes[2].startsWith("b") ? -partes[2].length : partes[2].length;
    return { letra: LETRAS.indexOf(partes[1]), acidentes };
}

/** Classe de altura: 0 (Dó) a 11 (Si). */
export function classe(nota) {
    const { letra, acidentes } = separar(nota);
    return modulo(NATURAIS[letra] + acidentes, 12);
}

/** Nota que fica `graus` letras e `semitons` acima, com a grafia que o intervalo pede. */
export function intervalo(nota, graus, semitons) {
    const letra = modulo(separar(nota).letra + graus, 7);
    const acidentes = modulo(classe(nota) + semitons - NATURAIS[letra] + 6, 12) - 6;
    return LETRAS[letra] + (acidentes < 0 ? "b".repeat(-acidentes) : "#".repeat(acidentes));
}

export const formatarNota = nota => nota.replace(/b/g, "♭").replace(/#/g, "♯");

export const relativaMenor = tom => intervalo(tom, 5, 9);
export const relativaMaior = tom => intervalo(tom, 2, 3);

/** Tônicas dos tons menores: as relativas dos tons maiores, a partir de Dó. */
export const TONS_MENORES = TONS.map(relativaMenor).sort((a, b) => classe(a) - classe(b));

export function nomeDaNota(nota) {
    const { letra, acidentes } = separar(nota);
    const sufixo = ["dobrado bemol", "bemol", "", "sustenido", "dobrado sustenido"][acidentes + 2];
    return `${NOMES[letra]} ${sufixo}`.trim();
}
