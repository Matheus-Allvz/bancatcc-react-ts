import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Tcc } from '../models'
import type { FormSolicitacaoBanca } from '../models/regras/banca'
import { bancaService } from './bancaService'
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

const tcc: Tcc = {
  id: 1, alunoId: 5, orientadorId: 10, periodoId: 1, titulo: 't', resumo: 'r', palavras_chave: 'k',
  status: 'APTO_BANCA', criado_em: '2026-08-01T09:00:00',
}
const form: FormSolicitacaoBanca = {
  avaliadoresIds: [20, 30], suplenteId: null, data_hora_inicio: '2026-12-10T14:00', duracao_minutos: 60,
  modalidade: 'PRESENCIAL', salaId: 1, link_remoto: '',
}
const periodo = { id: 1, inicio_agendamento: '2026-11-01', fim_agendamento: '2027-12-31' }
const outraBanca = { id: 9, tccId: 2, salaId: 1, data_hora_inicio: '2026-12-10T14:30:00', duracao_minutos: 60, status: 'CONFIRMADA' }

describe('bancaService.solicitar', () => {
  it('conflito de sala não grava nada', async () => {
    const chamadas = fingirApi({ 'GET /periodos/1': periodo, 'GET /bancas': [outraBanca] })
    await expect(bancaService.solicitar(form, tcc, 5)).rejects.toBeInstanceOf(RegraError)
    expect(chamadas.filter((c) => c.metodo === 'POST')).toEqual([])
  })

  it('cria banca SOLICITADA com o arquivo avaliado e os membros PENDENTE', async () => {
    const chamadas = fingirApi({
      'GET /periodos/1': periodo,
      'GET /bancas': [],
      'GET /arquivos': [
        { id: 1, tipo: 'PRE_BANCA', status: 'APROVADO_ORIENTADOR', versao: 1 },
        { id: 2, tipo: 'PRE_BANCA', status: 'APROVADO_ORIENTADOR', versao: 2 },
        { id: 3, tipo: 'PRE_BANCA', status: 'PENDENTE', versao: 3 },
      ],
      'POST /bancas': { id: 7 },
    })
    await bancaService.solicitar(form, tcc, 5)
    const posts = chamadas.filter((c) => c.metodo === 'POST')
    expect(posts[0].corpo).toMatchObject({ status: 'SOLICITADA', arquivoAvaliadoId: 2 })
    const membros = posts.filter((c) => c.caminho === '/membrosBanca').map((c) => c.corpo)
    expect(membros).toHaveLength(3)
    expect(membros[0]).toMatchObject({ bancaId: 7, professorId: 10, papel: 'PRESIDENTE', status_convite: 'PENDENTE' })
  })

  it('banca REMOTA é gravada sem a chave salaId (nunca null)', async () => {
    const chamadas = fingirApi({
      'GET /periodos/1': periodo,
      'GET /bancas': [],
      'GET /arquivos': [{ id: 1, tipo: 'PRE_BANCA', status: 'APROVADO_ORIENTADOR', versao: 1 }],
      'POST /bancas': { id: 7 },
    })
    const remota: FormSolicitacaoBanca = { ...form, modalidade: 'REMOTA', salaId: null, link_remoto: 'https://x.y' }
    await bancaService.solicitar(remota, tcc, 5)
    const corpo = chamadas.find((c) => c.metodo === 'POST' && c.caminho === '/bancas')?.corpo
    expect(corpo).not.toHaveProperty('salaId')
  })

  it('recusa se o TCC já tem banca ativa', async () => {
    fingirApi({ 'GET /bancas': [{ id: 3, status: 'SOLICITADA' }] })
    await expect(bancaService.solicitar(form, tcc, 5)).rejects.toBeInstanceOf(RegraError)
  })
})

