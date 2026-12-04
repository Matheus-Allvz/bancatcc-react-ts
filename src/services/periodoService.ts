import type { NovoPeriodoLetivo, PeriodoLetivo, Tcc } from '../models'
import { api } from './api'
import { criarCrud } from './crud'
import { RegraError } from './erros'

const crud = criarCrud<PeriodoLetivo, NovoPeriodoLetivo>('periodos')

export const periodoService = {
  listar: crud.listar,
  buscarPorId: crud.buscarPorId,
  criar: crud.criar,
  atualizar: crud.atualizar,

  /** Período com TCCs não é excluído (os TCCs ficariam sem período). */
  async excluir(id: number): Promise<void> {
    const tccs = await api.get<Tcc[]>('/tccs', { periodoId: id })
    if (tccs.length > 0) throw new RegraError('Não é possível excluir: o período tem TCCs cadastrados.')
    return crud.excluir(id)
  },
}
