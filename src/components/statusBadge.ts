import type { StatusArquivo } from '../models/ArquivoTcc'
import type { ResultadoBanca, StatusBanca } from '../models/Banca'
import type { StatusConvite } from '../models/MembroBanca'
import type { StatusTcc } from '../models/Tcc'

export type VarianteBadge = 'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info' | 'dark' | 'indigo'

/** Valor de qualquer enum de status do sistema. */
export type StatusBadge = StatusTcc | StatusArquivo | StatusBanca | ResultadoBanca | StatusConvite

/**
 * Mapa valor → rótulo e cor (design-system §2.1). Valores repetidos entre enums
 * (APROVADO, APROVADO_COM_RESSALVAS, REPROVADO, PENDENTE) têm o mesmo rótulo e cor em todos.
 */
export const MAPA_STATUS: Record<StatusBadge, { rotulo: string; variante: VarianteBadge }> = {
  // StatusTcc
  EM_ANDAMENTO: { rotulo: 'Em andamento', variante: 'secondary' },
  APTO_BANCA: { rotulo: 'Apto para banca', variante: 'info' },
  AGENDADO: { rotulo: 'Agendado', variante: 'primary' },
  APROVADO: { rotulo: 'Aprovado', variante: 'success' },
  APROVADO_COM_RESSALVAS: { rotulo: 'Aprovado com ressalvas', variante: 'warning' },
  REPROVADO: { rotulo: 'Reprovado', variante: 'danger' },
  CONCLUIDO: { rotulo: 'Concluído', variante: 'dark' },
  // StatusArquivo (e StatusConvite: PENDENTE)
  PENDENTE: { rotulo: 'Pendente', variante: 'warning' },
  APROVADO_ORIENTADOR: { rotulo: 'Aprovado pelo orientador', variante: 'success' },
  REJEITADO: { rotulo: 'Rejeitado', variante: 'danger' },
  PUBLICADO: { rotulo: 'Publicado', variante: 'primary' },
  // StatusBanca
  SOLICITADA: { rotulo: 'Solicitada', variante: 'warning' },
  CONFIRMADA: { rotulo: 'Confirmada', variante: 'primary' },
  REAGENDADA: { rotulo: 'Reagendada', variante: 'info' },
  REALIZADA: { rotulo: 'Realizada', variante: 'success' },
  CANCELADA: { rotulo: 'Cancelada', variante: 'secondary' },
  // StatusConvite
  ACEITO: { rotulo: 'Aceito', variante: 'success' },
  RECUSADO: { rotulo: 'Recusado', variante: 'danger' },
}
