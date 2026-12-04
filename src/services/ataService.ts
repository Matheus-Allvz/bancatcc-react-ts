import type { AtaBanca } from '../models'
import { agoraIsoLocal } from '../models/regras/data'
import { api } from './api'

export const ataService = {
  /** Devolve a ata da banca; se ainda não existe, registra uma (o PDF é só simbólico, a ata é impressa pelo navegador). */
  async obterOuGerar(bancaId: number): Promise<AtaBanca> {
    const [existente] = await api.get<AtaBanca[]>('/atas', { bancaId })
    if (existente) return existente

    return api.post<AtaBanca>('/atas', {
      bancaId,
      caminho_pdf: `uploads/atas/banca-${bancaId}-ata.pdf`,
      gerada_em: agoraIsoLocal(),
      assinada: false,
    })
  },
}
