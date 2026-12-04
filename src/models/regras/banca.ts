import type { Banca, ModalidadeBanca } from '../Banca'
import type { NovoMembroBanca } from '../MembroBanca'
import type { PeriodoLetivo } from '../PeriodoLetivo'
import type { Tcc } from '../Tcc'
import type { Erros } from './validacoes'

/** Constantes de política da banca (fonte única). */
export const NUM_AVALIADORES = 2
export const MAX_SUPLENTES = 1
export const DURACAO_PADRAO_MINUTOS = 60

/** Bancas que ocupam o TCC: impedem uma segunda banca ativa. */
const STATUS_BANCA_ATIVA: readonly Banca['status'][] = ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA']

const OBRIGATORIO = 'Campo obrigatório.'
const FORMATO_DATA_HORA = /^(\d{4}-\d{2}-\d{2})T\d{2}:\d{2}(:\d{2})?$/

export type ResultadoPodeSolicitar = { ok: true } | { ok: false; mensagem: string }

/** Só TCC APTO_BANCA e sem banca ativa (SOLICITADA, CONFIRMADA ou REAGENDADA) pode solicitar. */
export function podeSolicitarBanca(
  tcc: Pick<Tcc, 'status'>,
  bancasDoTcc: readonly Pick<Banca, 'status'>[],
): ResultadoPodeSolicitar {
  if (tcc.status !== 'APTO_BANCA') {
    return {
      ok: false,
      mensagem: 'Só é possível solicitar banca para um TCC apto (com o pré-banca aprovado pelo orientador).',
    }
  }
  if (bancasDoTcc.some((b) => STATUS_BANCA_ATIVA.includes(b.status))) {
    return { ok: false, mensagem: 'Este TCC já tem uma banca ativa. Cancele-a antes de solicitar outra.' }
  }
  return { ok: true }
}

/** Dados do formulário de solicitação (o presidente é sempre o orientador do TCC). */
export interface FormSolicitacaoBanca {
  /** Se informado, precisa ser o orientador do TCC. */
  presidenteId?: number | null
  avaliadoresIds: number[]
  suplenteId?: number | null
  /** Hora local `AAAA-MM-DDTHH:mm[:ss]` (nunca `new Date('AAAA-MM-DD')`, D-16). */
  data_hora_inicio: string
  duracao_minutos: number
  modalidade: ModalidadeBanca | ''
  salaId: number | null
  link_remoto: string
}

function vazio(valor: string | null | undefined): boolean {
  return valor === undefined || valor === null || valor.trim() === ''
}

/** REMOTA não usa sala: devolve undefined (a chave salaId é omitida, nunca gravada como null). */
export function salaIdParaModalidade(modalidade: ModalidadeBanca, salaId: number | null): number | undefined {
  return modalidade === 'REMOTA' || salaId === null ? undefined : salaId
}

/** Valida a solicitação; objeto vazio = válido. Datas por comparação de texto. */
export function validarSolicitacaoBanca(
  form: FormSolicitacaoBanca,
  tcc: Pick<Tcc, 'orientadorId'>,
  periodo: Pick<PeriodoLetivo, 'inicio_agendamento' | 'fim_agendamento'>,
): Erros<FormSolicitacaoBanca> {
  const erros: Erros<FormSolicitacaoBanca> = {}
  const orientador = tcc.orientadorId

  // Presidente: sempre o orientador.
  if (form.presidenteId !== undefined && form.presidenteId !== null && form.presidenteId !== orientador) {
    erros.presidenteId = 'O presidente da banca deve ser o orientador do TCC.'
  }

  // Avaliadores: exatamente 2, distintos entre si, nenhum é o orientador.
  const avaliadores = form.avaliadoresIds
  if (avaliadores.length !== NUM_AVALIADORES) {
    erros.avaliadoresIds = `Selecione exatamente ${NUM_AVALIADORES} avaliadores.`
  } else if (new Set(avaliadores).size !== avaliadores.length) {
    erros.avaliadoresIds = 'Os avaliadores devem ser professores diferentes.'
  } else if (avaliadores.includes(orientador)) {
    erros.avaliadoresIds = 'O orientador já é o presidente e não pode ser avaliador.'
  }

  // Suplente: 0 ou 1; diferente do orientador e dos avaliadores.
  const suplente = form.suplenteId
  if (suplente !== undefined && suplente !== null) {
    if (suplente === orientador || avaliadores.includes(suplente)) {
      erros.suplenteId = 'O mesmo professor não pode ocupar dois papéis na banca.'
    }
  }

  // Modalidade, sala e link.
  const { modalidade } = form
  if (!modalidade) {
    erros.modalidade = OBRIGATORIO
  } else {
    if ((modalidade === 'PRESENCIAL' || modalidade === 'HIBRIDA') && form.salaId === null) {
      erros.salaId = 'Escolha uma sala.'
    }
    if ((modalidade === 'REMOTA' || modalidade === 'HIBRIDA') && vazio(form.link_remoto)) {
      erros.link_remoto = 'Informe o link da reunião.'
    }
  }

  // Data/hora dentro da janela do período (fim inclusivo até 23:59:59).
  const partes = FORMATO_DATA_HORA.exec(form.data_hora_inicio ?? '')
  if (vazio(form.data_hora_inicio)) {
    erros.data_hora_inicio = OBRIGATORIO
  } else if (!partes) {
    erros.data_hora_inicio = 'Informe data e hora válidas.'
  } else {
    const dia = partes[1]
    if (dia < periodo.inicio_agendamento || dia > periodo.fim_agendamento) {
      erros.data_hora_inicio = 'A data está fora da janela de agendamento do período letivo.'
    }
  }

  // Duração.
  if (!Number.isFinite(form.duracao_minutos) || form.duracao_minutos <= 0) {
    erros.duracao_minutos = 'A duração deve ser maior que zero.'
  }

  return erros
}

/**
 * Lista final de membros (sem id/bancaId): o orientador do TCC como PRESIDENTE
 * (automático), os avaliadores e o suplente opcional, todos com convite PENDENTE.
 */
export function montarMembrosBanca(
  tcc: Pick<Tcc, 'orientadorId'>,
  form: Pick<FormSolicitacaoBanca, 'avaliadoresIds' | 'suplenteId'>,
): Omit<NovoMembroBanca, 'bancaId'>[] {
  const membros: Omit<NovoMembroBanca, 'bancaId'>[] = [
    { professorId: tcc.orientadorId, papel: 'PRESIDENTE', status_convite: 'PENDENTE' },
    ...form.avaliadoresIds.map((professorId) => ({
      professorId,
      papel: 'AVALIADOR' as const,
      status_convite: 'PENDENTE' as const,
    })),
  ]
  if (form.suplenteId !== undefined && form.suplenteId !== null) {
    membros.push({ professorId: form.suplenteId, papel: 'SUPLENTE', status_convite: 'PENDENTE' })
  }
  return membros
}
