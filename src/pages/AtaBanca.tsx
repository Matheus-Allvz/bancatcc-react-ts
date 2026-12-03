import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Spinner } from '../components/Spinner'
import { Table } from '../components/Table'
import { useAuth } from '../context/authContexto'
import type { Avaliacao, Banca, MembroBanca, PapelMembro, Tcc } from '../models'
import { alunoService } from '../services/alunoService'
import { ataService } from '../services/ataService'
import { avaliacaoService } from '../services/avaliacaoService'
import { bancaService } from '../services/bancaService'
import { membroBancaService } from '../services/membroBancaService'
import { professorService } from '../services/professorService'
import { tccService } from '../services/tccService'
import { usuarioService } from '../services/usuarioService'
import '../theme/impressao.css'

const ROTULO_PAPEL: Record<PapelMembro, string> = {
  PRESIDENTE: 'Presidente',
  AVALIADOR: 'Avaliador',
  SUPLENTE: 'Suplente',
}

interface DadosAta {
  banca: Banca
  tcc: Tcc
  aluno: string
  membros: MembroBanca[]
  avaliacoes: Avaliacao[]
  nomeProfessor: (professorId: number) => string
}

/** "2026-11-01T10:30:00" → "01/11/2026 10:30" (sem criar Date, para não mudar o fuso). */
function formatarDataHora(iso: string): string {
  const [data, hora = ''] = iso.split('T')
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano} ${hora.slice(0, 5)}`.trim()
}

export default function AtaBanca() {
  const bancaId = Number(useParams().bancaId)
  const { usuario } = useAuth()

  const [dados, setDados] = useState<DadosAta | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    async function carregar() {
      const banca = await bancaService.buscarPorId(bancaId)
      const [tcc, membros, avaliacoes, professores, alunos, usuarios] = await Promise.all([
        tccService.buscarPorId(banca.tccId),
        membroBancaService.listarPorBanca(bancaId),
        avaliacaoService.listarPorBanca(bancaId),
        professorService.listarComUsuario(),
        alunoService.listar(),
        usuarioService.listar(),
      ])
      const aluno = alunos.find((a) => a.id === tcc.alunoId)
      const nomeAluno = usuarios.find((u) => u.id === aluno?.usuarioId)?.nome ?? '—'
      if (banca.status === 'REALIZADA') await ataService.obterOuGerar(bancaId)

      setDados({
        banca,
        tcc,
        aluno: nomeAluno,
        membros,
        avaliacoes,
        nomeProfessor: (id) => professores.find((p) => p.id === id)?.usuario.nome ?? '—',
      })
    }
    carregar()
      .catch(() => setErro('Não foi possível carregar a ata.'))
      .finally(() => setCarregando(false))
  }, [bancaId])

  if (carregando) return <Spinner mensagem="Carregando ata…" />
  if (erro || !dados) return <Alert variante="danger">{erro || 'Banca não encontrada.'}</Alert>

  const { banca, tcc, aluno, membros, avaliacoes, nomeProfessor } = dados

  // Professor só vê a ata das bancas de que é membro; o coordenador vê todas.
  const ehMembro = membros.some((m) => m.professorId === usuario?.professorId)
  if (usuario?.perfil === 'PROFESSOR' && !ehMembro) return <Navigate to="/acesso-negado" replace />

  if (banca.status !== 'REALIZADA') {
    return <Alert variante="warning">A ata só fica disponível depois que a banca é realizada.</Alert>
  }

  const notaDe = (membroId: number) => avaliacoes.find((a) => a.membroBancaId === membroId)?.nota

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3 btcc-no-print">
        <h1 className="h3 mb-0">Ata da banca</h1>
        <Button onClick={() => window.print()}>Imprimir</Button>
      </div>

      <Card titulo="Ata de defesa de TCC">
        <dl>
          <dt>Aluno</dt>
          <dd>{aluno}</dd>
          <dt>Título</dt>
          <dd>{tcc.titulo}</dd>
          <dt>Data e hora</dt>
          <dd>{formatarDataHora(banca.data_hora_inicio)}</dd>
        </dl>

        <Table
          legenda="Membros da banca e notas"
          linhas={membros}
          chave={(m) => m.id}
          colunas={[
            { cabecalho: 'Membro', render: (m) => nomeProfessor(m.professorId) },
            { cabecalho: 'Papel', render: (m) => ROTULO_PAPEL[m.papel] },
            {
              cabecalho: 'Nota',
              render: (m) => notaDe(m.id)?.toFixed(2).replace('.', ',') ?? '—',
            },
          ]}
        />

        <dl className="mb-0">
          <dt>Nota final</dt>
          <dd>{banca.nota_final != null ? banca.nota_final.toFixed(2).replace('.', ',') : '—'}</dd>
          <dt>Resultado</dt>
          <dd className="mb-0">{banca.resultado ? <Badge status={banca.resultado} /> : '—'}</dd>
        </dl>
      </Card>
    </>
  )
}
