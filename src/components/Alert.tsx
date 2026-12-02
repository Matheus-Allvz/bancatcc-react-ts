import type { ReactNode } from 'react'

export type VarianteAlert = 'success' | 'danger' | 'warning' | 'info'

export interface AlertProps {
  variante: VarianteAlert
  onFechar?: () => void
  titulo?: string
  children: ReactNode
}

const ICONES: Record<VarianteAlert, string> = {
  success: 'bi-check-circle-fill',
  danger: 'bi-exclamation-octagon-fill',
  warning: 'bi-exclamation-triangle-fill',
  info: 'bi-info-circle-fill',
}

export function Alert({ variante, onFechar, titulo, children }: AlertProps) {
  const classes = ['alert', `alert-${variante}`, 'd-flex', 'align-items-start', 'gap-2']
  if (onFechar) classes.push('alert-dismissible')

  return (
    <div className={classes.join(' ')} role={variante === 'danger' ? 'alert' : 'status'}>
      <i className={`bi ${ICONES[variante]} flex-shrink-0`} aria-hidden="true" />
      <div className="flex-grow-1">
        {titulo && <strong className="d-block">{titulo}</strong>}
        {children}
      </div>
      {onFechar && (
        <button type="button" className="btn-close" aria-label="Fechar" onClick={onFechar} />
      )}
    </div>
  )
}
