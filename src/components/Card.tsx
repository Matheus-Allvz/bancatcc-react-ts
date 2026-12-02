import type { ReactNode } from 'react'

export interface CardProps {
  titulo?: string
  subtitulo?: string
  /** Ações ao lado do título (ex.: um Badge). */
  acoesCabecalho?: ReactNode
  rodape?: ReactNode
  children: ReactNode
}

export function Card({ titulo, subtitulo, acoesCabecalho, rodape, children }: CardProps) {
  const temCabecalho = titulo !== undefined || acoesCabecalho !== undefined
  return (
    <div className="card h-100">
      {temCabecalho && (
        <div className="card-header d-flex align-items-center justify-content-between gap-2">
          <div>
            {titulo && <h2 className="h5 mb-0">{titulo}</h2>}
            {subtitulo && <div className="small text-secondary">{subtitulo}</div>}
          </div>
          {acoesCabecalho}
        </div>
      )}
      <div className="card-body">{children}</div>
      {rodape !== undefined && <div className="card-footer">{rodape}</div>}
    </div>
  )
}
