import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { Card } from '../components/Card'
import { EstadoVazio } from '../components/EstadoVazio'
import { Spinner } from '../components/Spinner'
import { Table } from '../components/Table'
import { useAuth } from '../context/authContexto'
import type { ArquivoTcc, Banca, Tcc, TipoArquivo } from '../models'
import { arquivoService } from '../services/arquivoService'
import { bancaService } from '../services/bancaService'
import { professorService, type ProfessorComUsuario } from '../services/professorService'
import { tccService } from '../services/tccService'

const ROTULO_TIPO: Record<TipoArquivo, string> = {
  PRE_BANCA: 'Pré-banca',
  VERSAO_CORRIGIDA: 'Versão corrigida',
  VERSAO_FINAL: 'Versão final',
}

/** "2026-11-01T10:30:00" → "01/11/2026 10:30" (sem criar Date, para não mudar o fuso). */
function formatarDataHora(iso: string): string {
  const [data, hora = ''] = iso.split('T')
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano} ${hora.slice(0, 5)}`.trim()
}

function formatarTamanho(bytes: number): string {
  return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`
}

export default function DetalheTcc() {
  const tccId = Number(useParams().tccId)
  const { usuario } = useAuth()
  const location = useLocation()

  const [tcc, setTcc] = useState<Tcc | null>(null)
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([])
  const [professores, setProfessores] = useState<ProfessorComUsuario[]>([])
  const [banca, setBanca] = useState<Banca | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState<string>((location.state as { sucesso?: string } | null)?.sucesso ?? '')

  useEffect(() => {
    Promise.all([
      tccService.buscarPorId(tccId),
      arquivoService.listarPorTcc(tccId),
      professorService.listarComUsuario(),
      bancaService.listar({ tccId }),
    ])
      .then(([dadosTcc, versoes, listaProfessores, listaBancas]) => {
        setTcc(dadosTcc)
        setArquivos(versoes)
        setProfessores(listaProfessores)
        // A banca que vale é a mais recente que não foi cancelada.
        const validas = listaBancas.filter((b) => b.status !== 'CANCELADA')
        setBanca(validas.length > 0 ? validas[validas.length - 1] : null)
      })
      .catch(() => setErro('Não foi possível carregar o TCC. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }, [tccId])

  if (carregando) return <Spinner mensagem="Carregando TCC…" />
  if (erro) return <Alert variante="danger">{erro}</Alert>
  if (!tcc) return null

  // O aluno só vê os seus TCCs.
  if (tcc.alunoId !== usuario?.alunoId) return <Navigate to="/acesso-negado" replace />

  const nomeProfessor = (id: number | undefined) => professores.find((p) => p.id === id)?.usuario.nome ?? '—'
  const versoesOrdenadas = [...arquivos].sort((a, b) => b.versao - a.versao)

  const colunas = [
    { cabecalho: 'Versão', render: (a: ArquivoTcc) => a.versao },
    { cabecalho: 'Tipo', render: (a: ArquivoTcc) => ROTULO_TIPO[a.tipo] },
    {
      cabecalho: 'Arquivo',
      render: (a: ArquivoTcc) => (
        <span className="btcc-truncate d-inline-block" title={a.nome_original}>
          {a.nome_original}
        </span>
      ),
    },
    { cabecalho: 'Tamanho', render: (a: ArquivoTcc) => formatarTamanho(a.tamanho_bytes) },
    { cabecalho: 'Enviado em', render: (a: ArquivoTcc) => formatarDataHora(a.enviado_em) },
    { cabecalho: 'Status', render: (a: ArquivoTcc) => <Badge status={a.status} /> },
    { cabecalho: 'Observação do orientador', render: (a: ArquivoTcc) => a.observacao ?? '—' },
  ]

  return (
    <>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <h1 className="h3 mb-0">
          {tcc.titulo} <Badge status={tcc.status} />
        </h1>
        <div className="d-flex gap-2">
          <Link className="btn btn-primary" to={`/aluno/tccs/${tcc.id}/enviar`}>
            Enviar PDF
          </Link>
          {tcc.status === 'APTO_BANCA' && (
            <Link className="btn btn-outline-primary" to={`/aluno/tccs/${tcc.id}/banca`}>
              Solicitar banca
            </Link>
          )}
        </div>
      </div>

      {sucesso && (
        <Alert variante="success" onFechar={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}

      <div className="mb-3">
        <Card titulo="Dados do TCC">
          <dl className="mb-0">
            <dt>Orientador</dt>
            <dd>{nomeProfessor(tcc.orientadorId)}</dd>
            <dt>Coorientador</dt>
            <dd>{tcc.coorientadorId ? nomeProfessor(tcc.coorientadorId) : '—'}</dd>
            <dt>Palavras-chave</dt>
            <dd className="mb-0">{tcc.palavras_chave}</dd>
          </dl>
        </Card>
      </div>

      {banca && (
        <div className="mb-3">
          <Card titulo="Banca" acoesCabecalho={<Badge status={banca.status} />}>
            <dl className="mb-0">
              <dt>Data e hora</dt>
              <dd className={banca.status === 'REALIZADA' ? '' : 'mb-0'}>{formatarDataHora(banca.data_hora_inicio)}</dd>
              {banca.status === 'REALIZADA' && banca.nota_final != null && banca.resultado && (
                <>
                  <dt>Nota final</dt>
                  <dd>{banca.nota_final.toFixed(2).replace('.', ',')}</dd>
                  <dt>Resultado</dt>
                  <dd className="mb-0">
                    <Badge status={banca.resultado} />
                  </dd>
                </>
              )}
            </dl>
          </Card>
        </div>
      )}

      <Card titulo="Histórico de versões">
        <Table
          colunas={colunas}
          linhas={versoesOrdenadas}
          chave={(a) => a.id}
          legenda="Histórico de versões do TCC"
          vazio={<EstadoVazio mensagem="Nenhuma versão enviada ainda. Envie o PDF da pré-banca." />}
        />
      </Card>
    </>
  )
}
