import { TITULACOES } from '../models'
import type { Professor, Titulacao, Usuario } from '../models'
import { validarProfessor } from '../models/regras/validacoes'
import type { FormProfessor } from '../models/regras/validacoes'
import { agoraIsoLocal } from '../models/regras/data'
import { api } from './api'
import { RegraError } from './erros'
import { criarCrud } from './crud'

/** Usuário vinculado sem a senha (nunca exibida). */
export type UsuarioPublico = Omit<Usuario, 'senha'>

export interface ProfessorComUsuario extends Professor {
  usuario: UsuarioPublico
}

/** No `atualizar`, `senha` vazia mantém a senha atual. */
export type FormProfessorEdicao = Omit<FormProfessor, 'senha'> & { senha?: string }

const crudProfessor = criarCrud<Professor, Omit<Professor, 'id'>>('professores')

function primeiroErro(erros: Record<string, string | undefined>): string | null {
  return Object.values(erros).find((e): e is string => Boolean(e)) ?? null
}

function titulacaoValida(valor: string): valor is Titulacao {
  return (TITULACOES as readonly string[]).includes(valor)
}

function dadosProfessor(form: FormProfessor | FormProfessorEdicao) {
  const dados: Omit<Professor, 'id' | 'usuarioId'> = {
    siape: form.siape.trim(),
    titulacao: form.titulacao as Titulacao,
    area_atuacao: form.area_atuacao.trim(),
    externo: form.externo,
  }
  // Interno não guarda instituição de origem.
  if (form.externo) dados.instituicao_origem = form.instituicao_origem.trim()
  return dados
}

async function garantirUnicidade(form: { email: string; siape: string }, ignorar?: { usuarioId: number; professorId: number }) {
  const email = form.email.trim()
  const siape = form.siape.trim()
  const [usuarios, professores] = await Promise.all([
    api.get<Usuario[]>('/usuarios', { email }),
    api.get<Professor[]>('/professores', { siape }),
  ])
  if (usuarios.some((u) => u.id !== ignorar?.usuarioId)) {
    throw new RegraError('Já existe um usuário cadastrado com este e-mail.')
  }
  if (professores.some((p) => p.id !== ignorar?.professorId)) {
    throw new RegraError('Já existe um professor cadastrado com este SIAPE.')
  }
}

function semSenha(usuario: Usuario): UsuarioPublico {
  const { senha: _senha, ...publico } = usuario
  void _senha
  return publico
}

export const professorService = {
  listar: crudProfessor.listar,
  buscarPorId: crudProfessor.buscarPorId,

  /** Professores com o usuário vinculado (sem senha) para as listagens. */
  async listarComUsuario(): Promise<ProfessorComUsuario[]> {
    const lista = await api.get<(Professor & { usuario: Usuario })[]>('/professores', { _expand: 'usuario' })
    return lista.map((p) => ({ ...p, usuario: semSenha(p.usuario) }))
  },

  /** Valida, confere e-mail/SIAPE únicos antes de gravar e cria usuário + professor (desfaz o usuário se o 2º POST falhar). */
  async cadastrar(form: FormProfessor): Promise<Professor> {
    const erro = primeiroErro(validarProfessor(form))
    if (erro) throw new RegraError(erro)
    if (!titulacaoValida(form.titulacao)) throw new RegraError('Titulação inválida.')

    await garantirUnicidade(form)

    const usuario = await api.post<Usuario>('/usuarios', {
      nome: form.nome.trim(),
      email: form.email.trim(),
      senha: form.senha,
      perfil: 'PROFESSOR',
      ativo: true,
      criado_em: agoraIsoLocal(),
    })
    try {
      return await api.post<Professor>('/professores', { usuarioId: usuario.id, ...dadosProfessor(form) })
    } catch (e) {
      try {
        await api.delete(`/usuarios/${usuario.id}`)
      } catch {
        // melhor esforço: o erro original é o que importa para a pessoa
      }
      throw e
    }
  },

  /** PATCH do professor e do usuário (nome, e-mail e, se informada, senha), com a mesma checagem de unicidade. */
  async atualizar(id: number, form: FormProfessorEdicao): Promise<Professor> {
    const erros = validarProfessor({ ...form, senha: form.senha || 'x' })
    const erro = primeiroErro(erros)
    if (erro) throw new RegraError(erro)
    if (!titulacaoValida(form.titulacao)) throw new RegraError('Titulação inválida.')

    const atual = await crudProfessor.buscarPorId(id)
    await garantirUnicidade(form, { usuarioId: atual.usuarioId, professorId: atual.id })

    const dados = dadosProfessor(form)
    const professor = await api.put<Professor>(`/professores/${id}`, { id, usuarioId: atual.usuarioId, ...dados })

    const usuario: Partial<Usuario> = { nome: form.nome.trim(), email: form.email.trim() }
    if (form.senha) usuario.senha = form.senha
    await api.patch<Usuario>(`/usuarios/${atual.usuarioId}`, usuario)
    return professor
  },

  /** Bloqueia se houver TCC (orientador/coorientador), membro de banca ou disponibilidade; senão apaga professor e usuário. */
  async excluir(id: number): Promise<void> {
    const professor = await crudProfessor.buscarPorId(id)
    const [orientados, coorientados, membros, disponibilidades] = await Promise.all([
      api.get<unknown[]>('/tccs', { orientadorId: id }),
      api.get<unknown[]>('/tccs', { coorientadorId: id }),
      api.get<unknown[]>('/membrosBanca', { professorId: id }),
      api.get<unknown[]>('/disponibilidades', { professorId: id }),
    ])
    if (orientados.length + coorientados.length > 0) {
      throw new RegraError('Não é possível excluir: o professor está ligado a TCCs.')
    }
    if (membros.length > 0) {
      throw new RegraError('Não é possível excluir: o professor participa de bancas.')
    }
    if (disponibilidades.length > 0) {
      throw new RegraError('Não é possível excluir: o professor tem disponibilidades cadastradas.')
    }

    // filho → pai: primeiro o professor, depois o usuário vinculado
    await api.delete(`/professores/${id}`)
    await api.delete(`/usuarios/${professor.usuarioId}`)
  },
}
