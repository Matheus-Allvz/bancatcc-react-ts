export const STATUS_TCC = [
  'EM_ANDAMENTO',
  'APTO_BANCA',
  'AGENDADO',
  'APROVADO',
  'APROVADO_COM_RESSALVAS',
  'REPROVADO',
  'CONCLUIDO',
] as const
export type StatusTcc = (typeof STATUS_TCC)[number]

export interface Tcc {
  id: number
  alunoId: number
  orientadorId: number
  coorientadorId?: number
  periodoId: number
  titulo: string
  resumo: string
  palavras_chave: string
  status: StatusTcc
  /** ISO 8601 */
  criado_em: string
}

export type NovoTcc = Omit<Tcc, 'id' | 'criado_em'>
