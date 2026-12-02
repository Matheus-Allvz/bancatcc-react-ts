/**
 * Sem campo de "exige correções" (decisão da pessoa, 2026-12-01): a indicação vem do
 * parecer iniciado por `[CORREÇÕES]` (ver regras/resultado.ts).
 */
export interface Avaliacao {
  id: number
  membroBancaId: number
  /** 0 a 10 */
  nota: number
  parecer: string
  /** ISO 8601 */
  registrada_em: string
}

export type NovaAvaliacao = Omit<Avaliacao, 'id' | 'registrada_em'>
