import type { Aluno, Banca, MembroBanca, Notificacao, Professor, ResultadoBanca, Tcc, TipoNotificacao } from '../models'
import { agoraIsoLocal } from '../models/regras/data'
import { api } from './api'

/** Evento do navegador que avisa o contador da Navbar para recontar. */
export const EVENTO_NOTIFICACOES = 'bancatcc:notificacoes'

const ROTULO_RESULTADO: Record<ResultadoBanca, string> = {
  APROVADO: 'Aprovado',
  APROVADO_COM_RESSALVAS: 'Aprovado com ressalvas',
  REPROVADO: 'Reprovado',
}

function avisarMudanca() {
  window.dispatchEvent(new Event(EVENTO_NOTIFICACOES))
}

async function criar(usuarioId: number, bancaId: number, tipo: TipoNotificacao, mensagem: string) {
  await api.post<Notificacao>('/notificacoes', {
    usuarioId,
    bancaId,
    tipo,
    mensagem,
    lida: false,
    enviada_em: agoraIsoLocal(),
  })
}

async function usuarioDoProfessor(professorId: number): Promise<number> {
  return (await api.get<Professor>(`/professores/${professorId}`)).usuarioId
}

/** "2026-11-01T10:30:00" → "01/11/2026 10:30" (sem criar Date, para não mudar o fuso). */
function formatarDataHora(iso: string): string {
  const [data, hora = ''] = iso.split('T')
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano} ${hora.slice(0, 5)}`.trim()
}

/** Uma notificação para o aluno do TCC e uma para cada membro da banca. */
async function avisarAlunoEMembros(
  banca: Banca,
  tcc: Tcc,
  membros: MembroBanca[],
  tipo: TipoNotificacao,
  mensagem: string,
) {
  const aluno = await api.get<Aluno>(`/alunos/${tcc.alunoId}`)
  await criar(aluno.usuarioId, banca.id, tipo, mensagem)
  for (const membro of membros) {
    await criar(await usuarioDoProfessor(membro.professorId), banca.id, tipo, mensagem)
  }
}

export const notificacaoService = {
  /** Notificações do usuário, da mais nova para a mais antiga. */
  async listar(usuarioId: number): Promise<Notificacao[]> {
    const lista = await api.get<Notificacao[]>('/notificacoes', { usuarioId })
    return [...lista].sort((a, b) => b.enviada_em.localeCompare(a.enviada_em))
  },

  async contarNaoLidas(usuarioId: number): Promise<number> {
    const lista = await api.get<Notificacao[]>('/notificacoes', { usuarioId, lida: false })
    return lista.length
  },

  async marcarComoLida(id: number): Promise<void> {
    await api.patch<Notificacao>(`/notificacoes/${id}`, { lida: true })
    avisarMudanca()
  },

  async marcarTodasComoLidas(usuarioId: number): Promise<void> {
    const naoLidas = await api.get<Notificacao[]>('/notificacoes', { usuarioId, lida: false })
    for (const n of naoLidas) await api.patch<Notificacao>(`/notificacoes/${n.id}`, { lida: true })
    avisarMudanca()
  },

  /** CONVITE: cada membro da banca recém-solicitada é avisado. */
  async notificarConvites(banca: Banca, tituloTcc: string, membros: MembroBanca[]): Promise<void> {
    for (const membro of membros) {
      const usuarioId = await usuarioDoProfessor(membro.professorId)
      await criar(usuarioId, banca.id, 'CONVITE', `Você foi convidado(a) para a banca do TCC "${tituloTcc}".`)
    }
  },

  /** RESULTADO: o aluno e os membros da banca recebem a nota final e o resultado. */
  async notificarResultado(
    banca: Banca,
    tcc: Tcc,
    membros: MembroBanca[],
    notaFinal: number,
    resultado: ResultadoBanca,
  ): Promise<void> {
    const mensagem = `A banca do TCC "${tcc.titulo}" foi realizada: nota final ${notaFinal
      .toFixed(2)
      .replace('.', ',')} — ${ROTULO_RESULTADO[resultado]}.`
    await avisarAlunoEMembros(banca, tcc, membros, 'RESULTADO', mensagem)
  },

  /** AGENDAMENTO: o aluno e os membros são avisados quando a banca é confirmada, reagendada ou cancelada. */
  async notificarAgendamento(
    banca: Banca,
    tcc: Tcc,
    membros: MembroBanca[],
    acao: 'confirmada' | 'reagendada' | 'cancelada',
  ): Promise<void> {
    const quando = formatarDataHora(banca.data_hora_inicio)
    const textos = {
      confirmada: `A banca do TCC "${tcc.titulo}" foi confirmada para ${quando}.`,
      reagendada: `A banca do TCC "${tcc.titulo}" foi reagendada para ${quando}. Aguarde a nova confirmação.`,
      cancelada: `A banca do TCC "${tcc.titulo}" marcada para ${quando} foi cancelada.`,
    }
    await avisarAlunoEMembros(banca, tcc, membros, 'AGENDAMENTO', textos[acao])
  },
}
