import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { EstadoVazio } from '../components/EstadoVazio'
import { Table } from '../components/Table'
import { useAuth } from '../context/authContexto'
import type { Tcc } from '../models'
import { tccService } from '../services/tccService'

export default function PainelAluno() {
  const { usuario } = useAuth()
  const location = useLocation()
  const alunoId = usuario?.alunoId

  const [tccs, setTccs] = useState<Tcc[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  // Mensagem de sucesso enviada pela tela de cadastro.
  const [sucesso, setSucesso] = useState<string>((location.state as { sucesso?: string } | null)?.sucesso ?? '')

  // Só os TCCs do aluno logado.
  useEffect(() => {
    if (alunoId === undefined) return
    tccService
      .listar({ alunoId })
      .then(setTccs)
      .catch(() => setErro('Não foi possível carregar seus TCCs. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }, [alunoId])

  const colunas = [
    { cabecalho: 'Título', render: (t: Tcc) => t.titulo },
    { cabecalho: 'Status', render: (t: Tcc) => <Badge status={t.status} /> },
    {
      cabecalho: 'Ações',
      alinhamento: 'end' as const,
      render: (t: Tcc) => (
        <Link className="btn btn-sm btn-outline-primary" to={`/aluno/tccs/${t.id}`}>
          Abrir
        </Link>
      ),
    },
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
      )}
    </>
  )
}
