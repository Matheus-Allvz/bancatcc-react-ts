import type { ReactNode } from 'react'

export interface EstadoVazioProps {
  mensagem: string
  /** Nome da classe do Bootstrap Icons, ex.: "bi-inbox". */
  icone?: string
  /** Próxima ação (ex.: um Button). */
  acao?: ReactNode
}

export function EstadoVazio({ mensagem, icone = 'bi-inbox', acao }: EstadoVazioProps) {
  return (
    <div className="btcc-empty">
      <div className="btcc-empty-icon">
        <i className={`bi ${icone}`} aria-hidden="true" />
      </div>
      <p className="mb-3">{mensagem}</p>
      {acao}
    </div>
  )
}
