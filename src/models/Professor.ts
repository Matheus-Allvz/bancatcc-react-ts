export const TITULACOES = ['ESPECIALISTA', 'MESTRE', 'DOUTOR'] as const
export type Titulacao = (typeof TITULACOES)[number]

export interface Professor {
  id: number
  usuarioId: number
  siape: string
  titulacao: Titulacao
  area_atuacao: string
  externo: boolean
  instituicao_origem?: string
}

export type NovoProfessor = Omit<Professor, 'id'>
