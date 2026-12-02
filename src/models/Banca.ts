export const MODALIDADES_BANCA = ['PRESENCIAL', 'REMOTA', 'HIBRIDA'] as const
export type ModalidadeBanca = (typeof MODALIDADES_BANCA)[number]

export const STATUS_BANCA = ['SOLICITADA', 'CONFIRMADA', 'REALIZADA', 'CANCELADA', 'REAGENDADA'] as const
export type StatusBanca = (typeof STATUS_BANCA)[number]

export const RESULTADOS_BANCA = ['APROVADO', 'APROVADO_COM_RESSALVAS', 'REPROVADO'] as const
export type ResultadoBanca = (typeof RESULTADOS_BANCA)[number]

export interface Banca {
  id: number
  tccId: number
  salaId: number | null
  arquivoAvaliadoId: number
  /** ISO 8601 local, ex.: 2026-12-10T14:00:00 */
  data_hora_inicio: string
  duracao_minutos: number
  modalidade: ModalidadeBanca
  link_remoto?: string | null
  status: StatusBanca
  nota_final?: number | null
  resultado?: ResultadoBanca | null
  /** AAAA-MM-DD, informado pelo presidente quando há correções */
  prazo_correcoes?: string | null
  /** ISO 8601 */
  criado_em: string
}

export type NovaBanca = Omit<Banca, 'id' | 'criado_em'>
