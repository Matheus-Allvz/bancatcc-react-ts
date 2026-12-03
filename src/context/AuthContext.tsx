import { useState, type ReactNode } from 'react'
import { authService } from '../services/authService'
import { sessao, type Sessao } from '../services/sessao'
import { AuthContexto } from './authContexto'

export function AuthProvider({ children }: { children: ReactNode }) {
  // Ao abrir ou recarregar a página, restaura a sessão gravada no localStorage.
  const [usuario, setUsuario] = useState<Sessao | null>(() => sessao.ler())

  async function entrar(email: string, senha: string) {
    const nova = await authService.login(email, senha)
    setUsuario(nova)
    return nova
  }

  function sair() {
    authService.sair()
    setUsuario(null)
  }

  // A leitura do localStorage é síncrona, então a sessão já está pronta: carregando = false.
  return <AuthContexto.Provider value={{ usuario, carregando: false, entrar, sair }}>{children}</AuthContexto.Provider>
}
