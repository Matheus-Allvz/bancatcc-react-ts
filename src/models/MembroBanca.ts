export const PAPEIS_MEMBRO = ['PRESIDENTE', 'AVALIADOR', 'SUPLENTE'] as const
export type PapelMembro = (typeof PAPEIS_MEMBRO)[number]

export const STATUS_CONVITE = ['PENDENTE', 'ACEITO', 'RECUSADO'] as const
export type StatusConvite = (typeof STATUS_CONVITE)[number]

export interface MembroBanca {
  id: number
  bancaId: number
  professorId: number
  papel: PapelMembro
  status_convite: StatusConvite
  /** ISO 8601 */
  respondido_em?: string | null
}

export type NovoMembroBanca = Omit<MembroBanca, 'id'>
