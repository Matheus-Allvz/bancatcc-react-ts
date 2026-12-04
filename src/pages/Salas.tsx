import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { EstadoVazio } from '../components/EstadoVazio'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { Spinner } from '../components/Spinner'
import { Table } from '../components/Table'
import type { Sala } from '../models'
import { validarSala } from '../models/regras/validacoes'
import type { Erros, FormSala } from '../models/regras/validacoes'
import { RegraError } from '../services/erros'
import { salaService } from '../services/salaService'

interface Mensagem {
  variante: 'success' | 'danger'
  texto: string
}

const FORM_VAZIO: FormSala = { nome: '', bloco: '', capacidade: '' }

export default function Salas() {
  const [salas, setSalas] = useState<Sala[]>([])
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState<Mensagem | null>(null)

  // Formulário (criar/editar). editando = id da sala, ou null para nova.
  const [formAberto, setFormAberto] = useState(false)
  const [editando, setEditando] = useState<number | null>(null)
  const [form, setForm] = useState<FormSala>(FORM_VAZIO)
  const [projetor, setProjetor] = useState(false)
  const [erros, setErros] = useState<Erros<FormSala>>({})
  const [salvando, setSalvando] = useState(false)

  // Exclusão
  const [excluindo, setExcluindo] = useState<Sala | null>(null)
  const [erroExcluir, setErroExcluir] = useState('')

  // Para recarregar a lista depois de salvar ou excluir, basta somar 1 a este contador.
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    salaService
      .listar()
      .then(setSalas)
      .catch(() => setMensagem({ variante: 'danger', texto: 'Não foi possível carregar as salas.' }))
      .finally(() => setCarregando(false))
  }, [recarga])

  function abrirNova() {
    setEditando(null)
    setForm(FORM_VAZIO)
    setProjetor(false)
    setErros({})
    setFormAberto(true)
  }

  function abrirEdicao(sala: Sala) {
    setEditando(sala.id)
    setForm({ nome: sala.nome, bloco: sala.bloco, capacidade: String(sala.capacidade) })
    setProjetor(sala.possui_projetor)
    setErros({})
    setFormAberto(true)
  }

  function campo(nome: keyof FormSala) {
    return (valor: string) => setForm({ ...form, [nome]: valor })
  }

  async function salvar(evento?: FormEvent) {
    evento?.preventDefault()
    const novosErros = validarSala(form)
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0) return

    const dados = {
      nome: form.nome.trim(),
      bloco: form.bloco.trim(),
      capacidade: Number(form.capacidade),
      possui_projetor: projetor,
    }
    setSalvando(true)
    try {
      if (editando === null) await salaService.criar(dados)
      else await salaService.atualizar(editando, dados)
      setFormAberto(false)
      setMensagem({ variante: 'success', texto: 'Sala salva.' })
      setRecarga((n) => n + 1)
    } catch {
      setMensagem({ variante: 'danger', texto: 'Não foi possível salvar a sala.' })
      setFormAberto(false)
    } finally {
      setSalvando(false)
    }
  }

  function abrirExclusao(sala: Sala) {
    setErroExcluir('')
    setExcluindo(sala)
  }

  async function confirmarExclusao() {
    if (!excluindo) return
    try {
      await salaService.excluir(excluindo.id)
      setExcluindo(null)
      setMensagem({ variante: 'success', texto: 'Sala excluída.' })
      setRecarga((n) => n + 1)
    } catch (e) {
      // O motivo (ex.: sala usada por bancas) aparece dentro do modal.
      setErroExcluir(e instanceof RegraError ? e.message : 'Não foi possível excluir a sala.')
    }
  }

  const botaoNova = <Button onClick={abrirNova}>Cadastrar sala</Button>

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Salas</h1>
        {salas.length > 0 && <Button onClick={abrirNova}>+ Nova sala</Button>}
      </div>

      {mensagem && (
        <Alert variante={mensagem.variante} onFechar={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}

      {carregando ? (
        <Spinner mensagem="Carregando salas…" />
      ) : (
        <Table
          legenda="Salas"
          linhas={salas}
          chave={(s) => s.id}
          vazio={<EstadoVazio mensagem="Nenhuma sala cadastrada." acao={botaoNova} />}
          colunas={[
            { cabecalho: 'Nome', render: (s) => s.nome },
            { cabecalho: 'Bloco', render: (s) => s.bloco },
            { cabecalho: 'Capacidade', render: (s) => s.capacidade },
            { cabecalho: 'Projetor', render: (s) => (s.possui_projetor ? 'Sim' : 'Não') },
            {
              cabecalho: 'Ações',
              alinhamento: 'end',
              render: (s) => (
                <div className="d-flex gap-2 justify-content-end">
                  <Button variante="outline-primary" tamanho="sm" onClick={() => abrirEdicao(s)}>
                    Editar
                  </Button>
                  <Button variante="outline-danger" tamanho="sm" onClick={() => abrirExclusao(s)}>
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
        titulo={editando === null ? 'Nova sala' : 'Editar sala'}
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
        <form id="form-sala" onSubmit={salvar} noValidate>
          <Input rotulo="Nome" nome="nome" valor={form.nome} onChange={campo('nome')} erro={erros.nome} obrigatorio />
          <Input rotulo="Bloco" nome="bloco" valor={form.bloco} onChange={campo('bloco')} erro={erros.bloco} obrigatorio />
          <Input
            rotulo="Capacidade"
            nome="capacidade"
            tipo="number"
            valor={form.capacidade}
            onChange={campo('capacidade')}
            erro={erros.capacidade}
            obrigatorio
          />
          <div className="form-check form-switch">
            <input
              className="form-check-input"
              type="checkbox"
              role="switch"
              id="possui_projetor"
              checked={projetor}
              onChange={(e) => setProjetor(e.target.checked)}
            />
            <label className="form-check-label" htmlFor="possui_projetor">
              Possui projetor
            </label>
          </div>
        </form>
      </Modal>

      <Modal
        aberto={excluindo !== null}
        titulo="Excluir sala?"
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
        <p className="mb-0">Excluir a sala {excluindo?.nome}? Esta ação não pode ser desfeita.</p>
      </Modal>
    </>
  )
}
