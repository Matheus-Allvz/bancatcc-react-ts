import { PERFIS_USUARIO, type PerfilUsuario } from '../models'

export const CHAVE_SESSAO = 'bancatcc.sessao'

/** Dados da sessão. Nunca contém a senha. */
export interface Sessao {
  usuarioId: number
  nome: string
  email: string
  perfil: PerfilUsuario
  alunoId?: number
  professorId?: number
}

function ehSessao(v: unknown): v is Sessao {
  if (typeof v !== 'object' || v === null) return false
  const s = v as Record<string, unknown>
  return (
    typeof s.usuarioId === 'number' &&
    typeof s.nome === 'string' &&
    typeof s.email === 'string' &&
    typeof s.perfil === 'string' &&
    (PERFIS_USUARIO as readonly string[]).includes(s.perfil)
  )
}

export const sessao = {
  /** Lê a sessão gravada; devolve null se não houver ou se estiver corrompida. */
  ler(): Sessao | null {
    try {
      const texto = localStorage.getItem(CHAVE_SESSAO)
      if (!texto) return null
      const dado: unknown = JSON.parse(texto)
      return ehSessao(dado) ? dado : null
    } catch {
      return null
    }
  },

  /** Grava só os campos da sessão (qualquer `senha` extra é descartada). */
  gravar(s: Sessao): void {
    const { usuarioId, nome, email, perfil, alunoId, professorId } = s
    localStorage.setItem(CHAVE_SESSAO, JSON.stringify({ usuarioId, nome, email, perfil, alunoId, professorId }))
  },

  limpar(): void {
    localStorage.removeItem(CHAVE_SESSAO)
  },
}
