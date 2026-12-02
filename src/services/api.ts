import { ApiError } from './erros'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3001'

export type ValorQuery = string | number | boolean | null | undefined
export type Query = Record<string, ValorQuery | readonly ValorQuery[]>

/** Monta `?campo=valor&_expand=x`; ignora null/undefined e aceita listas (chave repetida). */
export function montarQuery(params?: Query): string {
  if (!params) return ''
  const busca = new URLSearchParams()
  for (const [chave, valor] of Object.entries(params)) {
    const valores = Array.isArray(valor) ? valor : [valor]
    for (const v of valores as readonly ValorQuery[]) {
      if (v !== null && v !== undefined) busca.append(chave, String(v))
    }
  }
  const texto = busca.toString()
  return texto ? `?${texto}` : ''
}

export interface OpcoesRequest {
  metodo?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'
  corpo?: unknown
  query?: Query
}

/** Única porta de rede da aplicação. */
export async function request<T>(caminho: string, opcoes: OpcoesRequest = {}): Promise<T> {
  const { metodo = 'GET', corpo, query } = opcoes
  const url = `${API_URL}${caminho}${montarQuery(query)}`
  const init: RequestInit = { method: metodo }
  if (corpo !== undefined) {
    init.headers = { 'Content-Type': 'application/json' }
    init.body = JSON.stringify(corpo)
  }

  let resposta: Response
  try {
    resposta = await fetch(url, init)
  } catch {
    throw new ApiError(0, caminho, 'Não foi possível conectar à API. Verifique se o servidor (npm run api) está ativo.')
  }

  if (!resposta.ok) throw new ApiError(resposta.status, caminho)

  const texto = await resposta.text()
  if (!texto) return undefined as T
  try {
    return JSON.parse(texto) as T
  } catch {
    throw new ApiError(resposta.status, caminho, `Resposta inválida da API em ${caminho}.`)
  }
}

export const get = <T>(caminho: string, query?: Query) => request<T>(caminho, { query })
export const post = <T>(caminho: string, corpo: unknown) => request<T>(caminho, { metodo: 'POST', corpo })
export const patch = <T>(caminho: string, corpo: unknown) => request<T>(caminho, { metodo: 'PATCH', corpo })
export const put = <T>(caminho: string, corpo: unknown) => request<T>(caminho, { metodo: 'PUT', corpo })
export const apagar = (caminho: string) => request<void>(caminho, { metodo: 'DELETE' })

/** Atalhos agrupados (`delete` é palavra reservada, por isso o objeto). */
export const api = { get, post, patch, put, delete: apagar }
