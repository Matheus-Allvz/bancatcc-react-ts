import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { EstadoVazio } from '../components/EstadoVazio'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { Spinner } from '../components/Spinner'
import { Table } from '../components/Table'
import type { PeriodoLetivo } from '../models'
import { validarPeriodo } from '../models/regras/validacoes'
import type { Erros, FormPeriodo } from '../models/regras/validacoes'
import { RegraError } from '../services/erros'
import { periodoService } from '../services/periodoService'

interface Mensagem {
  variante: 'success' | 'danger'
  texto: string
}

const FORM_VAZIO: FormPeriodo = {
  descricao: '',
  inicio_agendamento: '',
  fim_agendamento: '',
  prazo_envio_pre_banca: '',
  prazo_envio_versao_final: '',
}

/** AAAA-MM-DD → DD/MM/AAAA (sem `new Date`, para não mudar o dia por fuso). */
function formatarData(data: string): string {
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano}`
}

export default function Periodos() {
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([])
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState<Mensagem | null>(null)

  // Formulário (criar/editar). editando = id do período, ou null para novo.
  const [formAberto, setFormAberto] = useState(false)
  const [editando, setEditando] = useState<number | null>(null)
  const [form, setForm] = useState<FormPeriodo>(FORM_VAZIO)
  const [erros, setErros] = useState<Erros<FormPeriodo>>({})
  const [salvando, setSalvando] = useState(false)

  // Exclusão
  const [excluindo, setExcluindo] = useState<PeriodoLetivo | null>(null)
  const [erroExcluir, setErroExcluir] = useState('')

  // Para recarregar a lista depois de salvar ou excluir, basta somar 1 a este contador.
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    periodoService
      .listar()
      .then(setPeriodos)
      .catch(() => setMensagem({ variante: 'danger', texto: 'Não foi possível carregar os períodos.' }))
      .finally(() => setCarregando(false))
  }, [recarga])

  function abrirNovo() {
    setEditando(null)
    setForm(FORM_VAZIO)
    setErros({})
    setFormAberto(true)
  }

  function abrirEdicao(periodo: PeriodoLetivo) {
    setEditando(periodo.id)
    setForm({
      descricao: periodo.descricao,
      inicio_agendamento: periodo.inicio_agendamento,
      fim_agendamento: periodo.fim_agendamento,
      prazo_envio_pre_banca: periodo.prazo_envio_pre_banca,
      prazo_envio_versao_final: periodo.prazo_envio_versao_final,
    })
    setErros({})
    setFormAberto(true)
  }

  function campo(nome: keyof FormPeriodo) {
    return (valor: string) => setForm({ ...form, [nome]: valor })
  }

  async function salvar(evento?: FormEvent) {
    evento?.preventDefault()
    const novosErros = validarPeriodo(form)
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0) return

    const dados = { ...form, descricao: form.descricao.trim() }
    setSalvando(true)
    try {
      if (editando === null) await periodoService.criar(dados)
      else await periodoService.atualizar(editando, dados)
      setFormAberto(false)
      setMensagem({ variante: 'success', texto: 'Período salvo.' })
      setRecarga((n) => n + 1)
    } catch {
      setMensagem({ variante: 'danger', texto: 'Não foi possível salvar o período.' })
      setFormAberto(false)
    } finally {
      setSalvando(false)
    }
  }

  async function confirmarExclusao() {
    if (!excluindo) return
    try {
      await periodoService.excluir(excluindo.id)
      setExcluindo(null)
      setMensagem({ variante: 'success', texto: 'Período excluído.' })
      setRecarga((n) => n + 1)
    } catch (e) {
      // O motivo (ex.: período com TCCs) aparece dentro do modal.
      setErroExcluir(e instanceof RegraError ? e.message : 'Não foi possível excluir o período.')
    }
  }

  function abrirExclusao(periodo: PeriodoLetivo) {
    setErroExcluir('')
    setExcluindo(periodo)
  }

  const botaoNovo = <Button onClick={abrirNovo}>Cadastrar período</Button>

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Períodos letivos</h1>
        {periodos.length > 0 && <Button onClick={abrirNovo}>+ Novo período</Button>}
      </div>

      {mensagem && (
        <Alert variante={mensagem.variante} onFechar={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}

      {carregando ? (
        <Spinner mensagem="Carregando períodos…" />
      ) : (
        <Table
          legenda="Períodos letivos"
          linhas={periodos}
          chave={(p) => p.id}
          vazio={<EstadoVazio mensagem="Nenhum período cadastrado." acao={botaoNovo} />}
          colunas={[
            { cabecalho: 'Descrição', render: (p) => p.descricao },
            {
              cabecalho: 'Agendamento',
              render: (p) => `${formatarData(p.inicio_agendamento)} a ${formatarData(p.fim_agendamento)}`,
            },
            { cabecalho: 'Prazo pré-banca', render: (p) => formatarData(p.prazo_envio_pre_banca) },
            { cabecalho: 'Prazo versão final', render: (p) => formatarData(p.prazo_envio_versao_final) },
            {
              cabecalho: 'Ações',
              alinhamento: 'end',
              render: (p) => (
                <div className="d-flex gap-2 justify-content-end">
                  <Button variante="outline-primary" tamanho="sm" onClick={() => abrirEdicao(p)}>
                    Editar
                  </Button>
                  <Button variante="outline-danger" tamanho="sm" onClick={() => abrirExclusao(p)}>
                    Excluir
                  </Button>
                </div>
              ),
            },
          ]}
        />
      )}

      <Modal
        aberto={formAberto}
        titulo={editando === null ? 'Novo período' : 'Editar período'}
        onFechar={() => setFormAberto(false)}
        rodape={
          <>
            <Button variante="secondary" onClick={() => setFormAberto(false)}>
              Cancelar
            </Button>
            <Button carregando={salvando} onClick={() => salvar()}>
              Salvar
            </Button>
          </>
        }
      >
        <form onSubmit={salvar} noValidate>
          <Input
            rotulo="Descrição"
            nome="descricao"
            valor={form.descricao}
            onChange={campo('descricao')}
            erro={erros.descricao}
            placeholder="Ex.: 2026-2"
            obrigatorio
          />
          <Input
            rotulo="Início do agendamento"
            nome="inicio_agendamento"
            tipo="date"
            valor={form.inicio_agendamento}
            onChange={campo('inicio_agendamento')}
            erro={erros.inicio_agendamento}
            obrigatorio
          />
          <Input
            rotulo="Fim do agendamento"
            nome="fim_agendamento"
            tipo="date"
            valor={form.fim_agendamento}
            onChange={campo('fim_agendamento')}
            erro={erros.fim_agendamento}
            obrigatorio
          />
          <Input
            rotulo="Prazo de envio do pré-banca"
            nome="prazo_envio_pre_banca"
            tipo="date"
            valor={form.prazo_envio_pre_banca}
            onChange={campo('prazo_envio_pre_banca')}
            erro={erros.prazo_envio_pre_banca}
            ajuda="Informativo: não bloqueia o envio."
            obrigatorio
          />
          <Input
            rotulo="Prazo de envio da versão final"
            nome="prazo_envio_versao_final"
            tipo="date"
            valor={form.prazo_envio_versao_final}
            onChange={campo('prazo_envio_versao_final')}
            erro={erros.prazo_envio_versao_final}
            ajuda="Informativo: não bloqueia o envio."
            obrigatorio
          />
        </form>
      </Modal>

      <Modal
        aberto={excluindo !== null}
        titulo="Excluir período?"
        onFechar={() => setExcluindo(null)}
        rodape={
          <>
            <Button variante="secondary" onClick={() => setExcluindo(null)}>
              Cancelar
            </Button>
            <Button variante="danger" onClick={confirmarExclusao}>
              Excluir
            </Button>
          </>
        }
      >
        {erroExcluir && <Alert variante="danger">{erroExcluir}</Alert>}
        <p className="mb-0">Excluir o período {excluindo?.descricao}? Esta ação não pode ser desfeita.</p>
      </Modal>
    </>
  )
}
