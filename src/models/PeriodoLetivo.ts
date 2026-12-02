/** Datas no formato AAAA-MM-DD. */
export interface PeriodoLetivo {
  id: number
  descricao: string
  inicio_agendamento: string
  fim_agendamento: string
  prazo_envio_pre_banca: string
  prazo_envio_versao_final: string
}

export type NovoPeriodoLetivo = Omit<PeriodoLetivo, 'id'>
