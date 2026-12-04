import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { EstadoVazio } from '../components/EstadoVazio'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { Table } from '../components/Table'
import { useAuth } from '../context/authContexto'
import type { Banca, MembroBanca, Tcc } from '../models'
import { avaliacaoService } from '../services/avaliacaoService'
import { bancaService } from '../services/bancaService'
import { RegraError } from '../services/erros'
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

/** O presidente ainda precisa informar o prazo: banca realizada com ressalvas e sem prazo. */
function prazoPendente(l: LinhaBanca): boolean {
  return (
    l.membro.papel === 'PRESIDENTE' &&
    l.banca.status === 'REALIZADA' &&
    l.banca.resultado === 'APROVADO_COM_RESSALVAS' &&
    !l.banca.prazo_correcoes
  )
}

export default function MinhasBancas() {
  const { usuario } = useAuth()
  const professorId = usuario?.professorId

  const [linhas, setLinhas] = useState<LinhaBanca[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')
  const [sucesso, setSucesso] = useState('')

  // Modal "Informar prazo" (segundo momento do prazo de correções).
  const [bancaDoPrazo, setBancaDoPrazo] = useState<Banca | null>(null)
  const [prazo, setPrazo] = useState('')
  const [erroPrazo, setErroPrazo] = useState('')
  const [salvandoPrazo, setSalvandoPrazo] = useState(false)

  // Bancas em que o professor logado é membro.
  const carregar = useCallback(() => {
    if (professorId === undefined) return Promise.resolve()
    return membroBancaService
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

  useEffect(() => {
    carregar()
  }, [carregar])

  function abrirPrazo(banca: Banca) {
    setBancaDoPrazo(banca)
    setPrazo('')
    setErroPrazo('')
  }

  async function salvarPrazo() {
    if (!bancaDoPrazo || professorId === undefined) return
    if (prazo === '') {
      setErroPrazo('Informe o prazo para as correções.')
      return
    }
    setSalvandoPrazo(true)
    setErroPrazo('')
    try {
      await avaliacaoService.definirPrazoCorrecoes(bancaDoPrazo.id, prazo, professorId)
      setBancaDoPrazo(null)
      setSucesso('Prazo de correções informado.')
      await carregar()
    } catch (e) {
      setErroPrazo(e instanceof RegraError ? e.message : 'Não foi possível informar o prazo.')
    } finally {
      setSalvandoPrazo(false)
    }
  }

  function acao(l: LinhaBanca) {
    // Banca realizada: o professor chega à ata (e, se for o caso, informa o prazo pendente).
    if (l.banca.status === 'REALIZADA') {
      return (
        <div className="d-flex align-items-center justify-content-end gap-2">
          {prazoPendente(l) && (
            <>
              <Badge variante="warning">Prazo de correções pendente</Badge>
              <Button tamanho="sm" onClick={() => abrirPrazo(l.banca)}>
                Informar prazo
              </Button>
            </>
          )}
          <Link className="btn btn-sm btn-outline-primary" to={`/bancas/${l.banca.id}/ata`}>
            Ata
          </Link>
        </div>
      )
    }
    if (l.banca.status === 'CANCELADA') return 'Cancelada'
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
      {sucesso && (
        <Alert variante="success" onFechar={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}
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

      <Modal
        aberto={bancaDoPrazo !== null}
        titulo="Informar prazo de correções"
        onFechar={() => setBancaDoPrazo(null)}
        rodape={
          <>
            <Button variante="secondary" onClick={() => setBancaDoPrazo(null)}>
              Cancelar
            </Button>
            <Button carregando={salvandoPrazo} onClick={salvarPrazo}>
              {salvandoPrazo ? 'Salvando…' : 'Salvar prazo'}
            </Button>
          </>
        }
      >
        {erroPrazo && <Alert variante="danger">{erroPrazo}</Alert>}
        <Input
          rotulo="Prazo para correções"
          nome="prazo"
          tipo="date"
          valor={prazo}
          onChange={setPrazo}
          erro={erroPrazo === 'Informe o prazo para as correções.' ? erroPrazo : undefined}
          obrigatorio
        />
      </Modal>
    </>
  )
}
