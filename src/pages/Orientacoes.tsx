import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { EstadoVazio } from '../components/EstadoVazio'
import { Spinner } from '../components/Spinner'
import { Table } from '../components/Table'
import { useAuth } from '../context/authContexto'
import type { Aluno, ArquivoTcc, Tcc, Usuario } from '../models'
import { alunoService } from '../services/alunoService'
import { arquivoService } from '../services/arquivoService'
import { tccService } from '../services/tccService'
import { usuarioService } from '../services/usuarioService'

interface LinhaOrientacao {
  tcc: Tcc
  aluno: string
  ultimaVersao: ArquivoTcc | null
}

export default function Orientacoes() {
  const { usuario } = useAuth()
  const [linhas, setLinhas] = useState<LinhaOrientacao[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    async function carregar() {
      const [tccs, alunos, usuarios] = await Promise.all([
        tccService.listar({ orientadorId: usuario?.professorId }),
        alunoService.listar(),
        usuarioService.listar(),
      ])
      const versoes = await Promise.all(tccs.map((t) => arquivoService.listarPorTcc(t.id)))

      const nomeDoAluno = (alunoId: number) => {
        const aluno: Aluno | undefined = alunos.find((a) => a.id === alunoId)
        const user: Usuario | undefined = usuarios.find((u) => u.id === aluno?.usuarioId)
        return user?.nome ?? '—'
      }
      setLinhas(
        tccs.map((tcc, i) => ({
          tcc,
          aluno: nomeDoAluno(tcc.alunoId),
          ultimaVersao: versoes[i].reduce<ArquivoTcc | null>((m, v) => (!m || v.versao > m.versao ? v : m), null),
        })),
      )
    }
    carregar()
      .catch(() => setErro('Não foi possível carregar as orientações.'))
      .finally(() => setCarregando(false))
  }, [usuario?.professorId])

  if (carregando) return <Spinner mensagem="Carregando orientações…" />

  return (
    <>
      <h1 className="h3 mb-3">Orientações</h1>
      {erro && <Alert variante="danger">{erro}</Alert>}
      <Table
        legenda="TCCs orientados"
        linhas={linhas}
        chave={(l) => l.tcc.id}
        vazio={<EstadoVazio mensagem="Você ainda não orienta nenhum TCC." />}
        colunas={[
          { cabecalho: 'Aluno', render: (l) => l.aluno },
          { cabecalho: 'Título', render: (l) => l.tcc.titulo },
          { cabecalho: 'Status', render: (l) => <Badge status={l.tcc.status} /> },
          {
            cabecalho: 'Última versão',
            render: (l) =>
              l.ultimaVersao ? (
                <>
                  v{l.ultimaVersao.versao} <Badge status={l.ultimaVersao.status} />
                </>
              ) : (
                '—'
              ),
          },
          {
            cabecalho: 'Ações',
            alinhamento: 'end',
            render: (l) => (
              <Link className="btn btn-outline-primary btn-sm" to={`/professor/orientacoes/${l.tcc.id}`}>
                Abrir
              </Link>
            ),
          },
        ]}
      />
    </>
  )
}
