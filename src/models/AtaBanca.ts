export interface AtaBanca {
  id: number
  bancaId: number
  caminho_pdf: string
  /** ISO 8601 */
  gerada_em: string
  assinada: boolean
}

export type NovaAtaBanca = Omit<AtaBanca, 'id'>