describe('bancaService.confirmar / reagendar / cancelar', () => {
  const banca = { id: 4, tccId: 1, salaId: 1, data_hora_inicio: '2026-12-10T14:00:00', duracao_minutos: 60, status: 'CONFIRMADA' }

  it('quem não é coordenador é recusado', async () => {
    const chamadas = fingirApi({ 'GET /bancas/4': banca })
    await expect(bancaService.confirmar(4, 'ALUNO')).rejects.toBeInstanceOf(RegraError)
    await expect(bancaService.cancelar(4, 'PROFESSOR')).rejects.toBeInstanceOf(RegraError)
    expect(chamadas).toEqual([])
  })

  it('confirmar muda a banca para CONFIRMADA e o TCC para AGENDADO', async () => {
    const chamadas = fingirApi({ 'GET /bancas/4': { ...banca, status: 'SOLICITADA' } })
    await bancaService.confirmar(4, 'COORDENADOR')
    expect(chamadas.find((c) => c.caminho === '/bancas/4' && c.metodo === 'PATCH')?.corpo).toEqual({ status: 'CONFIRMADA' })
    expect(chamadas.find((c) => c.caminho === '/tccs/1' && c.metodo === 'PATCH')?.corpo).toEqual({ status: 'AGENDADO' })
  })

  it('reagendar ignora a própria banca e devolve o TCC AGENDADO a APTO_BANCA', async () => {
    const chamadas = fingirApi({
      'GET /bancas/4': banca,
      'GET /bancas': [banca],
      'GET /tccs/1': { id: 1, status: 'AGENDADO' },
    })
    await bancaService.reagendar(4, 'COORDENADOR', '2026-12-10T14:30')
    expect(chamadas.find((c) => c.caminho === '/bancas/4' && c.metodo === 'PATCH')?.corpo).toMatchObject({
      status: 'REAGENDADA',
      salaId: 1,
    })
    expect(chamadas.find((c) => c.caminho === '/tccs/1' && c.metodo === 'PATCH')?.corpo).toEqual({ status: 'APTO_BANCA' })
  })

  it('reagendar para fora da janela do período é recusado e não grava', async () => {
    const chamadas = fingirApi({
      'GET /bancas/4': banca,
      'GET /tccs/1': { id: 1, periodoId: 1, status: 'AGENDADO' },
      'GET /periodos/1': periodo,
    })
    await expect(bancaService.reagendar(4, 'COORDENADOR', '2028-05-01T10:00')).rejects.toBeInstanceOf(RegraError)
    expect(chamadas.some((c) => c.metodo === 'PATCH')).toBe(false)
  })

  it('reagendar banca REMOTA não aceita sala', async () => {
    const remota = { ...banca, modalidade: 'REMOTA', salaId: undefined }
    const chamadas = fingirApi({
      'GET /bancas/4': remota,
      'GET /bancas': [remota],
      'GET /tccs/1': { id: 1, periodoId: 1, status: 'AGENDADO' },
      'GET /periodos/1': periodo,
    })
    await bancaService.reagendar(4, 'COORDENADOR', '2026-12-11T10:00', 3)
    const corpo = chamadas.find((c) => c.caminho === '/bancas/4' && c.metodo === 'PATCH')?.corpo
    expect(corpo).not.toHaveProperty('salaId')
  })

  it('confirmar cria notificação AGENDAMENTO para o aluno e para os membros', async () => {
    const chamadas = fingirApi({
      'GET /bancas/4': { ...banca, status: 'SOLICITADA' },
      'PATCH /bancas/4': { ...banca, status: 'CONFIRMADA' },
      'GET /tccs/1': { id: 1, alunoId: 5, titulo: 'Meu TCC' },
      'GET /membrosBanca': [{ id: 1, professorId: 10 }, { id: 2, professorId: 20 }],
      'GET /alunos/5': { id: 5, usuarioId: 50 },
      'GET /professores/10': { id: 10, usuarioId: 100 },
      'GET /professores/20': { id: 20, usuarioId: 200 },
    })
    await bancaService.confirmar(4, 'COORDENADOR')
    const avisos = chamadas.filter((c) => c.metodo === 'POST' && c.caminho === '/notificacoes').map((c) => c.corpo)
    expect(avisos).toHaveLength(3)
    expect(avisos.map((a) => (a as { usuarioId: number }).usuarioId)).toEqual([50, 100, 200])
    expect(avisos[0]).toMatchObject({ tipo: 'AGENDAMENTO', bancaId: 4, lida: false })
  })

  it('cancelar banca REALIZADA é recusado', async () => {
    fingirApi({ 'GET /bancas/4': { ...banca, status: 'REALIZADA' } })
    await expect(bancaService.cancelar(4, 'COORDENADOR')).rejects.toBeInstanceOf(RegraError)
  })
})
