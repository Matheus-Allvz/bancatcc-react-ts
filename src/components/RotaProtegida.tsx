import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/authContexto'
import type { PerfilUsuario } from '../models'
import { Spinner } from './Spinner'

interface RotaProtegidaProps {
  /** Perfis que podem abrir a rota. */
  perfis: PerfilUsuario[]
  children: ReactNode
}

export function RotaProtegida({ perfis, children }: RotaProtegidaProps) {
  const { usuario, carregando } = useAuth()
  const location = useLocation()

  if (carregando) return <Spinner mensagem="Carregando…" />

  // Sem sessão: vai para o login e guarda a rota de origem.
  if (!usuario) return <Navigate to="/login" state={{ de: location.pathname }} replace />

  // Perfil não permitido.
  if (!perfis.includes(usuario.perfil)) return <Navigate to="/acesso-negado" replace />

  return <>{children}</>
}
