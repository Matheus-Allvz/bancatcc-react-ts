import { createContext, useContext } from 'react'
import type { Sessao } from '../services/sessao'

export interface AuthContextoValor {
  /** Usuário logado (sessão sem senha) ou null. */
  usuario: Sessao | null
  /** true enquanto a sessão está sendo restaurada do localStorage. */
  carregando: boolean
  entrar: (email: string, senha: string) => Promise<Sessao>
  sair: () => void
}

export const AuthContexto = createContext<AuthContextoValor | null>(null)

export function useAuth(): AuthContextoValor {
  const valor = useContext(AuthContexto)
  if (!valor) throw new Error('useAuth deve ser usado dentro do AuthProvider')
  return valor
}
