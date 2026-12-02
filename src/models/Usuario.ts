export const PERFIS_USUARIO = ['ALUNO', 'PROFESSOR', 'COORDENADOR'] as const
export type PerfilUsuario = (typeof PERFIS_USUARIO)[number]

export interface Usuario {
  id: number
  nome: string
  email: string
  /** Texto simples (simplificação do enunciado, no lugar de senha_hash). Nunca exibir nem gravar na sessão. */
  senha: string
  perfil: PerfilUsuario
  ativo: boolean
  /** ISO 8601 */
  criado_em: string
}

export type NovoUsuario = Omit<Usuario, 'id' | 'criado_em'>
