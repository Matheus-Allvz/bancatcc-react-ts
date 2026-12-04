import type { ArquivoTcc, Tcc, TipoArquivo } from '../models'
import { proximaVersao, validarArquivoPdf } from '../models/regras/arquivo'
import { agoraIsoLocal } from '../models/regras/data'
import { api } from './api'
import { RegraError } from './erros'

export interface MetadadosArquivo {
  name: string
  type: string
  size: number
}

export const arquivoService = {
  listarPorTcc(tccId: number): Promise<ArquivoTcc[]> {
    return api.get<ArquivoTcc[]>('/arquivos', { tccId })
  },

  /** Valida o PDF (antes de qualquer POST) e grava só os metadados como nova versão PENDENTE. */
  async registrarVersao(
    tccId: number,
    tipo: TipoArquivo,
    arquivo: MetadadosArquivo,
    usuarioId: number,
  ): Promise<ArquivoTcc> {
    const validacao = validarArquivoPdf(arquivo)
    if (!validacao.valido) throw new RegraError(validacao.mensagem)

    const versoes = await api.get<ArquivoTcc[]>('/arquivos', { tccId })
    const versao = proximaVersao(versoes)

    return api.post<ArquivoTcc>('/arquivos', {
      tccId,
      enviadoPorId: usuarioId,
      tipo,
      versao,
      nome_original: arquivo.name,
      caminho_storage: `uploads/${tccId}/v${versao}-${arquivo.name}`,
      mime_type: arquivo.type,
      tamanho_bytes: arquivo.size,
      enviado_em: agoraIsoLocal(),
      status: 'PENDENTE',
    })
  },

  /**
   * O orientador do TCC aprova ou rejeita a versão. Aprovar um PRE_BANCA de TCC
   * EM_ANDAMENTO deixa o TCC APTO_BANCA.
   */
  async decidir(
    arquivoId: number,
    aprovar: boolean,
    observacao: string,
    professorId: number,
  ): Promise<ArquivoTcc> {
    const arquivo = await api.get<ArquivoTcc>(`/arquivos/${arquivoId}`)
    const tcc = await api.get<Tcc>(`/tccs/${arquivo.tccId}`)
    if (tcc.orientadorId !== professorId) {
      throw new RegraError('Só o orientador do TCC pode aprovar ou rejeitar versões.')
    }

    const atualizado = await api.patch<ArquivoTcc>(`/arquivos/${arquivoId}`, {
      status: aprovar ? 'APROVADO_ORIENTADOR' : 'REJEITADO',
      observacao: observacao.trim(),
    })

    if (aprovar && arquivo.tipo === 'PRE_BANCA' && tcc.status === 'EM_ANDAMENTO') {
      await api.patch<Tcc>(`/tccs/${tcc.id}`, { status: 'APTO_BANCA' })
    }
    return atualizado
  },
}
