import type { ArquivoTcc, Banca, MembroBanca, PerfilUsuario, PeriodoLetivo, Tcc } from '../models'
import {
  montarMembrosBanca,
  podeSolicitarBanca,
  salaIdParaModalidade,
  validarSolicitacaoBanca,
  type FormSolicitacaoBanca,
} from '../models/regras/banca'
import { verificarConflitoSala } from '../models/regras/conflito'
import { agoraIsoLocal } from '../models/regras/data'
import { api, type Query } from './api'
import { RegraError } from './erros'
import { notificacaoService } from './notificacaoService'

/** Status em que a banca ainda pode ser confirmada, reagendada ou cancelada. */
const STATUS_ABERTOS = ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA']

function exigirCoordenador(perfil: PerfilUsuario) {
  if (perfil !== 'COORDENADOR') throw new RegraError('Só o coordenador pode executar esta ação.')
}

/** Se o TCC estava AGENDADO, volta a APTO_BANCA (permite nova solicitação ou confirmação). */
async function liberarTcc(tccId: number) {
  const tcc = await api.get<Tcc>(`/tccs/${tccId}`)
  if (tcc.status === 'AGENDADO') await api.patch<Tcc>(`/tccs/${tccId}`, { status: 'APTO_BANCA' })
}

/** Avisa o aluno e os membros da banca (extra: se falhar, a ação já foi gravada e segue valendo). */
async function avisarAgendamento(banca: Banca, acao: 'confirmada' | 'reagendada' | 'cancelada') {
  try {
    const [tcc, membros] = await Promise.all([
      api.get<Tcc>(`/tccs/${banca.tccId}`),
      api.get<MembroBanca[]>('/membrosBanca', { bancaId: banca.id }),
    ])
    await notificacaoService.notificarAgendamento(banca, tcc, membros, acao)
  } catch {
    // ignora
  }
}

