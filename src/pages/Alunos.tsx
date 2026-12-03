import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { EstadoVazio } from '../components/EstadoVazio'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { Select } from '../components/Select'
import { Table } from '../components/Table'
import type { Curso } from '../models'
import { validarAluno, type Erros, type FormAluno } from '../models/regras/validacoes'
import { alunoService, type AlunoComUsuario } from '../services/alunoService'
import { cursoService } from '../services/cursoService'
import { RegraError } from '../services/erros'

const FORM_VAZIO: FormAluno = { nome: '', email: '', senha: '123', matricula: '', cursoId: '' }

export default function Alunos() {
  const [alunos, setAlunos] = useState<AlunoComUsuario[]>([])
  const [cursos, setCursos] = useState<Curso[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')
  const [sucesso, setSucesso] = useState('')

  const [formAberto, setFormAberto] = useState(false)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [form, setForm] = useState<FormAluno>(FORM_VAZIO)
  const [erros, setErros] = useState<Erros<FormAluno>>({})
  const [erroForm, setErroForm] = useState('')
  const [salvando, setSalvando] = useState(false)

  const [excluindo, setExcluindo] = useState<AlunoComUsuario | null>(null)
  const [erroExcluir, setErroExcluir] = useState('')
  const [apagando, setApagando] = useState(false)

  function carregar() {
    return Promise.all([alunoService.listarComUsuario(), cursoService.listar()])
      .then(([listaAlunos, listaCursos]) => {
        setAlunos(listaAlunos)
        setCursos(listaCursos)
        setErroCarga('')
      })
      .catch(() => setErroCarga('Não foi possível carregar os alunos. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }

  useEffect(() => {
    carregar()
  }, [])

  function mudar(campo: keyof FormAluno, valor: string) {
    setForm({ ...form, [campo]: valor })
  }

  function abrirNovo() {
    setEditandoId(null)
    setForm(FORM_VAZIO)
    setErros({})
    setErroForm('')
    setFormAberto(true)
  }

  function abrirEdicao(a: AlunoComUsuario) {
    setEditandoId(a.id)
    setForm({
      nome: a.usuario.nome,
      email: a.usuario.email,
      senha: '', // vazio mantém a senha atual
      matricula: a.matricula,
      cursoId: String(a.cursoId),
    })
    setErros({})
    setErroForm('')
    setFormAberto(true)
  }

  async function salvar() {
    // Na edição a senha é opcional; usa um valor qualquer só para a validação passar.
    const encontrados = validarAluno(editandoId === null ? form : { ...form, senha: form.senha || 'x' })
    setErros(encontrados)
    if (Object.keys(encontrados).length > 0) {
      setErroForm('Corrija os campos destacados.')
      return
    }

    setSalvando(true)
    setErroForm('')
    try {
      if (editandoId === null) await alunoService.cadastrar(form)
      else await alunoService.atualizar(editandoId, form)
      setFormAberto(false)
      setSucesso(editandoId === null ? 'Aluno cadastrado.' : 'Aluno atualizado.')
      await carregar()
    } catch (e) {
      const mensagem = e instanceof RegraError ? e.message : 'Não foi possível salvar o aluno.'
      setErroForm(mensagem)
      // Destaca o campo quando a matrícula ou o e-mail já existem.
      if (mensagem.includes('matrícula')) setErros({ matricula: mensagem })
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
      await alunoService.excluir(excluindo.id)
      setExcluindo(null)
      setSucesso('Aluno excluído.')
      await carregar()
    } catch (e) {
      setErroExcluir(e instanceof RegraError ? e.message : 'Não foi possível excluir o aluno.')
    } finally {
      setApagando(false)
    }
  }

  const colunas = [
    { cabecalho: 'Nome', render: (a: AlunoComUsuario) => a.usuario.nome },
    { cabecalho: 'E-mail', render: (a: AlunoComUsuario) => a.usuario.email },
    { cabecalho: 'Matrícula', render: (a: AlunoComUsuario) => a.matricula },
    { cabecalho: 'Curso', render: (a: AlunoComUsuario) => a.curso?.nome ?? '—' },
    {
      cabecalho: 'Ações',
      alinhamento: 'end' as const,
      render: (a: AlunoComUsuario) => (
        <div className="d-flex justify-content-end gap-2">
          <Button variante="outline-secondary" tamanho="sm" rotuloAcessivel={`Editar ${a.usuario.nome}`} onClick={() => abrirEdicao(a)}>
            <i className="bi bi-pencil" aria-hidden="true" />
          </Button>
          <Button
            variante="outline-danger"
            tamanho="sm"
            rotuloAcessivel={`Excluir ${a.usuario.nome}`}
            onClick={() => {
              setErroExcluir('')
              setExcluindo(a)
            }}
          >
            <i className="bi bi-trash" aria-hidden="true" />
          </Button>
        </div>
      ),
    },
  ]

  const semCursos = !carregando && !erroCarga && cursos.length === 0

  return (
    <>
      <div className="d-flex align-items-center justify-content-between mb-3">
        <h1 className="h3 mb-0">Alunos</h1>
        <Button desabilitado={semCursos} onClick={abrirNovo}>
          + Novo aluno
        </Button>
      </div>

      {sucesso && (
        <Alert variante="success" onFechar={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}
      {semCursos && (
        <Alert variante="warning">
          Cadastre um curso antes de cadastrar alunos. <Link to="/coordenador/cursos">Ir para Cursos</Link>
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
          linhas={alunos}
          chave={(a) => a.id}
          legenda="Alunos"
          carregando={carregando}
          vazio={<EstadoVazio mensagem="Nenhum aluno cadastrado." acao={semCursos ? undefined : <Button onClick={abrirNovo}>Cadastrar aluno</Button>} />}
        />
      )}

      <Modal
        aberto={formAberto}
        titulo={editandoId === null ? 'Novo aluno' : 'Editar aluno'}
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
        <Input rotulo="Matrícula" nome="matricula" valor={form.matricula} onChange={(v) => mudar('matricula', v)} erro={erros.matricula} obrigatorio />
        <Select
          rotulo="Curso"
          nome="cursoId"
          opcoes={cursos.map((c) => ({ valor: String(c.id), rotulo: c.nome }))}
          valor={form.cursoId}
          onChange={(v) => mudar('cursoId', v)}
          erro={erros.cursoId}
          obrigatorio
        />
      </Modal>

      <Modal
        aberto={excluindo !== null}
        titulo="Excluir aluno"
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
        <p className="mb-0">Excluir o aluno {excluindo?.usuario.nome}? Esta ação não pode ser desfeita.</p>
      </Modal>
    </>
  )
}
