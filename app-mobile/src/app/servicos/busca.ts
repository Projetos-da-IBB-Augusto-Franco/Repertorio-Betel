export const normalizar = (t: string) =>
  t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

// Primeiro as que começam com o termo; depois as que o contêm no nome ou na letra
export function filtrar<T extends { nome: string; letra: string }>(musicas: T[], busca: string): T[] {
  const termo = normalizar(busca);
  if (!termo) return musicas;
  const comecam: T[] = [], contem: T[] = [];
  for (const m of musicas) {
    const nome = normalizar(m.nome);
    if (nome.startsWith(termo)) comecam.push(m);
    else if (nome.includes(termo) || normalizar(m.letra).includes(termo)) contem.push(m);
  }
  return [...comecam, ...contem];
}
