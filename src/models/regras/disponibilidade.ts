/** Intervalo de tempo com início e fim em hora local `AAAA-MM-DDTHH:mm[:ss]` (sem fuso, D-16). */
export interface Intervalo {
  inicio: string
  fim: string
}

/** Padroniza para `AAAA-MM-DDTHH:mm:ss`, assim a comparação de texto equivale à de tempo. */
function normalizar(iso: string): string {
  return iso.length === 16 ? `${iso}:00` : iso
}

/** Interseção de duas listas de intervalos (um intervalo vazio ou invertido não conta). */
function intersecao(a: Intervalo[], b: Intervalo[]): Intervalo[] {
  const resultado: Intervalo[] = []
  for (const x of a) {
    for (const y of b) {
      const inicio = normalizar(x.inicio) > normalizar(y.inicio) ? normalizar(x.inicio) : normalizar(y.inicio)
      const fim = normalizar(x.fim) < normalizar(y.fim) ? normalizar(x.fim) : normalizar(y.fim)
      if (inicio < fim) resultado.push({ inicio, fim })
    }
  }
  return resultado.sort((p, q) => (p.inicio < q.inicio ? -1 : p.inicio > q.inicio ? 1 : 0))
}

/**
 * Horários livres em comum: só o que está dentro dos intervalos de TODOS os membros.
 * Recebe uma lista de intervalos por membro. Sem membros, ou com algum membro sem
 * disponibilidade, não há horário em comum.
 */
export function horariosLivresEmComum(disponibilidadesPorMembro: Intervalo[][]): Intervalo[] {
  if (disponibilidadesPorMembro.length === 0) return []
  return disponibilidadesPorMembro.reduce((comum, lista) => intersecao(comum, lista))
}