export const bancaService = {
  listar(filtros?: Query): Promise<Banca[]> {
    return api.get<Banca[]>('/bancas', filtros)
  },

  buscarPorId(id: number): Promise<Banca> {
    return api.get<Banca>(`/bancas/${id}`)
  },

  /** O aluno dono do TCC solicita a banca. Nada é gravado se alguma regra falhar. */
  async solicitar(form: FormSolicitacaoBanca, tcc: Tcc, alunoId: number): Promise<Banca> {
    if (tcc.alunoId !== alunoId) throw new RegraError('Este TCC não pertence ao aluno logado.')

    // Só TCC apto e sem banca ativa.
    const bancasDoTcc = await api.get<Banca[]>('/bancas', { tccId: tcc.id })
    const pode = podeSolicitarBanca(tcc, bancasDoTcc)
    if (!pode.ok) throw new RegraError(pode.mensagem)

    // Campos do formulário (composição, modalidade, data na janela do período).
    const periodo = await api.get<PeriodoLetivo>(`/periodos/${tcc.periodoId}`)
    const erros = validarSolicitacaoBanca(form, tcc, periodo)
    const primeiroErro = Object.values(erros)[0]
    if (primeiroErro) throw new RegraError(primeiroErro)

    // Conflito de sala com outras bancas.
    const salaId = form.modalidade === '' ? null : salaIdParaModalidade(form.modalidade, form.salaId)
    const todas = await api.get<Banca[]>('/bancas')
    const conflito = verificarConflitoSala(
      { salaId, data_hora_inicio: form.data_hora_inicio, duracao_minutos: form.duracao_minutos },
      todas,
    )
    if (conflito) {
      throw new RegraError('A sala já está ocupada nesse horário por outra banca. Escolha outro horário ou sala.')
    }

    // Arquivo avaliado: a última PRE_BANCA aprovada pelo orientador.
    const arquivos = await api.get<ArquivoTcc[]>('/arquivos', { tccId: tcc.id })
    const aprovados = arquivos.filter((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR')
    if (aprovados.length === 0) throw new RegraError('O TCC não tem um pré-banca aprovado pelo orientador.')
    const arquivoAvaliado = aprovados.reduce((maior, a) => (a.versao > maior.versao ? a : maior))

    // Grava a banca e depois os membros (convite PENDENTE).
    const banca = await api.post<Banca>('/bancas', {
      tccId: tcc.id,
      salaId,
      arquivoAvaliadoId: arquivoAvaliado.id,
      data_hora_inicio: form.data_hora_inicio,
      duracao_minutos: form.duracao_minutos,
      modalidade: form.modalidade,
      link_remoto: form.modalidade === 'PRESENCIAL' ? null : form.link_remoto.trim(),
      status: 'SOLICITADA',
      criado_em: agoraIsoLocal(),
    })
    const membros: MembroBanca[] = []
    for (const membro of montarMembrosBanca(tcc, form)) {
      membros.push(await api.post<MembroBanca>('/membrosBanca', { ...membro, bancaId: banca.id }))
    }

    // Notificação é um extra: se falhar, a banca já foi criada e segue valendo.
    try {
      await notificacaoService.notificarConvites(banca, tcc.titulo, membros)
    } catch {
      // ignora
    }
    return banca
  },

  /** Coordenador confirma banca SOLICITADA ou REAGENDADA; o TCC fica AGENDADO. */
  async confirmar(id: number, perfil: PerfilUsuario): Promise<Banca> {
    exigirCoordenador(perfil)
    const banca = await api.get<Banca>(`/bancas/${id}`)
    if (banca.status !== 'SOLICITADA' && banca.status !== 'REAGENDADA') {
      throw new RegraError('Só é possível confirmar uma banca solicitada ou reagendada.')
    }
    const atualizada = await api.patch<Banca>(`/bancas/${id}`, { status: 'CONFIRMADA' })
    await api.patch<Tcc>(`/tccs/${banca.tccId}`, { status: 'AGENDADO' })
    await avisarAgendamento(atualizada, 'confirmada')
    return atualizada
  },

  /** Coordenador muda data e/ou sala na mesma banca, que passa a REAGENDADA. */
  async reagendar(id: number, perfil: PerfilUsuario, novaDataHora: string, novaSalaId?: number | null): Promise<Banca> {
    exigirCoordenador(perfil)
    const banca = await api.get<Banca>(`/bancas/${id}`)
    if (!STATUS_ABERTOS.includes(banca.status)) {
      throw new RegraError('Só é possível reagendar uma banca solicitada, confirmada ou reagendada.')
    }

    // A nova data precisa estar na janela de agendamento do período do TCC (como na solicitação).
    const tcc = await api.get<Tcc>(`/tccs/${banca.tccId}`)
    const periodo = await api.get<PeriodoLetivo>(`/periodos/${tcc.periodoId}`)
    const dia = novaDataHora.slice(0, 10)
    if (dia < periodo.inicio_agendamento || dia > periodo.fim_agendamento) {
      throw new RegraError('A data está fora da janela de agendamento do período letivo.')
    }

    // Banca remota não usa sala: a sala atual é mantida, qualquer sala informada é ignorada.
    const salaId = banca.modalidade === 'REMOTA' || novaSalaId === undefined ? banca.salaId : novaSalaId
    const todas = await api.get<Banca[]>('/bancas')
    const conflito = verificarConflitoSala(
      { salaId, data_hora_inicio: novaDataHora, duracao_minutos: banca.duracao_minutos },
      todas,
      banca.id, // ignora a própria banca
    )
    if (conflito) {
      throw new RegraError('A sala já está ocupada nesse horário por outra banca. Escolha outro horário ou sala.')
    }

    const atualizada = await api.patch<Banca>(`/bancas/${id}`, {
      data_hora_inicio: novaDataHora,
      salaId,
      status: 'REAGENDADA',
    })
    await liberarTcc(banca.tccId)
    await avisarAgendamento(atualizada, 'reagendada')
    return atualizada
  },

  /** Coordenador cancela banca SOLICITADA, CONFIRMADA ou REAGENDADA. */
  async cancelar(id: number, perfil: PerfilUsuario): Promise<Banca> {
    exigirCoordenador(perfil)
    const banca = await api.get<Banca>(`/bancas/${id}`)
    if (!STATUS_ABERTOS.includes(banca.status)) {
      throw new RegraError('Só é possível cancelar uma banca solicitada, confirmada ou reagendada.')
    }
    const atualizada = await api.patch<Banca>(`/bancas/${id}`, { status: 'CANCELADA' })
    await liberarTcc(banca.tccId)
    await avisarAgendamento(atualizada, 'cancelada')
    return atualizada
  },
}
