import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import type { ItemMenu } from './menu'

export interface SidebarProps {
  itens: ItemMenu[]
  /** Só vale em telas estreitas (painel deslizante). */
  aberto?: boolean
  onFechar?: () => void
}

export function Sidebar({ itens, aberto = false, onFechar }: SidebarProps) {
  useEffect(() => {
    if (!aberto || !onFechar) return
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    document.addEventListener('keydown', aoTeclar)
    return () => document.removeEventListener('keydown', aoTeclar)
  }, [aberto, onFechar])

  return (
    <>
      {aberto && <div className="offcanvas-backdrop fade show d-lg-none" onClick={onFechar} aria-hidden="true" />}
      <aside
        className={`offcanvas-lg offcanvas-start btcc-sidebar${aberto ? ' show' : ''}`}
        aria-label="Menu lateral"
      >
        <div className="offcanvas-header d-lg-none">
          <h2 className="offcanvas-title h5">Menu</h2>
          <button type="button" className="btn-close" onClick={onFechar} aria-label="Fechar menu" />
        </div>
        <div className="offcanvas-body p-3">
          <ul className="nav nav-pills flex-column gap-1 w-100">
            {itens.map((item) => (
              <li className="nav-item" key={item.para}>
                <NavLink to={item.para} end className="nav-link" onClick={onFechar}>
                  {item.rotulo}
                </NavLink>
              </li>
            ))}
          </ul>
        </div>
      </aside>
    </>
  )
}
