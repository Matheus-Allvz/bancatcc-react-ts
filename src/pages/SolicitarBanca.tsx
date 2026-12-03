import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Input } from '../components/Input'
import { Select } from '../components/Select'
import { Spinner } from '../components/Spinner'
import { useAuth } from '../context/authContexto'
import { MODALIDADES_BANCA } from '../models'
import type { ArquivoTcc, ModalidadeBanca, PeriodoLetivo, Sala, Tcc } from '../models'
import { DURACAO_PADRAO_MINUTOS, validarSolicitacaoBanca, type FormSolicitacaoBanca } from '../models/regras/banca'
import { arquivoService } from '../services/arquivoService'
import { bancaService } from '../services/bancaService'
import { RegraError } from '../services/erros'
import { periodoService } from '../services/periodoService'
import { professorService, type ProfessorComUsuario } from '../services/professorService'
import { salaService } from '../services/salaService'
import { tccService } from '../services/tccService'

const ROTULO_MODALIDADE: Record<ModalidadeBanca, string> = {
  PRESENCIAL: 'Presencial',
  REMOTA: 'Remota',
  HIBRIDA: 'Híbrida',
}

/** Campos como o formulário os guarda (tudo texto, vindo de Inputs e Selects). */
interface CamposBanca {
  avaliador1: string
  avaliador2: string
  suplente: string
  data_hora_inicio: string
  duracao_minutos: string
  modalidade: string
  salaId: string
  link_remoto: string
}

const CAMPOS_VAZIOS: CamposBanca = {
  avaliador1: '',
  avaliador2: '',
  suplente: '',
  data_hora_inicio: '',
  duracao_minutos: String(DURACAO_PADRAO_MINUTOS),
  modalidade: '',
  salaId: '',
  link_remoto: '',
}

