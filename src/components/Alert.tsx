import type { ReactNode } from 'react'

export type VarianteAlert = 'success' | 'danger' | 'warning' | 'info'

export interface AlertProps {
  variante: VarianteAlert
  onFechar?: () => void
  titulo?: string
  children: ReactNode
}

export function Alert({ variante, onFechar, titulo, children }: AlertProps) {
  const classes = ['alert', `alert-${variante}`]
  if (onFechar) classes.push('alert-dismissible')

  return (
    <div className={classes.join(' ')} role={variante === 'danger' ? 'alert' : 'status'}>
      {titulo && <strong className="d-block">{titulo}</strong>}
      {children}
      {onFechar && (
        <button type="button" className="btn-close" aria-label="Fechar" onClick={onFechar} />
      )}
    </div>
  )
}
