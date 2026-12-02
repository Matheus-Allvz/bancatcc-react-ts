import type { NovoPeriodoLetivo, PeriodoLetivo } from '../models'
import { criarCrud } from './crud'

export const periodoService = criarCrud<PeriodoLetivo, NovoPeriodoLetivo>('periodos')
