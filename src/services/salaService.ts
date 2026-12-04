import type { Banca, NovaSala, Sala } from '../models'
import { api } from './api'
import { criarCrud } from './crud'
import { RegraError } from './erros'

const crud = criarCrud<Sala, NovaSala>('salas')

export const salaService = {
  listar: crud.listar,
  buscarPorId: crud.buscarPorId,
  criar: crud.criar,
  atualizar: crud.atualizar,

  /** Sala usada por alguma banca não é excluída. */
  async excluir(id: number): Promise<void> {
    const bancas = await api.get<Banca[]>('/bancas', { salaId: id })
    if (bancas.length > 0) throw new RegraError('Não é possível excluir: a sala é usada por bancas.')
    return crud.excluir(id)
  },
}
