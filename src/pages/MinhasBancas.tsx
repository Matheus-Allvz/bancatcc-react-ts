import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { EstadoVazio } from '../components/EstadoVazio'
import { Table } from '../components/Table'
import { useAuth } from '../context/authContexto'
import type { Banca, MembroBanca, Tcc } from '../models'
import { avaliacaoService } from '../services/avaliacaoService'
import { bancaService } from '../services/bancaService'
import { membroBancaService } from '../services/membroBancaService'
import { tccService } from '../services/tccService'

/** Uma linha da lista: a banca, o meu vínculo com ela e se já avaliei. */
interface LinhaBanca {
  membro: MembroBanca
  banca: Banca
  tcc: Tcc | undefined
  jaAvaliei: boolean
}

const ROTULO_PAPEL = { PRESIDENTE: 'Presidente', AVALIADOR: 'Avaliador', SUPLENTE: 'Suplente' }

/** "2026-12-10T14:00:00" → "10/12/2026 14:00" (sem criar Date, para não mudar o fuso). */
function formatarDataHora(iso: string): string {
  const [data, hora = ''] = iso.split('T')
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano} ${hora.slice(0, 5)}`.trim()
}

export default function MinhasBancas() {
  const { usuario } = useAuth()
  const professorId = usuario?.professorId

  const [linhas, setLinhas] = useState<LinhaBanca[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  // Bancas em que o professor logado é membro.
  useEffect(() => {
    if (professorId === undefined) return
    membroBancaService
      .listarPorProfessor(professorId)
      .then(async (membros) => {
        if (membros.length === 0) return []
        const [bancas, tccs] = await Promise.all([
          bancaService.listar({ id: membros.map((m) => m.bancaId) }),
          tccService.listar(),
        ])
        return Promise.all(
          membros.map(async (membro) => {
            const banca = bancas.find((b) => b.id === membro.bancaId)
            if (!banca) return null
            const avaliacoes = await avaliacaoService.listarPorBanca(banca.id)
            return {
              membro,
              banca,
              tcc: tccs.find((t) => t.id === banca.tccId),
              jaAvaliei: avaliacoes.some((a) => a.membroBancaId === membro.id),
            }
          }),
        )
      })
      .then((lista) => setLinhas(lista.filter((l): l is LinhaBanca => l !== null)))
      .catch(() => setErro('Não foi possível carregar suas bancas. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }, [professorId])

  function acao(l: LinhaBanca) {
    if (l.jaAvaliei) return 'Já avaliada'
    if (l.banca.status !== 'CONFIRMADA') return 'Aguardando confirmação'
    return (
      <Link className="btn btn-sm btn-primary" to={`/professor/bancas/${l.banca.id}/avaliar`}>
        Avaliar
      </Link>
    )
  }

  const colunas = [
    { cabecalho: 'TCC', render: (l: LinhaBanca) => l.tcc?.titulo ?? '—' },
    { cabecalho: 'Data/hora', render: (l: LinhaBanca) => formatarDataHora(l.banca.data_hora_inicio) },
    { cabecalho: 'Meu papel', render: (l: LinhaBanca) => <Badge variante="indigo">{ROTULO_PAPEL[l.membro.papel]}</Badge> },
    { cabecalho: 'Convite', render: (l: LinhaBanca) => <Badge status={l.membro.status_convite} /> },
    { cabecalho: 'Status', render: (l: LinhaBanca) => <Badge status={l.banca.status} /> },
    { cabecalho: 'Ações', alinhamento: 'end' as const, render: acao },
  ]

  return (
    <>
      <h1 className="h3 mb-3">Minhas bancas</h1>
      {professorId === undefined && <Alert variante="warning">Seu usuário não está vinculado a um professor.</Alert>}
      {erro && <Alert variante="danger">{erro}</Alert>}

      {professorId !== undefined && !erro && (
        <Table
          colunas={colunas}
          linhas={linhas}
          chave={(l) => l.membro.id}
          legenda="Minhas bancas"
          carregando={carregando}
          vazio={<EstadoVazio mensagem="Você ainda não participa de nenhuma banca." />}
        />
      )}
    </>
  )
}
