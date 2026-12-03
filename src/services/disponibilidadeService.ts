import type { DisponibilidadeProfessor, NovaDisponibilidadeProfessor } from '../models'
import { api } from './api'
import { criarCrud } from './crud'

const crud = criarCrud<DisponibilidadeProfessor, NovaDisponibilidadeProfessor>('disponibilidades')

export const disponibilidadeService = {
  criar: crud.criar,
  excluir: crud.excluir,

  listarPorProfessor(professorId: number): Promise<DisponibilidadeProfessor[]> {
    return api.get<DisponibilidadeProfessor[]>('/disponibilidades', { professorId })
  },
}
