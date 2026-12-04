import { useEffect, useState } from 'react'
import { Navigate, useParams } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { EstadoVazio } from '../components/EstadoVazio'
import { Modal } from '../components/Modal'
import { Spinner } from '../components/Spinner'
import { Table } from '../components/Table'
import { TextArea } from '../components/TextArea'
import { useAuth } from '../context/authContexto'
import type { ArquivoTcc, Tcc, TipoArquivo } from '../models'
import { arquivoService } from '../services/arquivoService'
import { RegraError } from '../services/erros'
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

interface Decisao {
  arquivo: ArquivoTcc
  aprovar: boolean
}

export default function AprovacaoPdf() {
  const tccId = Number(useParams().tccId)
  const { usuario } = useAuth()

  const [tcc, setTcc] = useState<Tcc | null>(null)
  const [arquivos, setArquivos] = useState<ArquivoTcc[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  const [decisao, setDecisao] = useState<Decisao | null>(null)
  const [observacao, setObservacao] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Para recarregar o TCC e as versões depois de uma decisão, basta somar 1 a este contador.
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    Promise.all([tccService.buscarPorId(tccId), arquivoService.listarPorTcc(tccId)])
      .then(([dadosTcc, versoes]) => {
        setTcc(dadosTcc)
        setArquivos(versoes)
      })
      .catch(() => setErro('Não foi possível carregar o TCC.'))
      .finally(() => setCarregando(false))
  }, [tccId, recarga])

  if (carregando) return <Spinner mensagem="Carregando TCC…" />
  if (!tcc) return <Alert variante="danger">{erro || 'TCC não encontrado.'}</Alert>

  // Só o orientador do TCC pode abrir.
  if (tcc.orientadorId !== usuario?.professorId) return <Navigate to="/acesso-negado" replace />

  function abrirDecisao(arquivo: ArquivoTcc, aprovar: boolean) {
    setObservacao('')
    setDecisao({ arquivo, aprovar })
  }

  async function confirmar() {
    if (!decisao || !usuario?.professorId) return
    setSalvando(true)
    try {
      await arquivoService.decidir(decisao.arquivo.id, decisao.aprovar, observacao, usuario.professorId)
      const versao = decisao.arquivo.versao
      setRecarga((n) => n + 1)
      setErro('')
      // Mesma regra do service: aprovar a pré-banca de um TCC em andamento deixa o TCC apto para banca.
      const ficouApto = decisao.aprovar && decisao.arquivo.tipo === 'PRE_BANCA' && tcc?.status === 'EM_ANDAMENTO'
      if (!decisao.aprovar) setSucesso(`Versão ${versao} rejeitada.`)
      else if (ficouApto) setSucesso(`Versão ${versao} aprovada. O TCC agora está apto para banca.`)
      else setSucesso(`Versão ${versao} aprovada.`)
    } catch (e) {
      setErro(e instanceof RegraError ? e.message : 'Não foi possível registrar a decisão.')
    }
    setSalvando(false)
    setDecisao(null)
  }

  const versoesOrdenadas = [...arquivos].sort((a, b) => b.versao - a.versao)

  const colunas = [
    { cabecalho: 'Versão', render: (a: ArquivoTcc) => a.versao },
    { cabecalho: 'Tipo', render: (a: ArquivoTcc) => ROTULO_TIPO[a.tipo] },
    { cabecalho: 'Arquivo', render: (a: ArquivoTcc) => a.nome_original },
    { cabecalho: 'Tamanho', render: (a: ArquivoTcc) => formatarTamanho(a.tamanho_bytes) },
    { cabecalho: 'Enviado em', render: (a: ArquivoTcc) => formatarDataHora(a.enviado_em) },
    { cabecalho: 'Status', render: (a: ArquivoTcc) => <Badge status={a.status} /> },
    { cabecalho: 'Observação', render: (a: ArquivoTcc) => a.observacao ?? '—' },
    {
      cabecalho: 'Ações',
      alinhamento: 'end' as const,
      render: (a: ArquivoTcc) =>
        a.status === 'PENDENTE' ? (
          <div className="d-flex gap-2 justify-content-end">
            <Button variante="success" tamanho="sm" onClick={() => abrirDecisao(a, true)}>
              Aprovar
            </Button>
            <Button variante="danger" tamanho="sm" onClick={() => abrirDecisao(a, false)}>
              Rejeitar
            </Button>
          </div>
        ) : (
          '—'
        ),
    },
  ]

  return (
    <>
      <h1 className="h3 mb-3">
        {tcc.titulo} <Badge status={tcc.status} />
      </h1>

      {sucesso && (
        <Alert variante="success" onFechar={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}
      {erro && (
        <Alert variante="danger" onFechar={() => setErro('')}>
          {erro}
        </Alert>
      )}

      <Card titulo="Histórico de versões">
        <Table
          colunas={colunas}
          linhas={versoesOrdenadas}
          chave={(a) => a.id}
          legenda="Histórico de versões do TCC"
          vazio={<EstadoVazio mensagem="O aluno ainda não enviou nenhuma versão." />}
        />
      </Card>

      <Modal
        aberto={decisao !== null}
        titulo={decisao?.aprovar ? 'Aprovar versão' : 'Rejeitar versão'}
        onFechar={() => setDecisao(null)}
        rodape={
          <>
            <Button variante="secondary" onClick={() => setDecisao(null)}>
              Cancelar
            </Button>
            <Button variante={decisao?.aprovar ? 'success' : 'danger'} carregando={salvando} onClick={confirmar}>
              {decisao?.aprovar ? 'Aprovar' : 'Rejeitar'}
            </Button>
          </>
        }
      >
        <p>
          {decisao?.aprovar ? 'Aprovar' : 'Rejeitar'} a versão {decisao?.arquivo.versao}?
        </p>
        <TextArea rotulo="Observação (opcional)" nome="observacao" valor={observacao} onChange={setObservacao} />
      </Modal>
    </>
  )
}
