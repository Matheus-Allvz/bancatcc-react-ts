import { useState, type ReactNode } from 'react'
import type { PerfilUsuario } from '../models'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'
import { menuDoPerfil } from './menu'
import { useNaoLidas } from './useNaoLidas'

export interface LayoutProps {
  usuario: { nome: string; perfil: PerfilUsuario; usuarioId?: number }
  onSair: () => void
  /** Se não for informado, o Layout conta as notificações não lidas do usuário. */
  naoLidas?: number
  children: ReactNode
}

export function Layout({ usuario, onSair, naoLidas, children }: LayoutProps) {
  const [menuAberto, setMenuAberto] = useState(false)
  const contagem = useNaoLidas(usuario.usuarioId)

  return (
    <>
      <a href="#conteudo" className="visually-hidden-focusable btn btn-light m-2 position-absolute">
        Pular para o conteúdo
      </a>
      <Navbar usuario={usuario} onSair={onSair} naoLidas={naoLidas ?? contagem} onAbrirMenu={() => setMenuAberto(true)} />
      <div className="d-lg-flex">
        <Sidebar itens={menuDoPerfil(usuario.perfil)} aberto={menuAberto} onFechar={() => setMenuAberto(false)} />
        <main id="conteudo" className="flex-grow-1 p-3 p-lg-4" style={{ minWidth: 0 }}>
          <div className="container-xl px-0">{children}</div>
        </main>
      </div>
    </>
  )
}
