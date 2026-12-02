import type { ReactNode } from 'react'

export interface CampoFormProps {
  /** id do controle filho (liga o rótulo ao campo) */
  nome: string
  rotulo: string
  erro?: string
  ajuda?: string
  obrigatorio?: boolean
  children: ReactNode
}

export function CampoForm({ nome, rotulo, erro, ajuda, obrigatorio, children }: CampoFormProps) {
  return (
    <div className="mb-3">
      <label htmlFor={nome} className="form-label">
        {rotulo}
        {obrigatorio && (
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      {children}
      {ajuda && !erro && (
        <div id={`${nome}-ajuda`} className="form-text">
          {ajuda}
        </div>
      )}
      {erro && (
        <div id={`${nome}-erro`} className="invalid-feedback d-block">
          {erro}
        </div>
      )}
    </div>
  )
}
