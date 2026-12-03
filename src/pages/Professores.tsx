import { useEffect, useState } from 'react'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { EstadoVazio } from '../components/EstadoVazio'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { Select } from '../components/Select'
import { Table } from '../components/Table'
import { TITULACOES } from '../models'
import { validarProfessor, type FormProfessor } from '../models/regras/validacoes'
import { RegraError } from '../services/erros'
import { professorService, type ProfessorComUsuario } from '../services/professorService'

const FORM_VAZIO: FormProfessor = {
  nome: '',
  email: '',
  senha: '123', // senha inicial padrão do seed, editável
  siape: '',
  titulacao: '',
  area_atuacao: '',
  externo: false,
  instituicao_origem: '',
}

const OPCOES_TITULACAO = TITULACOES.map((t) => ({ valor: t, rotulo: t.charAt(0) + t.slice(1).toLowerCase() }))

export default function Professores() {
  const [professores, setProfessores] = useState<ProfessorComUsuario[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')
  const [sucesso, setSucesso] = useState('')

  const [formAberto, setFormAberto] = useState(false)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [form, setForm] = useState<FormProfessor>(FORM_VAZIO)
  const [erros, setErros] = useState<Partial<Record<keyof FormProfessor, string>>>({})
  const [erroForm, setErroForm] = useState('')
  const [salvando, setSalvando] = useState(false)

  const [excluindo, setExcluindo] = useState<ProfessorComUsuario | null>(null)
  const [erroExcluir, setErroExcluir] = useState('')
  const [apagando, setApagando] = useState(false)

  function carregar() {
    return professorService
      .listarComUsuario()
      .then((lista) => {
        setProfessores(lista)
        setErroCarga('')
      })
      .catch(() => setErroCarga('Não foi possível carregar os professores. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }

  useEffect(() => {
    carregar()
  }, [])

  function mudar<K extends keyof FormProfessor>(campo: K, valor: FormProfessor[K]) {
    setForm({ ...form, [campo]: valor })
  }

  function abrirNovo() {
    setEditandoId(null)
    setForm(FORM_VAZIO)
    setErros({})
    setErroForm('')
    setFormAberto(true)
  }

  function abrirEdicao(p: ProfessorComUsuario) {
    setEditandoId(p.id)
    setForm({
      nome: p.usuario.nome,
      email: p.usuario.email,
      senha: '', // vazio mantém a senha atual
      siape: p.siape,
      titulacao: p.titulacao,
      area_atuacao: p.area_atuacao,
      externo: p.externo,
      instituicao_origem: p.instituicao_origem ?? '',
    })
    setErros({})
    setErroForm('')
    setFormAberto(true)
  }

  async function salvar() {
    // Na edição a senha é opcional; usa um valor qualquer só para a validação passar.
    const encontrados = validarProfessor(editandoId === null ? form : { ...form, senha: form.senha || 'x' })
    setErros(encontrados)
    if (Object.keys(encontrados).length > 0) {
      setErroForm('Corrija os campos destacados.')
      return
    }

    setSalvando(true)
    setErroForm('')
    try {
      if (editandoId === null) await professorService.cadastrar(form)
      else await professorService.atualizar(editandoId, form)
      setFormAberto(false)
      setSucesso(editandoId === null ? 'Professor cadastrado.' : 'Professor atualizado.')
      await carregar()
    } catch (e) {
      const mensagem = e instanceof RegraError ? e.message : 'Não foi possível salvar o professor.'
      setErroForm(mensagem)
      // Destaca o campo quando o erro é de SIAPE ou e-mail repetidos.
      if (mensagem.includes('SIAPE')) setErros({ siape: mensagem })
      else if (mensagem.includes('e-mail')) setErros({ email: mensagem })
    } finally {
      setSalvando(false)
    }
  }

  async function confirmarExclusao() {
    if (!excluindo) return
    setApagando(true)
    setErroExcluir('')
    try {
      await professorService.excluir(excluindo.id)
      setExcluindo(null)
      setSucesso('Professor excluído.')
      await carregar()
    } catch (e) {
      setErroExcluir(e instanceof RegraError ? e.message : 'Não foi possível excluir o professor.')
    } finally {
      setApagando(false)
    }
  }

  const colunas = [
    { cabecalho: 'Nome', render: (p: ProfessorComUsuario) => p.usuario.nome },
    { cabecalho: 'SIAPE', render: (p: ProfessorComUsuario) => p.siape },
    { cabecalho: 'Titulação', render: (p: ProfessorComUsuario) => p.titulacao },
    { cabecalho: 'Área', render: (p: ProfessorComUsuario) => p.area_atuacao },
    {
      cabecalho: 'Externo',
      render: (p: ProfessorComUsuario) =>
        p.externo ? (
          <>
            <Badge variante="indigo">Externo</Badge> {p.instituicao_origem}
          </>
        ) : (
          'Não'
        ),
    },
    {
      cabecalho: 'Ações',
      alinhamento: 'end' as const,
      render: (p: ProfessorComUsuario) => (
        <div className="d-flex justify-content-end gap-2">
          <Button variante="outline-secondary" tamanho="sm" rotuloAcessivel={`Editar ${p.usuario.nome}`} onClick={() => abrirEdicao(p)}>
            <i className="bi bi-pencil" aria-hidden="true" />
          </Button>
          <Button
            variante="outline-danger"
            tamanho="sm"
            rotuloAcessivel={`Excluir ${p.usuario.nome}`}
            onClick={() => {
              setErroExcluir('')
              setExcluindo(p)
            }}
          >
            <i className="bi bi-trash" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ]

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h3 mb-0">Professores</h1>
        <Button onClick={abrirNovo}>+ Novo professor</Button>
      </div>

      {sucesso && (
        <Alert variante="success" onFechar={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}
      {erroCarga && (
        <Alert variante="danger">
          {erroCarga}{' '}
          <Button
            variante="outline-danger"
            tamanho="sm"
            onClick={() => {
              setCarregando(true)
              carregar()
            }}
          >
            Tentar de novo
          </Button>
        </Alert>
      )}

      {!erroCarga && (
        <Table
          colunas={colunas}
          linhas={professores}
          chave={(p) => p.id}
          legenda="Professores"
          carregando={carregando}
          vazio={<EstadoVazio mensagem="Nenhum professor cadastrado." acao={<Button onClick={abrirNovo}>Cadastrar professor</Button>} />}
        />
      )}

      <Modal
        aberto={formAberto}
        titulo={editandoId === null ? 'Novo professor' : 'Editar professor'}
        onFechar={() => setFormAberto(false)}
        rodape={
          <>
            <Button variante="secondary" onClick={() => setFormAberto(false)}>
              Cancelar
            </Button>
            <Button carregando={salvando} onClick={salvar}>
              {salvando ? 'Salvando…' : 'Salvar'}
            </Button>
          </>
        }
      >
        {erroForm && <Alert variante="danger">{erroForm}</Alert>}
        <Input rotulo="Nome" nome="nome" valor={form.nome} onChange={(v) => mudar('nome', v)} erro={erros.nome} obrigatorio />
        <Input rotulo="E-mail" nome="email" tipo="email" valor={form.email} onChange={(v) => mudar('email', v)} erro={erros.email} obrigatorio />
        <Input
          rotulo="Senha"
          nome="senha"
          tipo="password"
          valor={form.senha}
          onChange={(v) => mudar('senha', v)}
          erro={erros.senha}
          obrigatorio={editandoId === null}
          ajuda={editandoId === null ? undefined : 'Deixe em branco para manter a senha atual.'}
        />
        <Input rotulo="SIAPE" nome="siape" valor={form.siape} onChange={(v) => mudar('siape', v)} erro={erros.siape} obrigatorio />
        <Select
          rotulo="Titulação"
          nome="titulacao"
          opcoes={OPCOES_TITULACAO}
          valor={form.titulacao}
          onChange={(v) => mudar('titulacao', v)}
          erro={erros.titulacao}
          obrigatorio
        />
        <Input
          rotulo="Área de atuação"
          nome="area_atuacao"
          valor={form.area_atuacao}
          onChange={(v) => mudar('area_atuacao', v)}
          erro={erros.area_atuacao}
          obrigatorio
        />
        <div className="form-check form-switch mb-3">
          <input
            id="externo"
            type="checkbox"
            className="form-check-input"
            checked={form.externo}
            onChange={(e) => mudar('externo', e.target.checked)}
          />
          <label htmlFor="externo" className="form-check-label">
            Professor externo
          </label>
        </div>
        {form.externo && (
          <Input
            rotulo="Instituição de origem"
            nome="instituicao_origem"
            valor={form.instituicao_origem}
            onChange={(v) => mudar('instituicao_origem', v)}
            erro={erros.instituicao_origem}
            obrigatorio
          />
        )}
      </Modal>

      <Modal
        aberto={excluindo !== null}
        titulo="Excluir professor"
        onFechar={() => setExcluindo(null)}
        rodape={
          <>
            <Button variante="secondary" onClick={() => setExcluindo(null)}>
              Cancelar
            </Button>
            <Button variante="danger" carregando={apagando} onClick={confirmarExclusao}>
              {apagando ? 'Excluindo…' : 'Excluir'}
            </Button>
          </>
        }
      >
        {erroExcluir && <Alert variante="danger">{erroExcluir}</Alert>}
        <p className="mb-0">Excluir o professor {excluindo?.usuario.nome}? Esta ação não pode ser desfeita.</p>
      </Modal>
    </>
  )
}
