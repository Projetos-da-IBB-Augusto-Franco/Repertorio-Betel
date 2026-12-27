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
  // avisos entre colchetes ([Sobe o tom]) não impedem a linha de ser de acordes
  const marcados = [...linha.matchAll(/\[([^\]]*)\]/g)].map((m) => m[1]);
  const partes = linha.replace(/\[[^\]]*\]/g, ' ').trim().split(/\s+/).filter(Boolean);
  const temAcorde = [...marcados, ...partes].some((p) => ACORDE.test(p));
  return temAcorde && partes.every((p) => ACORDE.test(p) || MARCA.test(p));
}

// Junta a linha de acordes com a de letra, prendendo cada acorde à sua posição
function juntar(acordes: string, letra: string, n: number): Trecho[] {
  // o que está entre colchetes anda junto, como uma peça só
  const marcas = [...acordes.matchAll(/\[[^\]]*\]|\S+/g)];
  const trechos: Trecho[] = [];
  const somar = (acorde: string, texto: string) => {
    // tira os buracos que a folha original usava para abrir espaço aos acordes
    if (letra.trim()) texto = texto.replace(/\s{2,}/g, ' ');
    const palavras = texto.match(/\S+\s*|\s+/g) ?? [''];
    palavras.forEach((p, i) => trechos.push({ acorde: i ? '' : acorde, texto: p }));
  };
  if (marcas.length && marcas[0].index! > 0) somar('', letra.slice(0, marcas[0].index));
  marcas.forEach((m, i) => {
    const peca = m[0].replace(/^\[|\]$/g, '');
    const acorde = ACORDE.test(peca) ? transpor(peca, n) : peca;
    somar(acorde, letra.slice(m.index, marcas[i + 1]?.index));
  });
  return trechos;
}

export function montar(cifra: string, n: number): Trecho[][] {
  const linhas = cifra.replace(/\t/g, '    ').split(/\r?\n/);
  const saida: Trecho[][] = [];
  for (let i = 0; i < linhas.length; i++) {
    if (!linhaDeAcordes(linhas[i])) {
      // acordes entre colchetes no meio da letra: Pri[G]meira
      if (/\[[^\]]+\]/.test(linhas[i])) {
        const partes = linhas[i].split(/\[([^\]]+)\]/);
        const trechos: Trecho[] = partes[0] ? [{ acorde: '', texto: partes[0] }] : [];
        for (let p = 1; p < partes.length; p += 2) {
          const acorde = ACORDE.test(partes[p]) ? transpor(partes[p], n) : partes[p];
          trechos.push({ acorde, texto: partes[p + 1] });
        }
        saida.push(trechos);
        continue;
      }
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
  const marcado = cifra.match(/\[([A-G][#b]?m?)(?!aj)[^\]]*\]/)?.[1];
  const linha = (cifra.split(/\r?\n/).find(linhaDeAcordes) ?? '').replace(/[\[\]]/g, ' ');
  return linha.trim().split(/\s+/).find((p) => ACORDE.test(p))?.replace('(', '') ?? marcado ?? 'C';
}