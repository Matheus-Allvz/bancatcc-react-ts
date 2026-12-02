import { afterEach, describe, expect, it, vi } from 'vitest'
import { RegraError } from './erros'
import { professorService } from './professorService'

interface Chamada {
  metodo: string
  caminho: string
}

/** Fake de fetch: `respostas` mapeia "METODO /caminho" (sem query) para status e corpo. */
function fingirApi(respostas: Record<string, { status?: number; corpo?: unknown }>) {
  const chamadas: Chamada[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const metodo = init?.method ?? 'GET'
      const caminho = new URL(url).pathname
      chamadas.push({ metodo, caminho })
      const r = respostas[`${metodo} ${caminho}`] ?? { corpo: [] }
      const status = r.status ?? 200
      return new Response(r.corpo === undefined ? '' : JSON.stringify(r.corpo), { status })
    }),
  )
  return chamadas
}

const form = {
  nome: 'Nova Prof',
  email: 'nova@univ.edu.br',
  senha: '123',
  siape: '777',
  titulacao: 'DOUTOR',
  area_atuacao: 'IA',
  externo: false,
  instituicao_origem: '',
}

afterEach(() => vi.unstubAllGlobals())

describe('professorService.cadastrar', () => {
  it('SIAPE duplicado lança RegraError sem gravar nada', async () => {
    const chamadas = fingirApi({ 'GET /professores': { corpo: [{ id: 9, siape: '777' }] } })
    await expect(professorService.cadastrar(form)).rejects.toBeInstanceOf(RegraError)
    expect(chamadas.filter((c) => c.metodo !== 'GET')).toEqual([])
  })

  it('e-mail duplicado lança RegraError sem gravar nada', async () => {
    const chamadas = fingirApi({ 'GET /usuarios': { corpo: [{ id: 5 }] } })
    await expect(professorService.cadastrar(form)).rejects.toBeInstanceOf(RegraError)
    expect(chamadas.filter((c) => c.metodo !== 'GET')).toEqual([])
  })

  it('se o POST do professor falha, o usuário criado é removido', async () => {
    const chamadas = fingirApi({
      'POST /usuarios': { status: 201, corpo: { id: 42 } },
      'POST /professores': { status: 500 },
      'DELETE /usuarios/42': { corpo: {} },
    })
    await expect(professorService.cadastrar(form)).rejects.toThrow()
    expect(chamadas).toContainEqual({ metodo: 'DELETE', caminho: '/usuarios/42' })
  })

  it('formulário inválido não chega à API', async () => {
    const chamadas = fingirApi({})
    await expect(professorService.cadastrar({ ...form, siape: '' })).rejects.toBeInstanceOf(RegraError)
    expect(chamadas).toEqual([])
  })
})

describe('professorService.excluir', () => {
  const professor = { id: 3, usuarioId: 8, siape: '1' }

  it.each([
    ['TCC como orientador', 'GET /tccs'],
    ['membro de banca', 'GET /membrosBanca'],
    ['disponibilidade', 'GET /disponibilidades'],
  ])('bloqueia professor com %s', async (_nome, chave) => {
    const chamadas = fingirApi({
      'GET /professores/3': { corpo: professor },
      [chave]: { corpo: [{ id: 1 }] },
    })
    await expect(professorService.excluir(3)).rejects.toBeInstanceOf(RegraError)
    expect(chamadas.filter((c) => c.metodo === 'DELETE')).toEqual([])
  })

  it('sem vínculos apaga o professor e depois o usuário', async () => {
    const chamadas = fingirApi({ 'GET /professores/3': { corpo: professor } })
    await professorService.excluir(3)
    expect(chamadas.filter((c) => c.metodo === 'DELETE')).toEqual([
      { metodo: 'DELETE', caminho: '/professores/3' },
      { metodo: 'DELETE', caminho: '/usuarios/8' },
    ])
  })
})
