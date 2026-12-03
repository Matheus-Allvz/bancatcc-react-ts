import type { PerfilUsuario } from '../models'

export interface NavbarProps {
  usuario: { nome: string; perfil: PerfilUsuario }
  onSair: () => void
  /** Notificações não lidas (bônus RF17). Some quando 0 ou ausente. */
  naoLidas?: number
  /** Abre o menu lateral em telas estreitas. */
  onAbrirMenu?: () => void
}

export function Navbar({ usuario, onSair, naoLidas, onAbrirMenu }: NavbarProps) {
  return (
    <nav className="navbar navbar-expand-lg bg-primary btcc-navbar sticky-top" data-bs-theme="dark" aria-label="Principal">
      <div className="container-fluid">
        {onAbrirMenu && (
          <button type="button" className="navbar-toggler me-2 d-lg-none" onClick={onAbrirMenu} aria-label="Abrir menu">
            <span className="navbar-toggler-icon" />
          </button>
        )}
        <span className="navbar-brand fw-bold">BancaTCC</span>
        <div className="ms-auto d-flex align-items-center gap-3 text-white">
          {naoLidas !== undefined && naoLidas > 0 && (
            <span className="position-relative" role="status" aria-label={`Notificações, ${naoLidas} não lidas`}>
              <i className="bi bi-bell" aria-hidden="true" />
              <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill text-bg-danger" aria-hidden="true">
                {naoLidas}
              </span>
            </span>
          )}
          <span className="small">
            <span className="d-none d-md-inline">{usuario.nome} </span>
            <span className="badge text-bg-light">{usuario.perfil}</span>
          </span>
          <button type="button" className="btn btn-sm btn-outline-light" onClick={onSair}>
            Sair
          </button>
        </div>
      </div>
    </nav>
  )
}
