import type { ReactNode } from 'react'
import { MAPA_STATUS, type StatusBadge, type VarianteBadge } from './statusBadge'

export interface BadgeProps {
  /** Cor explícita. Se `status` for dado, a cor vem do mapa. */
  variante?: VarianteBadge
  /** Valor de um enum: rótulo e cor vêm do mapa. */
  status?: StatusBadge
  pilula?: boolean
  children?: ReactNode
}

export function Badge({ variante, status, pilula = false, children }: BadgeProps) {
  const doMapa = status ? MAPA_STATUS[status] : undefined
  const cor = doMapa?.variante ?? variante ?? 'secondary'
  const conteudo = children ?? doMapa?.rotulo ?? status
  return <span className={`badge text-bg-${cor}${pilula ? ' rounded-pill' : ''}`}>{conteudo}</span>
}