export default function SolicitarBanca() {
  const tccId = Number(useParams().tccId)
  const { usuario } = useAuth()
  const navigate = useNavigate()

  const [tcc, setTcc] = useState<Tcc | null>(null)
  const [periodo, setPeriodo] = useState<PeriodoLetivo | null>(null)
  const [professores, setProfessores] = useState<ProfessorComUsuario[]>([])
  const [salas, setSalas] = useState<Sala[]>([])
  const [arquivoAvaliado, setArquivoAvaliado] = useState<ArquivoTcc | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')

  const [campos, setCampos] = useState<CamposBanca>(CAMPOS_VAZIOS)
  const [erros, setErros] = useState<Partial<Record<keyof FormSolicitacaoBanca, string>>>({})
  const [mensagem, setMensagem] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    tccService
      .buscarPorId(tccId)
      .then(async (dadosTcc) => {
        const [dadosPeriodo, listaProfessores, listaSalas, versoes] = await Promise.all([
          periodoService.buscarPorId(dadosTcc.periodoId),
          professorService.listarComUsuario(),
          salaService.listar(),
          arquivoService.listarPorTcc(tccId),
        ])
        setTcc(dadosTcc)
        setPeriodo(dadosPeriodo)
        setProfessores(listaProfessores)
        setSalas(listaSalas)
        // Arquivo que será avaliado: a última PRE_BANCA aprovada pelo orientador.
        const aprovadas = versoes.filter((a) => a.tipo === 'PRE_BANCA' && a.status === 'APROVADO_ORIENTADOR')
        setArquivoAvaliado(aprovadas.sort((a, b) => b.versao - a.versao)[0] ?? null)
      })
      .catch(() => setErroCarga('Não foi possível carregar os dados. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }, [tccId])

  function mudar(campo: keyof CamposBanca, valor: string) {
    setCampos({ ...campos, [campo]: valor })
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (!tcc || !periodo || !usuario?.alunoId) return
    setMensagem('')

    // Converte os textos do formulário para o formato que a regra espera.
    const modalidade = campos.modalidade as ModalidadeBanca | ''
    const form: FormSolicitacaoBanca = {
      avaliadoresIds: [campos.avaliador1, campos.avaliador2].filter((v) => v !== '').map(Number),
      suplenteId: campos.suplente === '' ? null : Number(campos.suplente),
      data_hora_inicio: campos.data_hora_inicio,
      duracao_minutos: campos.duracao_minutos === '' ? Number.NaN : Number(campos.duracao_minutos),
      modalidade,
      salaId: campos.salaId === '' ? null : Number(campos.salaId),
      link_remoto: campos.link_remoto,
    }

    const encontrados = validarSolicitacaoBanca(form, tcc, periodo)
    setErros(encontrados)
    if (Object.keys(encontrados).length > 0) {
      setMensagem('Corrija os campos destacados.')
      return
    }

    setSalvando(true)
    try {
      await bancaService.solicitar(form, tcc, usuario.alunoId)
      navigate(`/aluno/tccs/${tcc.id}`, { state: { sucesso: 'Banca solicitada. Aguarde a confirmação do coordenador.' } })
    } catch (e) {
      // Inclui o conflito de sala: nada é criado e o formulário continua preenchido.
      setMensagem(e instanceof RegraError ? e.message : 'Não foi possível solicitar a banca.')
      setSalvando(false)
    }
  }

  if (carregando) return <Spinner mensagem="Carregando…" />
  if (erroCarga) return <Alert variante="danger">{erroCarga}</Alert>
  if (!tcc) return null
  if (tcc.alunoId !== usuario?.alunoId) return <Navigate to="/acesso-negado" replace />

  const nomeProfessor = (id: number) => professores.find((p) => p.id === id)?.usuario.nome ?? '—'
  // O orientador já é o presidente, então não aparece nas listas de avaliadores e suplente.
  const opcoesProfessor = professores
    .filter((p) => p.id !== tcc.orientadorId)
    .map((p) => ({ valor: String(p.id), rotulo: p.usuario.nome }))
  const opcoesSala = salas.map((s) => ({ valor: String(s.id), rotulo: `${s.nome} (bloco ${s.bloco})` }))
  const opcoesModalidade = MODALIDADES_BANCA.map((m) => ({ valor: m, rotulo: ROTULO_MODALIDADE[m] }))

  const mostraSala = campos.modalidade === 'PRESENCIAL' || campos.modalidade === 'HIBRIDA'
  const mostraLink = campos.modalidade === 'REMOTA' || campos.modalidade === 'HIBRIDA'

  return (
    <>
      <h1 className="h3 mb-3">Solicitar banca — {tcc.titulo}</h1>

      {tcc.status !== 'APTO_BANCA' ? (
        <Alert variante="warning">
          Seu TCC ainda não está apto para banca. Aguarde a aprovação do PDF pelo orientador.{' '}
          <Link to={`/aluno/tccs/${tcc.id}`}>Voltar ao TCC</Link>
        </Alert>
      ) : (
        <form onSubmit={enviar} noValidate>
          {mensagem && <Alert variante="danger">{mensagem}</Alert>}

          <div className="mb-3">
            <Card titulo="Membros">
              <p className="form-text">A banca tem o orientador como presidente, 2 avaliadores e, se quiser, 1 suplente.</p>
              <Input rotulo="Presidente (orientador)" nome="presidente" valor={nomeProfessor(tcc.orientadorId)} onChange={() => {}} desabilitado />
              <Badge variante="indigo">Presidente</Badge>
              <div className="mt-3">
                <Select
                  rotulo="Avaliador 1"
                  nome="avaliador1"
                  opcoes={opcoesProfessor}
                  valor={campos.avaliador1}
                  onChange={(v) => mudar('avaliador1', v)}
                  erro={erros.avaliadoresIds}
                  obrigatorio
                />
                <Select
                  rotulo="Avaliador 2"
                  nome="avaliador2"
                  opcoes={opcoesProfessor}
                  valor={campos.avaliador2}
                  onChange={(v) => mudar('avaliador2', v)}
                  erro={erros.avaliadoresIds}
                  obrigatorio
                />
                <Select
                  rotulo="Suplente (opcional)"
                  nome="suplente"
                  opcoes={opcoesProfessor}
                  valor={campos.suplente}
                  onChange={(v) => mudar('suplente', v)}
                  erro={erros.suplenteId}
                  placeholder="Nenhum"
                />
              </div>
            </Card>
          </div>

          <div className="mb-3">
            <Card titulo="Defesa">
              <Input
                rotulo="Data e hora"
                nome="data_hora_inicio"
                tipo="datetime-local"
                valor={campos.data_hora_inicio}
                onChange={(v) => mudar('data_hora_inicio', v)}
                erro={erros.data_hora_inicio}
                obrigatorio
              />
              <Input
                rotulo="Duração (min)"
                nome="duracao_minutos"
                tipo="number"
                min={1}
                valor={campos.duracao_minutos}
                onChange={(v) => mudar('duracao_minutos', v)}
                erro={erros.duracao_minutos}
                obrigatorio
              />
              <Select
                rotulo="Modalidade"
                nome="modalidade"
                opcoes={opcoesModalidade}
                valor={campos.modalidade}
                onChange={(v) => mudar('modalidade', v)}
                erro={erros.modalidade}
                obrigatorio
              />
              {mostraSala && (
                <Select
                  rotulo="Sala"
                  nome="salaId"
                  opcoes={opcoesSala}
                  valor={campos.salaId}
                  onChange={(v) => mudar('salaId', v)}
                  erro={erros.salaId}
                  obrigatorio
                />
              )}
              {mostraLink && (
                <Input
                  rotulo="Link remoto"
                  nome="link_remoto"
                  tipo="url"
                  valor={campos.link_remoto}
                  onChange={(v) => mudar('link_remoto', v)}
                  erro={erros.link_remoto}
                  obrigatorio
                />
              )}
            </Card>
          </div>

          <div className="mb-3">
            <Card titulo="Arquivo avaliado">
              {arquivoAvaliado ? (
                <span>
                  Versão {arquivoAvaliado.versao} · {arquivoAvaliado.nome_original} · aprovada pelo orientador
                </span>
              ) : (
                <span className="text-secondary">Nenhuma versão de pré-banca aprovada pelo orientador.</span>
              )}
            </Card>
          </div>

          <div className="d-flex gap-2">
            <Button variante="secondary" onClick={() => navigate(`/aluno/tccs/${tcc.id}`)}>
              Cancelar
            </Button>
            <Button tipo="submit" carregando={salvando}>
              {salvando ? 'Solicitando…' : 'Solicitar banca'}
            </Button>
          </div>
        </form>
      )}
    </>
  )
}
