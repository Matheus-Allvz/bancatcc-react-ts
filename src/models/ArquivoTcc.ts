export const TIPOS_ARQUIVO = ['PRE_BANCA', 'VERSAO_CORRIGIDA', 'VERSAO_FINAL'] as const
export type TipoArquivo = (typeof TIPOS_ARQUIVO)[number]

/** PUBLICADO existe no tipo (MER), mas nenhuma tela o usa. */
export const STATUS_ARQUIVO = ['PENDENTE', 'APROVADO_ORIENTADOR', 'REJEITADO', 'PUBLICADO'] as const
export type StatusArquivo = (typeof STATUS_ARQUIVO)[number]

export interface ArquivoTcc {
  id: number
  tccId: number
  enviadoPorId: number
  tipo: TipoArquivo
  versao: number
  nome_original: string
  /** Texto simbólico: uploads/<tccId>/v<versao>-<nome>. O JSON Server não guarda o PDF. */
  caminho_storage: string
  mime_type: string
  tamanho_bytes: number
  hash_sha256?: string
  /** ISO 8601 */
  enviado_em: string
  status: StatusArquivo
  observacao?: string
}

export type NovoArquivoTcc = Omit<ArquivoTcc, 'id'>
