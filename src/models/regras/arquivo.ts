export const TAMANHO_MAX_PDF_BYTES = 20 * 1024 * 1024
export const MIME_PDF = 'application/pdf'

export type ResultadoValidacaoArquivo =
  | { valido: true }
  | { valido: false; motivo: 'TIPO' | 'TAMANHO'; mensagem: string }

/** Aceita só PDF de até 20 MiB. O tipo é checado primeiro. */
export function validarArquivoPdf(arquivo: { type: string; size: number }): ResultadoValidacaoArquivo {
  if (arquivo.type !== MIME_PDF) {
    return { valido: false, motivo: 'TIPO', mensagem: 'O arquivo deve ser um PDF (application/pdf).' }
  }
  if (arquivo.size > TAMANHO_MAX_PDF_BYTES) {
    return { valido: false, motivo: 'TAMANHO', mensagem: 'O arquivo excede o tamanho máximo de 20 MB.' }
  }
  return { valido: true }
}

/** Próximo número de versão: maior `versao` + 1, ou 1 se não houver versões. */
export function proximaVersao(arquivosDoTcc: readonly { versao: number }[]): number {
  return arquivosDoTcc.reduce((maior, a) => Math.max(maior, a.versao), 0) + 1
}
