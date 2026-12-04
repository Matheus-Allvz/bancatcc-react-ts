import type { Aluno, Curso, NovoAluno, Usuario } from '../models'
import { validarAluno, type FormAluno } from '../models/regras/validacoes'
import { agoraIsoLocal } from '../models/regras/data'
import { api } from './api'
import { criarCrud } from './crud'
import { RegraError } from './erros'
import type { UsuarioPublico } from './professorService'

const crud = criarCrud<Aluno, NovoAluno>('alunos')

export interface AlunoComUsuario extends Aluno {
  usuario: UsuarioPublico
  curso?: Curso
}

/** No `atualizar`, `senha` vazia mantém a senha atual. */
export type FormAlunoEdicao = Omit<FormAluno, 'senha'> & { senha?: string }

function primeiroErro(erros: Record<string, string | undefined>): string | null {
  return Object.values(erros).find((e): e is string => Boolean(e)) ?? null
}

/** Matrícula e e-mail são únicos (ignora o próprio aluno ao editar). */
async function garantirUnicidade(
  form: { email: string; matricula: string },
  ignorar?: { usuarioId: number; alunoId: number },
) {
  const [usuarios, alunos] = await Promise.all([
    api.get<Usuario[]>('/usuarios', { email: form.email.trim() }),
    api.get<Aluno[]>('/alunos', { matricula: form.matricula.trim() }),
  ])
  if (usuarios.some((u) => u.id !== ignorar?.usuarioId)) {
    throw new RegraError('Este e-mail já está cadastrado.')
  }
  if (alunos.some((a) => a.id !== ignorar?.alunoId)) {
    throw new RegraError('Esta matrícula já está cadastrada.')
  }
}

async function garantirCurso(cursoId: number) {
  const cursos = await api.get<Curso[]>('/cursos', { id: cursoId })
  if (cursos.length === 0) throw new RegraError('O curso escolhido não existe.')
}

export const alunoService = {
  listar: crud.listar,
  buscarPorId: crud.buscarPorId,

  /** Alunos com usuário (sem a senha) e curso, para a listagem. */
  async listarComUsuario(): Promise<AlunoComUsuario[]> {
    const lista = await api.get<(Aluno & { usuario: Usuario; curso?: Curso })[]>('/alunos', {
      _expand: ['usuario', 'curso'],
    })
    return lista.map(({ usuario, ...resto }) => {
      const { senha: _senha, ...publico } = usuario
      void _senha
      return { ...resto, usuario: publico }
    })
  },

  /** Cria o usuário ALUNO ativo e o aluno; se o 2º POST falhar, desfaz o usuário. */
  async cadastrar(form: FormAluno): Promise<Aluno> {
    const erro = primeiroErro(validarAluno(form))
    if (erro) throw new RegraError(erro)

    await garantirUnicidade(form)
    await garantirCurso(Number(form.cursoId))

    const usuario = await api.post<Usuario>('/usuarios', {
      nome: form.nome.trim(),
      email: form.email.trim(),
      senha: form.senha,
      perfil: 'ALUNO',
      ativo: true,
      criado_em: agoraIsoLocal(),
    })
    try {
      return await api.post<Aluno>('/alunos', {
        usuarioId: usuario.id,
        cursoId: Number(form.cursoId),
        matricula: form.matricula.trim(),
      })
    } catch (e) {
      try {
        await api.delete(`/usuarios/${usuario.id}`)
      } catch {
        // melhor esforço: o erro original é o que importa
      }
      throw e
    }
  },

  /** Atualiza o aluno e o usuário (nome, e-mail e, se informada, a senha). */
  async atualizar(id: number, form: FormAlunoEdicao): Promise<Aluno> {
    const erro = primeiroErro(validarAluno({ ...form, senha: form.senha || 'x' }))
    if (erro) throw new RegraError(erro)

    const atual = await crud.buscarPorId(id)
    await garantirUnicidade(form, { usuarioId: atual.usuarioId, alunoId: atual.id })
    await garantirCurso(Number(form.cursoId))

    const aluno = await crud.atualizar(id, { cursoId: Number(form.cursoId), matricula: form.matricula.trim() })
    const usuario: Partial<Usuario> = { nome: form.nome.trim(), email: form.email.trim() }
    if (form.senha) usuario.senha = form.senha
    await api.patch<Usuario>(`/usuarios/${atual.usuarioId}`, usuario)
    return aluno
  },

  /** Aluno com TCC não é excluído. Senão apaga o aluno e depois o usuário. */
  async excluir(id: number): Promise<void> {
    const atual = await crud.buscarPorId(id)
    const tccs = await api.get<unknown[]>('/tccs', { alunoId: id })
    if (tccs.length > 0) throw new RegraError('Não é possível excluir: o aluno tem TCC cadastrado.')

    await api.delete(`/alunos/${id}`)
    await api.delete(`/usuarios/${atual.usuarioId}`)
  },
}
