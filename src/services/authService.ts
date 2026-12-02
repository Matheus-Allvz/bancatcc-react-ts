import type { Aluno, Professor, Usuario } from '../models'
import { api } from './api'
import { RegraError } from './erros'
import { sessao, type Sessao } from './sessao'

export const authService = {
  /** Autentica (simulado, TDD D-09), grava a sessão sem senha e a devolve. */
  async login(email: string, senha: string): Promise<Sessao> {
    const emailLimpo = email.trim()
    const encontrados = await api.get<Usuario[]>('/usuarios', { email: emailLimpo, senha })
    // O JSON Server filtra por igualdade; reconfere para não aceitar casamento parcial.
    const usuario = encontrados.find((u) => u.email === emailLimpo && u.senha === senha)
    if (!usuario) throw new RegraError('Credenciais inválidas.')
    if (!usuario.ativo) throw new RegraError('Usuário inativo.')

    const nova: Sessao = {
      usuarioId: usuario.id,
      nome: usuario.nome,
      email: usuario.email,
      perfil: usuario.perfil,
    }
    if (usuario.perfil === 'ALUNO') {
      const [aluno] = await api.get<Aluno[]>('/alunos', { usuarioId: usuario.id })
      if (aluno) nova.alunoId = aluno.id
    } else if (usuario.perfil === 'PROFESSOR') {
      const [professor] = await api.get<Professor[]>('/professores', { usuarioId: usuario.id })
      if (professor) nova.professorId = professor.id
    }

    sessao.gravar(nova)
    return nova
  },

  sair(): void {
    sessao.limpar()
  },
}
