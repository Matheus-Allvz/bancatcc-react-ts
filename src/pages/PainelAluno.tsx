import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { EstadoVazio } from '../components/EstadoVazio'
import { Indicador } from '../components/Indicador'
import { Table } from '../components/Table'
import { useAuth } from '../context/authContexto'
import type { Banca, Tcc } from '../models'
import { bancaService } from '../services/bancaService'
import { tccService } from '../services/tccService'

/** Próxima ação do aluno em cada TCC, conforme o status. */
function proximaAcao(t: Tcc) {
  if (t.status === 'EM_ANDAMENTO') {
    return (
      <Link className="btn btn-sm btn-primary" to={`/aluno/tccs/${t.id}/enviar`}>
        Enviar PDF
      </Link>
    )
  }
  if (t.status === 'APTO_BANCA') {
    return (
      <Link className="btn btn-sm btn-primary" to={`/aluno/tccs/${t.id}/banca`}>
        Solicitar banca
      </Link>
    )
  }
  return '—'
}

export default function PainelAluno() {
  const { usuario } = useAuth()
  const location = useLocation()
  const alunoId = usuario?.alunoId

  const [tccs, setTccs] = useState<Tcc[]>([])
  const [bancas, setBancas] = useState<Banca[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  // Mensagem de sucesso enviada pela tela de cadastro.
  const [sucesso, setSucesso] = useState<string>((location.state as { sucesso?: string } | null)?.sucesso ?? '')

  // Só os TCCs do aluno logado e as bancas deles.
  useEffect(() => {
    if (alunoId === undefined) return
    tccService
      .listar({ alunoId })
      .then(async (lista) => {
        setTccs(lista)
        if (lista.length > 0) setBancas(await bancaService.listar({ tccId: lista.map((t) => t.id) }))
      })
      .catch(() => setErro('Não foi possível carregar seus TCCs. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }, [alunoId])

  const contar = (status: Banca['status']) => bancas.filter((b) => b.status === status).length

  const colunas = [
    { cabecalho: 'Título', render: (t: Tcc) => t.titulo },
    { cabecalho: 'Status', render: (t: Tcc) => <Badge status={t.status} /> },
    {
      cabecalho: 'Detalhes',
      render: (t: Tcc) => (
        <Link className="btn btn-sm btn-outline-primary" to={`/aluno/tccs/${t.id}`}>
          Ver detalhes
        </Link>
      ),
    },
    { cabecalho: 'Próxima ação', alinhamento: 'end' as const, render: proximaAcao },
  ]

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h3 mb-0">Meus TCCs</h1>
        <Link className="btn btn-primary" to="/aluno/tccs/novo">
          + Cadastrar TCC
        </Link>
      </div>

      {sucesso && (
        <Alert variante="success" onFechar={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}
      {alunoId === undefined && <Alert variante="warning">Seu usuário não está vinculado a um aluno.</Alert>}
      {erro && <Alert variante="danger">{erro}</Alert>}

      {alunoId !== undefined && !erro && (
        <>
          {!carregando && (
            <div className="row g-3 mb-3">
              <div className="col-12 col-md-4">
                <Indicador legenda="Bancas solicitadas" valor={contar('SOLICITADA')} />
              </div>
              <div className="col-12 col-md-4">
                <Indicador legenda="Bancas confirmadas" valor={contar('CONFIRMADA')} />
              </div>
              <div className="col-12 col-md-4">
                <Indicador legenda="Bancas realizadas" valor={contar('REALIZADA')} />
              </div>
            </div>
          )}
          <Table
            colunas={colunas}
            linhas={tccs}
            chave={(t) => t.id}
            legenda="Meus TCCs"
            carregando={carregando}
            vazio={
              <EstadoVazio
                mensagem="Você ainda não cadastrou nenhum TCC."
                acao={
                  <Link className="btn btn-primary" to="/aluno/tccs/novo">
                    Cadastrar TCC
                  </Link>
                }
              />
            }
          />
        </>
      )}
    </>
  )
}
