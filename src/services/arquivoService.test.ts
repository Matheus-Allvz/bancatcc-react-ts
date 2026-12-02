import { afterEach, describe, expect, it, vi } from 'vitest'
import { arquivoService } from './arquivoService'
import { RegraError } from './erros'

function fingirApi(respostas: Record<string, unknown>) {
  const chamadas: { metodo: string; caminho: string; corpo?: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const metodo = init?.method ?? 'GET'
      const caminho = new URL(url).pathname
      chamadas.push({ metodo, caminho, corpo: init?.body ? JSON.parse(String(init.body)) : undefined })
      return new Response(JSON.stringify(respostas[`${metodo} ${caminho}`] ?? {}), { status: 200 })
    }),
  )
  return chamadas
}

afterEach(() => vi.unstubAllGlobals())

describe('arquivoService.registrarVersao', () => {
  it('arquivo inválido não gera POST', async () => {
    const chamadas = fingirApi({})
    const pdfGrande = { name: 'a.pdf', type: 'application/pdf', size: 20 * 1024 * 1024 + 1 }
    await expect(arquivoService.registrarVersao(1, 'PRE_BANCA', pdfGrande, 1)).rejects.toBeInstanceOf(RegraError)
    expect(chamadas).toEqual([])
  })

  it('nova versão é a próxima e nasce PENDENTE', async () => {
    const chamadas = fingirApi({ 'GET /arquivos': [{ versao: 1 }, { versao: 2 }] })
    await arquivoService.registrarVersao(5, 'PRE_BANCA', { name: 'x.pdf', type: 'application/pdf', size: 10 }, 7)
    const post = chamadas.find((c) => c.metodo === 'POST')
    expect(post?.corpo).toMatchObject({ tccId: 5, versao: 3, status: 'PENDENTE', enviadoPorId: 7 })
  })
})

describe('arquivoService.decidir', () => {
  const arquivo = { id: 1, tccId: 2, tipo: 'PRE_BANCA' }

  it('professor que não é orientador é recusado', async () => {
    const chamadas = fingirApi({
      'GET /arquivos/1': arquivo,
      'GET /tccs/2': { id: 2, orientadorId: 1, status: 'EM_ANDAMENTO' },
    })
    await expect(arquivoService.decidir(1, true, '', 99)).rejects.toBeInstanceOf(RegraError)
    expect(chamadas.filter((c) => c.metodo === 'PATCH')).toEqual([])
  })

  it('aprovar PRE_BANCA de TCC EM_ANDAMENTO deixa o TCC APTO_BANCA', async () => {
    const chamadas = fingirApi({
      'GET /arquivos/1': arquivo,
      'GET /tccs/2': { id: 2, orientadorId: 1, status: 'EM_ANDAMENTO' },
    })
    await arquivoService.decidir(1, true, 'ok', 1)
    expect(chamadas.find((c) => c.caminho === '/tccs/2' && c.metodo === 'PATCH')?.corpo).toEqual({ status: 'APTO_BANCA' })
  })

  it('rejeitar não muda o TCC', async () => {
    const chamadas = fingirApi({
      'GET /arquivos/1': arquivo,
      'GET /tccs/2': { id: 2, orientadorId: 1, status: 'EM_ANDAMENTO' },
    })
    await arquivoService.decidir(1, false, 'refazer', 1)
    expect(chamadas.some((c) => c.caminho === '/tccs/2' && c.metodo === 'PATCH')).toBe(false)
  })
})
