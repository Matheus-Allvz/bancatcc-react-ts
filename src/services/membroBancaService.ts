import type { MembroBanca, NovoMembroBanca } from '../models'
import { api } from './api'
import { criarCrud } from './crud'

const crud = criarCrud<MembroBanca, NovoMembroBanca>('membrosBanca')

export const membroBancaService = {
  buscarPorId: crud.buscarPorId,
  atualizar: crud.atualizar,

  listarPorBanca(bancaId: number): Promise<MembroBanca[]> {
    return api.get<MembroBanca[]>('/membrosBanca', { bancaId })
  },

  listarPorProfessor(professorId: number): Promise<MembroBanca[]> {
    return api.get<MembroBanca[]>('/membrosBanca', { professorId })
  },
}
