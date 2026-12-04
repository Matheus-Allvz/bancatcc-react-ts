import { afterEach, describe, expect, it, vi } from 'vitest'
import { RegraError } from './erros'
import { periodoService } from './periodoService'
import { salaService } from './salaService'

function fingirApi(respostas: Record<string, unknown>) {
  const chamadas: { metodo: string; caminho: string }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const metodo = init?.method ?? 'GET'
      const caminho = new URL(url).pathname
      chamadas.push({ metodo, caminho })
      return new Response(JSON.stringify(respostas[`${metodo} ${caminho}`] ?? []), { status: 200 })
    }),
  )
  return chamadas
}

afterEach(() => vi.unstubAllGlobals())

describe('salaService.excluir', () => {
  it('bloqueia sala usada por banca e não apaga', async () => {
    const chamadas = fingirApi({ 'GET /bancas': [{ id: 1 }] })
    await expect(salaService.excluir(2)).rejects.toBeInstanceOf(RegraError)
    expect(chamadas.some((c) => c.metodo === 'DELETE')).toBe(false)
  })

  it('sala sem bancas é apagada', async () => {
    const chamadas = fingirApi({})
    await salaService.excluir(2)
    expect(chamadas).toContainEqual({ metodo: 'DELETE', caminho: '/salas/2' })
  })
})

describe('periodoService.excluir', () => {
  it('bloqueia período com TCCs e não apaga', async () => {
    const chamadas = fingirApi({ 'GET /tccs': [{ id: 1 }] })
    await expect(periodoService.excluir(1)).rejects.toBeInstanceOf(RegraError)
    expect(chamadas.some((c) => c.metodo === 'DELETE')).toBe(false)
  })

  it('período sem TCCs é apagado', async () => {
    const chamadas = fingirApi({})
    await periodoService.excluir(1)
    expect(chamadas).toContainEqual({ metodo: 'DELETE', caminho: '/periodos/1' })
  })
})
