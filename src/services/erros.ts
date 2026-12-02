/** Falha de comunicação com a API (resposta não-2xx ou rede). */
export class ApiError extends Error {
  readonly status: number
  readonly caminho: string

  constructor(status: number, caminho: string, mensagem?: string) {
    super(mensagem ?? `Falha na requisição a ${caminho} (HTTP ${status})`)
    this.name = 'ApiError'
    this.status = status
    this.caminho = caminho
  }
}

/** Violação de regra de negócio, com mensagem em PT-BR pronta para o Alert. */
export class RegraError extends Error {
  constructor(mensagem: string) {
    super(mensagem)
    this.name = 'RegraError'
  }
}
