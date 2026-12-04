import type { Avaliacao, Banca, MembroBanca, Tcc } from '../models'
import {
  apurarBanca,
  exigeCorrecoes,
  montarParecer,
  statusTccPorResultado,
} from '../models/regras/resultado'
import { validarNota } from '../models/regras/validacoes'
import { agoraIsoLocal } from '../models/regras/data'
import { api } from './api'
import { RegraError } from './erros'
import { notificacaoService } from './notificacaoService'

export interface FormAvaliacao {
  bancaId: number
  /** professor logado */
  professorId: number
  nota: number
  parecer: string
  exigeCorrecoes: boolean
  /** AAAA-MM-DD; só o presidente informa */
  prazoCorrecoes?: string
}

/** Data (AAAA-MM-DD) de uma data/hora ISO local. */
function diaDaBanca(banca: Banca): string {
  return banca.data_hora_inicio.slice(0, 10)
}

async function buscarAvaliacoes(membros: MembroBanca[]): Promise<Avaliacao[]> {
  if (membros.length === 0) return []
  return api.get<Avaliacao[]>('/avaliacoes', { membroBancaId: membros.map((m) => m.id) })
}

export const avaliacaoService = {
  listarPorBanca: async (bancaId: number): Promise<Avaliacao[]> => {
    const membros = await api.get<MembroBanca[]>('/membrosBanca', { bancaId })
    return buscarAvaliacoes(membros)
  },

  /**
   * Registra a avaliação do professor logado. Quando os 3 titulares já avaliaram,
   * apura: banca REALIZADA com nota_final e resultado, e o TCC recebe o resultado.
   * Devolve true se a banca foi apurada.
   */
  async registrar(form: FormAvaliacao): Promise<boolean> {
    const erroNota = validarNota(form.nota)
    if (erroNota) throw new RegraError(erroNota)
    if (form.parecer.trim() === '') throw new RegraError('Informe o parecer.')

    const banca = await api.get<Banca>(`/bancas/${form.bancaId}`)
    if (banca.status !== 'CONFIRMADA') throw new RegraError('A banca precisa estar confirmada para receber avaliações.')

    const membros = await api.get<MembroBanca[]>('/membrosBanca', { bancaId: banca.id })
    const membro = membros.find((m) => m.professorId === form.professorId)
    if (!membro) throw new RegraError('Você não é membro desta banca.')

    const anteriores = await buscarAvaliacoes(membros)
    if (anteriores.some((a) => a.membroBancaId === membro.id)) {
      throw new RegraError('Você já registrou a sua avaliação desta banca.')
    }

    // Prazo de correções: só o presidente informa.
    const prazo = form.prazoCorrecoes?.trim() ?? ''
    const presidente = membro.papel === 'PRESIDENTE'
    if (prazo !== '' && !presidente) throw new RegraError('Só o presidente da banca informa o prazo de correções.')
    if (prazo !== '' && prazo < diaDaBanca(banca)) {
      throw new RegraError('O prazo de correções não pode ser anterior à data da banca.')
    }
    if (presidente && prazo === '') {
      // Só avaliações de titulares contam (o suplente é ignorado, como na apuração).
      const titulares = membros.filter((m) => m.papel !== 'SUPLENTE').map((m) => m.id)
      const outroExigiu = anteriores.some((a) => titulares.includes(a.membroBancaId) && exigeCorrecoes(a.parecer))
      if (form.exigeCorrecoes || outroExigiu) {
        throw new RegraError('Informe o prazo de correções.')
      }
    }

    const nova = await api.post<Avaliacao>('/avaliacoes', {
      membroBancaId: membro.id,
      nota: form.nota,
      parecer: montarParecer(form.parecer, form.exigeCorrecoes),
      registrada_em: agoraIsoLocal(),
    })
    if (prazo !== '') await api.patch<Banca>(`/bancas/${banca.id}`, { prazo_correcoes: prazo })

    const apuracao = apurarBanca(membros, [...anteriores, nova])
    if (!apuracao) return false

    await api.patch<Banca>(`/bancas/${banca.id}`, {
      status: 'REALIZADA',
      nota_final: apuracao.notaFinal,
      resultado: apuracao.resultado,
    })
    const tcc = await api.patch<Tcc>(`/tccs/${banca.tccId}`, { status: statusTccPorResultado(apuracao.resultado) })

    // Notificação é um extra: se falhar, a apuração já foi gravada.
    try {
      await notificacaoService.notificarResultado(banca, tcc, membros, apuracao.notaFinal, apuracao.resultado)
    } catch {
      // ignora
    }
    return true
  },

  /** O presidente informa o prazo depois, se a banca ficou APROVADO_COM_RESSALVAS sem prazo. */
  async definirPrazoCorrecoes(bancaId: number, data: string, professorId: number): Promise<Banca> {
    const banca = await api.get<Banca>(`/bancas/${bancaId}`)
    if (banca.status !== 'REALIZADA' || banca.resultado !== 'APROVADO_COM_RESSALVAS') {
      throw new RegraError('O prazo só pode ser definido em banca realizada aprovada com ressalvas.')
    }

    const membros = await api.get<MembroBanca[]>('/membrosBanca', { bancaId })
    const presidente = membros.find((m) => m.papel === 'PRESIDENTE')
    if (!presidente || presidente.professorId !== professorId) {
      throw new RegraError('Só o presidente da banca pode definir o prazo de correções.')
    }

    if (data.trim() === '') throw new RegraError('Informe o prazo de correções.')
    if (data < diaDaBanca(banca)) throw new RegraError('O prazo de correções não pode ser anterior à data da banca.')

    return api.patch<Banca>(`/bancas/${bancaId}`, { prazo_correcoes: data })
  },
}
