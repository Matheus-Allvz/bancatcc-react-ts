import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { EstadoVazio } from '../components/EstadoVazio'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { Select } from '../components/Select'
import { Spinner } from '../components/Spinner'
import { Table } from '../components/Table'
import { useAuth } from '../context/authContexto'
import { STATUS_BANCA } from '../models'
import type { Banca, Sala, StatusBanca } from '../models'
import { alunoService } from '../services/alunoService'
import { bancaService } from '../services/bancaService'
import { RegraError } from '../services/erros'
import { salaService } from '../services/salaService'
import { tccService } from '../services/tccService'
import { usuarioService } from '../services/usuarioService'

interface LinhaBanca {
  banca: Banca
  aluno: string
  titulo: string
}

type Acao = { tipo: 'confirmar' | 'reagendar' | 'cancelar'; linha: LinhaBanca }

const ROTULO_STATUS: Record<StatusBanca, string> = {
  SOLICITADA: 'Solicitada',
  CONFIRMADA: 'Confirmada',
  REAGENDADA: 'Reagendada',
  REALIZADA: 'Realizada',
  CANCELADA: 'Cancelada',
}

/** "2026-11-01T10:30:00" → "01/11/2026 10:30" (sem criar Date, para não mudar o fuso). */
function formatarDataHora(iso: string): string {
  const [data, hora = ''] = iso.split('T')
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano} ${hora.slice(0, 5)}`.trim()
}

export default function AgendaBancas() {
  const { usuario } = useAuth()
  const [linhas, setLinhas] = useState<LinhaBanca[]>([])
  const [salas, setSalas] = useState<Sala[]>([])
  const [carregando, setCarregando] = useState(true)
  const [filtro, setFiltro] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [erro, setErro] = useState('')

  const [acao, setAcao] = useState<Acao | null>(null)
  const [novaData, setNovaData] = useState('')
  const [novaSala, setNovaSala] = useState('')
  const [erroData, setErroData] = useState('')
  const [erroModal, setErroModal] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Para recarregar a lista depois de confirmar, reagendar ou cancelar, basta somar 1 a este contador.
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    Promise.all([
      bancaService.listar(),
      tccService.listar(),
      alunoService.listar(),
      usuarioService.listar(),
      salaService.listar(),
    ])
      .then(([bancas, tccs, alunos, usuarios, listaSalas]) => {
        setSalas(listaSalas)
        setLinhas(
          bancas.map((banca) => {
            const tcc = tccs.find((t) => t.id === banca.tccId)
            const aluno = alunos.find((a) => a.id === tcc?.alunoId)
            const user = usuarios.find((u) => u.id === aluno?.usuarioId)
            return { banca, aluno: user?.nome ?? '—', titulo: tcc?.titulo ?? '—' }
          }),
        )
      })
      .catch(() => setErro('Não foi possível carregar as bancas.'))
      .finally(() => setCarregando(false))
  }, [recarga])

  function abrir(tipo: Acao['tipo'], linha: LinhaBanca) {
    setNovaData(linha.banca.data_hora_inicio.slice(0, 16))
    setNovaSala('')
    setErroData('')
    setErroModal('')
    setAcao({ tipo, linha })
  }

  async function executar() {
    if (!acao || !usuario) return
    const { banca } = acao.linha
    setErroModal('')

    if (acao.tipo === 'reagendar' && novaData === '') {
      setErroData('Informe a nova data e hora.')
      return
    }

    setSalvando(true)
    try {
      if (acao.tipo === 'confirmar') {
        await bancaService.confirmar(banca.id, usuario.perfil)
        setSucesso('Banca confirmada. O TCC está agendado.')
      } else if (acao.tipo === 'cancelar') {
        await bancaService.cancelar(banca.id, usuario.perfil)
        setSucesso('Banca cancelada. A sala foi liberada.')
      } else {
        await bancaService.reagendar(banca.id, usuario.perfil, novaData, novaSala === '' ? undefined : Number(novaSala))
        setSucesso('Banca reagendada. Aguardando nova confirmação.')
      }
      setAcao(null)
      setRecarga((n) => n + 1)
    } catch (e) {
      // Erros de regra (ex.: conflito de sala) aparecem dentro do modal.
      setErroModal(e instanceof RegraError ? e.message : 'Não foi possível concluir a ação.')
    }
    setSalvando(false)
  }

  if (carregando) return <Spinner mensagem="Carregando bancas…" />

  const visiveis = filtro === '' ? linhas : linhas.filter((l) => l.banca.status === filtro)
  const nomeSala = (id: number | undefined) => salas.find((s) => s.id === id)?.nome

  const titulos = { confirmar: 'Confirmar banca', reagendar: 'Reagendar banca', cancelar: 'Cancelar banca' }

  return (
    <>
      <h1 className="h3 mb-3">Agenda de bancas</h1>

      {sucesso && (
        <Alert variante="success" onFechar={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}
      {erro && <Alert variante="danger">{erro}</Alert>}

      <div style={{ maxWidth: '16rem' }}>
        <Select
          rotulo="Status"
          nome="filtro"
          placeholder="Todos"
          opcoes={STATUS_BANCA.map((s) => ({ valor: s, rotulo: ROTULO_STATUS[s] }))}
          valor={filtro}
          onChange={setFiltro}
        />
      </div>

      <Table
        legenda="Bancas"
        linhas={visiveis}
        chave={(l) => l.banca.id}
        vazio={
          <EstadoVazio
            mensagem={filtro ? 'Nenhuma banca com o status escolhido.' : 'Nenhuma banca cadastrada.'}
            acao={filtro ? <Button onClick={() => setFiltro('')}>Limpar filtro</Button> : undefined}
          />
        }
        colunas={[
          {
            cabecalho: 'TCC',
            render: (l) => (
              <>
                <strong>{l.aluno}</strong>
                <div className="small text-secondary">{l.titulo}</div>
              </>
            ),
          },
          { cabecalho: 'Data/hora', render: (l) => formatarDataHora(l.banca.data_hora_inicio) },
          {
            cabecalho: 'Sala ou link',
            render: (l) => nomeSala(l.banca.salaId) ?? l.banca.link_remoto ?? '—',
          },
          { cabecalho: 'Status', render: (l) => <Badge status={l.banca.status} /> },
          {
            cabecalho: 'Ações',
            alinhamento: 'end',
            render: (l) => {
              const status = l.banca.status
              const aberta = status === 'SOLICITADA' || status === 'CONFIRMADA' || status === 'REAGENDADA'
              if (status === 'REALIZADA') {
                return (
                  <Link className="btn btn-outline-primary btn-sm" to={`/bancas/${l.banca.id}/ata`}>
                    Ata
                  </Link>
                )
              }
              if (!aberta) return '—'
              return (
                <div className="d-flex gap-2 justify-content-end">
                  {(status === 'SOLICITADA' || status === 'REAGENDADA') && (
                    <Button variante="success" tamanho="sm" onClick={() => abrir('confirmar', l)}>
                      Confirmar
                    </Button>
                  )}
                  <Button variante="outline-primary" tamanho="sm" onClick={() => abrir('reagendar', l)}>
                    Reagendar
                  </Button>
                  <Button variante="outline-danger" tamanho="sm" onClick={() => abrir('cancelar', l)}>
                    Cancelar
                  </Button>
                </div>
              )
            },
          },
        ]}
      />

      <Modal
        aberto={acao !== null}
        titulo={acao ? titulos[acao.tipo] : ''}
        onFechar={() => setAcao(null)}
        rodape={
          <>
            <Button variante="secondary" onClick={() => setAcao(null)}>
              Voltar
            </Button>
            <Button
              variante={acao?.tipo === 'cancelar' ? 'danger' : 'primary'}
              carregando={salvando}
              onClick={executar}
            >
              {acao?.tipo === 'cancelar' ? 'Cancelar banca' : acao?.tipo === 'reagendar' ? 'Reagendar' : 'Confirmar'}
            </Button>
          </>
        }
      >
        {erroModal && <Alert variante="danger">{erroModal}</Alert>}
        {acao?.tipo === 'confirmar' && <p>Confirmar a banca de {acao.linha.aluno}?</p>}
        {acao?.tipo === 'cancelar' && <p>Cancelar a banca de {acao.linha.aluno}? A sala será liberada.</p>}
        {acao?.tipo === 'reagendar' && (
          <>
            <Input
              rotulo="Nova data e hora"
              nome="novaData"
              tipo="datetime-local"
              valor={novaData}
              onChange={setNovaData}
              erro={erroData}
              obrigatorio
            />
            {/* Banca remota não usa sala. */}
            {acao.linha.banca.modalidade !== 'REMOTA' && (
              <Select
                rotulo="Sala"
                nome="novaSala"
                placeholder="Manter a sala atual"
                opcoes={salas.map((s) => ({ valor: String(s.id), rotulo: s.nome }))}
                valor={novaSala}
                onChange={setNovaSala}
              />
            )}
          </>
        )}
      </Modal>
    </>
  )
}
