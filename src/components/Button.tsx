import type { ReactNode } from 'react'

export type VarianteBotao =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'danger'
  | 'warning'
  | 'info'
  | 'light'
  | 'dark'
  | 'outline-primary'
  | 'outline-secondary'
  | 'outline-success'
  | 'outline-danger'
  | 'outline-warning'
  | 'outline-info'
  | 'outline-light'
  | 'outline-dark'

export interface ButtonProps {
  children: ReactNode
  variante?: VarianteBotao
  tamanho?: 'sm' | 'lg'
  tipo?: 'button' | 'submit'
  carregando?: boolean
  desabilitado?: boolean
  onClick?: () => void
  /** Obrigatório quando o botão tem só ícone. */
  rotuloAcessivel?: string
}

export function Button({
  children,
  variante = 'primary',
  tamanho,
  tipo = 'button',
  carregando = false,
  desabilitado = false,
  onClick,
  rotuloAcessivel,
}: ButtonProps) {
  const classes = ['btn', `btn-${variante}`]
  if (tamanho) classes.push(`btn-${tamanho}`)

  return (
    <button
      type={tipo}
      className={classes.join(' ')}
      disabled={desabilitado || carregando}
      aria-busy={carregando || undefined}
      aria-label={rotuloAcessivel}
      onClick={onClick}
    >
      {carregando && (
        <span className="spinner-border spinner-border-sm me-2" aria-hidden="true" />
      )}
      {children}
    </button>
  )
}
