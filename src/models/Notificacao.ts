export const TIPOS_NOTIFICACAO = ['CONVITE', 'AGENDAMENTO', 'LEMBRETE', 'ENVIO_ARQUIVO', 'RESULTADO'] as const
export type TipoNotificacao = (typeof TIPOS_NOTIFICACAO)[number]

export interface Notificacao {
  id: number
  usuarioId: number
  bancaId?: number | null
  tipo: TipoNotificacao
  mensagem: string
  lida: boolean
  /** ISO 8601 */
  enviada_em: string
}

export type NovaNotificacao = Omit<Notificacao, 'id'>
