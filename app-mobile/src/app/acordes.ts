export const TONS = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
const EQUIV: Record<string, string> = { Db: 'C#', 'D#': 'Eb', Gb: 'F#', 'G#': 'Ab', 'A#': 'Bb' };
const ACORDE = /^\(?[A-G][#b]?(?:maj|min|dim|aug|sus|add|m|M|°|º|\+|-|\d|\([^)]*\)|\/\d+)*(?:\/[A-G][#b]?)?\)?$/;
const MARCA = /^\(?(\/|\||-+|x\d+|\d+x|\d[ªº]|intro:?|final:?|finalizar:?|finaliza[cç][aã]o:?|fim:?|coda:?|bis|instrumental:?|solo:?|ponte:?|refr[aã]o:?)?\)?$/i;

export interface Trecho { acorde: string; texto: string; }

export const indice = (nota: string) => TONS.indexOf(EQUIV[nota] ?? nota);

export function transpor(acorde: string, n: number): string {
  if (n === 0) return acorde;
  let raiz = '';
  return acorde.replace(/[A-G][#b]?/g, (nota: string, pos: number) => {
    const i = indice(nota);
    if (i < 0) return nota;
    const nova = TONS[(i + n + 12) % 12];
    const resto = acorde.slice(pos + nota.length);
    if (acorde[pos - 1] !== '/') {
      raiz = nova;
      // menores usam a grafia mais comum: G#m em vez de Abm
      return nova === 'Ab' && /^m(?!aj)/.test(resto) ? 'G#' : nova;
    }
    // baixos: E/G#, F#/A#, B/D#
    if (nova === 'Ab') return 'G#';
    if (nova === 'Bb' && raiz === 'F#') return 'A#';
    if (nova === 'Eb' && raiz === 'B') return 'D#';
    return nova;
  });
}

export function linhaDeAcordes(linha: string): boolean {
  const partes = linha.trim().split(/\s+/);
  return partes.some((p) => ACORDE.test(p)) && partes.every((p) => ACORDE.test(p) || MARCA.test(p));
}

// Junta a linha de acordes com a de letra, prendendo cada acorde à sua posição
function juntar(acordes: string, letra: string, n: number): Trecho[] {
  const marcas = [...acordes.matchAll(/\S+/g)];
  const trechos: Trecho[] = [];
  const somar = (acorde: string, texto: string) => {
    // tira os buracos que a folha original usava para abrir espaço aos acordes
    if (letra.trim()) texto = texto.replace(/\s{2,}/g, ' ');
    const palavras = texto.match(/\S+\s*|\s+/g) ?? [''];
    palavras.forEach((p, i) => trechos.push({ acorde: i ? '' : acorde, texto: p }));
  };
  if (marcas.length && marcas[0].index! > 0) somar('', letra.slice(0, marcas[0].index));
  marcas.forEach((m, i) => {
    const acorde = ACORDE.test(m[0]) ? transpor(m[0], n) : m[0];
    somar(acorde, letra.slice(m.index, marcas[i + 1]?.index));
  });
  return trechos;
}

export function montar(cifra: string, n: number): Trecho[][] {
  const linhas = cifra.replace(/\t/g, '    ').split(/\r?\n/);
  const saida: Trecho[][] = [];
  for (let i = 0; i < linhas.length; i++) {
    if (!linhaDeAcordes(linhas[i])) {
      saida.push([{ acorde: '', texto: linhas[i] || ' ' }]);
      continue;
    }
    const abaixo = linhas[i + 1] ?? '';
    const temLetra = abaixo.trim() !== '' && !linhaDeAcordes(abaixo);
    saida.push(juntar(linhas[i], temLetra ? abaixo.trimEnd().padEnd(linhas[i].trimEnd().length) : '', n));
    if (temLetra) i++;
  }
  return saida;
}

export function primeiroAcorde(cifra: string): string {
  const linha = cifra.split(/\r?\n/).find(linhaDeAcordes) ?? '';
  return linha.trim().split(/\s+/).find((p) => ACORDE.test(p))?.replace('(', '') ?? 'C';
}