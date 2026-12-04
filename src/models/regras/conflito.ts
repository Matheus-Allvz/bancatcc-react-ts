import type { Banca } from '../Banca'

export interface BancaCandidata {
  /** Sem sala (banca remota) não há conflito. */
  salaId?: number | null
  /** ISO local sem fuso, ex.: 2026-12-10T14:00:00 */
  data_hora_inicio: string
  duracao_minutos: number
}

const MINUTO_MS = 60_000

/**
 * Converte "AAAA-MM-DDTHH:mm[:ss]" em milissegundos lendo os componentes à mão
 * (D-16: nunca `new Date('AAAA-MM-DD')`, que é lido como UTC). Só serve para comparar.
 */
function paraMs(iso: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?/.exec(iso)
  if (!m) return Number.NaN
  const [, ano, mes, dia, hora, min, seg] = m
  return Date.UTC(Number(ano), Number(mes) - 1, Number(dia), Number(hora), Number(min), Number(seg ?? 0))
}

/**
 * Devolve a banca existente que ocupa a mesma sala no mesmo intervalo, ou null.
 * Conflito se iniA < fimB && iniB < fimA (fim exclusivo). Bancas CANCELADA, de outra
 * sala e a própria banca (ignorarBancaId, no reagendamento) são ignoradas; salaId nulo não conflita.
 */
export function verificarConflitoSala(
  candidata: BancaCandidata,
  existentes: Banca[],
  ignorarBancaId?: number,
): Banca | null {
  if (candidata.salaId === null || candidata.salaId === undefined) return null

  const iniA = paraMs(candidata.data_hora_inicio)
  const fimA = iniA + candidata.duracao_minutos * MINUTO_MS

  for (const banca of existentes) {
    if (banca.id === ignorarBancaId) continue
    if (banca.status === 'CANCELADA') continue
    if (banca.salaId !== candidata.salaId) continue

    const iniB = paraMs(banca.data_hora_inicio)
    const fimB = iniB + banca.duracao_minutos * MINUTO_MS
    if (iniA < fimB && iniB < fimA) return banca
  }
  return null
}
