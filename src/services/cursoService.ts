import type { Aluno, Curso, NovoCurso, Usuario } from '../models'
import { api } from './api'
import { criarCrud } from './crud'
import { RegraError } from './erros'

const crud = criarCrud<Curso, NovoCurso>('cursos')

/** O código do curso é único (ignora o próprio curso ao editar). */
async function garantirCodigoUnico(codigo: string, ignorarId?: number) {
  const iguais = await api.get<Curso[]>('/cursos', { codigo })
  if (iguais.some((c) => c.id !== ignorarId)) throw new RegraError('Este código de curso já existe.')
}

/** O responsável precisa ser um usuário COORDENADOR ativo. */
async function garantirCoordenador(usuarioId: number) {
  const usuario = await api.get<Usuario>(`/usuarios/${usuarioId}`)
  if (usuario.perfil !== 'COORDENADOR' || !usuario.ativo) {
    throw new RegraError('O coordenador responsável deve ser um usuário coordenador ativo.')
  }
}

export const cursoService = {
  listar: crud.listar,
  buscarPorId: crud.buscarPorId,

  async criar(novo: NovoCurso): Promise<Curso> {
    await garantirCodigoUnico(novo.codigo)
    await garantirCoordenador(novo.coordenadorId)
    return crud.criar(novo)
  },

  async atualizar(id: number, parcial: Partial<NovoCurso>): Promise<Curso> {
    if (parcial.codigo !== undefined) await garantirCodigoUnico(parcial.codigo, id)
    if (parcial.coordenadorId !== undefined) await garantirCoordenador(parcial.coordenadorId)
    return crud.atualizar(id, parcial)
  },

  /** Curso com alunos não é excluído (D-18). */
  async excluir(id: number): Promise<void> {
    const alunos = await api.get<Aluno[]>('/alunos', { cursoId: id })
    if (alunos.length > 0) throw new RegraError('Não é possível excluir: o curso tem alunos cadastrados.')
    return crud.excluir(id)
  },
}
