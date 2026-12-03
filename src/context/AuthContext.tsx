import { useEffect, useState, type ReactNode } from 'react'
import { authService } from '../services/authService'
import { sessao, type Sessao } from '../services/sessao'
import { AuthContexto } from './authContexto'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<Sessao | null>(null)
  const [carregando, setCarregando] = useState(true)

  // Ao abrir ou recarregar a página, restaura a sessão gravada no localStorage.
  useEffect(() => {
    setUsuario(sessao.ler())
    setCarregando(false)
  }, [])

  async function entrar(email: string, senha: string) {
    const nova = await authService.login(email, senha)
    setUsuario(nova)
    return nova
  }

  function sair() {
    authService.sair()
    setUsuario(null)
  }

  return <AuthContexto.Provider value={{ usuario, carregando, entrar, sair }}>{children}</AuthContexto.Provider>
}
