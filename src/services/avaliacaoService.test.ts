import { afterEach, describe, expect, it, vi } from 'vitest'
import { avaliacaoService } from './avaliacaoService'
import { RegraError } from './erros'

const banca = { id: 1, tccId: 9, status: 'CONFIRMADA', data_hora_inicio: '2026-12-10T14:00:00' }
const membros = [
  { id: 10, bancaId: 1, professorId: 1, papel: 'PRESIDENTE' },
  { id: 11, bancaId: 1, professorId: 2, papel: 'AVALIADOR' },
  { id: 12, bancaId: 1, professorId: 3, papel: 'AVALIADOR' },
]
const aval = (membroBancaId: number, nota: number, parecer = 'Bom trabalho.') => ({
  id: membroBancaId,
  membroBancaId,
  nota,
  parecer,
  registrada_em: '2026-12-10T15:00:00',
})

function fingirApi(extra: Record<string, unknown>) {
  const respostas: Record<string, unknown> = {
    'GET /bancas/1': banca,
    'GET /membrosBanca': membros,
    'POST /avaliacoes': { id: 99 },
    ...extra,
  }
  const chamadas: { metodo: string; caminho: string; corpo?: Record<string, unknown> }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      const metodo = init?.method ?? 'GET'
      const caminho = new URL(url).pathname
      const corpo = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined
      chamadas.push({ metodo, caminho, corpo })
      // o POST devolve a avaliação enviada, para a apuração enxergá-la
      const resposta = metodo === 'POST' && caminho === '/avaliacoes' ? { id: 99, ...corpo } : respostas[`${metodo} ${caminho}`] ?? {}
      return new Response(JSON.stringify(resposta), { status: 200 })
    }),
  )
  return chamadas
}

afterEach(() => vi.unstubAllGlobals())

describe('avaliacaoService.registrar', () => {
  it('a última avaliação apura: banca REALIZADA, nota_final e TCC com o resultado', async () => {
    const chamadas = fingirApi({ 'GET /avaliacoes': [aval(10, 9), aval(11, 8)] })
    const apurou = await avaliacaoService.registrar({
      bancaId: 1, professorId: 3, nota: 8.5, parecer: 'Ok', exigeCorrecoes: false,
    })
    expect(apurou).toBe(true)
    const patchBanca = chamadas.find((c) => c.metodo === 'PATCH' && c.caminho === '/bancas/1')
    expect(patchBanca?.corpo).toEqual({ status: 'REALIZADA', nota_final: 8.5, resultado: 'APROVADO' })
    const patchTcc = chamadas.find((c) => c.metodo === 'PATCH' && c.caminho === '/tccs/9')
    expect(patchTcc?.corpo).toEqual({ status: 'APROVADO' })
  })

  it('enquanto falta titular não há nota_final', async () => {
    const chamadas = fingirApi({ 'GET /avaliacoes': [aval(10, 9)] })
    const apurou = await avaliacaoService.registrar({
      bancaId: 1, professorId: 2, nota: 8, parecer: 'Ok', exigeCorrecoes: false,
    })
    expect(apurou).toBe(false)
    expect(chamadas.some((c) => c.metodo === 'PATCH')).toBe(false)
  })

  it('só o presidente informa prazo, e ele é obrigatório se marcou correções', async () => {
    fingirApi({ 'GET /avaliacoes': [] })
    const base = { bancaId: 1, nota: 7, parecer: 'Ok', exigeCorrecoes: true }
    await expect(
      avaliacaoService.registrar({ ...base, professorId: 2, prazoCorrecoes: '2026-12-20' }),
    ).rejects.toBeInstanceOf(RegraError)
    await expect(avaliacaoService.registrar({ ...base, professorId: 1 })).rejects.toBeInstanceOf(RegraError)
  })

  it('segunda avaliação do mesmo membro é recusada', async () => {
    fingirApi({ 'GET /avaliacoes': [aval(11, 8)] })
    await expect(
      avaliacaoService.registrar({ bancaId: 1, professorId: 2, nota: 8, parecer: 'Ok', exigeCorrecoes: false }),
    ).rejects.toBeInstanceOf(RegraError)
  })

  it('correção pedida só pelo suplente não obriga o presidente a informar prazo', async () => {
    const suplente = { id: 13, bancaId: 1, professorId: 4, papel: 'SUPLENTE' }
    const chamadas = fingirApi({
      'GET /membrosBanca': [...membros, suplente],
      'GET /avaliacoes': [aval(13, 7, '[CORREÇÕES] ajustar')],
    })
    await avaliacaoService.registrar({ bancaId: 1, professorId: 1, nota: 8, parecer: 'Ok', exigeCorrecoes: false })
    expect(chamadas.some((c) => c.metodo === 'POST' && c.caminho === '/avaliacoes')).toBe(true)
  })

  it('APROVADO_COM_RESSALVAS sem prazo realiza a banca; o presidente informa o prazo depois', async () => {
    // presidente avaliou antes, sem correções; o avaliador marca correções por último
    const chamadas = fingirApi({ 'GET /avaliacoes': [aval(10, 9), aval(11, 8)] })
    await avaliacaoService.registrar({
      bancaId: 1, professorId: 3, nota: 8, parecer: 'Ajustes', exigeCorrecoes: true,
    })
    const patchBanca = chamadas.find((c) => c.metodo === 'PATCH' && c.caminho === '/bancas/1')
    expect(patchBanca?.corpo).toMatchObject({ status: 'REALIZADA', resultado: 'APROVADO_COM_RESSALVAS' })
    vi.unstubAllGlobals()

    const depois = fingirApi({
      'GET /bancas/1': { ...banca, status: 'REALIZADA', resultado: 'APROVADO_COM_RESSALVAS' },
    })
    await expect(avaliacaoService.definirPrazoCorrecoes(1, '2026-12-30', 2)).rejects.toBeInstanceOf(RegraError)
    await avaliacaoService.definirPrazoCorrecoes(1, '2026-12-30', 1)
    expect(depois.find((c) => c.metodo === 'PATCH')?.corpo).toEqual({ prazo_correcoes: '2026-12-30' })
  })
})
