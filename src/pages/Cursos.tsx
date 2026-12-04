import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { EstadoVazio } from '../components/EstadoVazio'
import { Input } from '../components/Input'
import { Modal } from '../components/Modal'
import { Select } from '../components/Select'
import { Spinner } from '../components/Spinner'
import { Table } from '../components/Table'
import type { Curso, Usuario } from '../models'
import { validarCurso } from '../models/regras/validacoes'
import type { Erros, FormCurso } from '../models/regras/validacoes'
import { cursoService } from '../services/cursoService'
import { RegraError } from '../services/erros'
import { usuarioService } from '../services/usuarioService'

interface Mensagem {
  variante: 'success' | 'danger'
  texto: string
}

const FORM_VAZIO: FormCurso = { nome: '', codigo: '', coordenadorId: '' }

export default function Cursos() {
  const [cursos, setCursos] = useState<Curso[]>([])
  const [coordenadores, setCoordenadores] = useState<Usuario[]>([])
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState<Mensagem | null>(null)

  // Formulário (criar/editar). editando = id do curso, ou null para novo.
  const [formAberto, setFormAberto] = useState(false)
  const [editando, setEditando] = useState<number | null>(null)
  const [form, setForm] = useState<FormCurso>(FORM_VAZIO)
  const [erros, setErros] = useState<Erros<FormCurso>>({})
  const [salvando, setSalvando] = useState(false)

  // Exclusão
  const [excluindo, setExcluindo] = useState<Curso | null>(null)

  // Para recarregar a lista depois de salvar ou excluir, basta somar 1 a este contador.
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    Promise.all([cursoService.listar(), usuarioService.listar()])
      .then(([listaCursos, usuarios]) => {
        setCursos(listaCursos)
        setCoordenadores(usuarios.filter((u) => u.perfil === 'COORDENADOR' && u.ativo))
      })
      .catch(() => setMensagem({ variante: 'danger', texto: 'Não foi possível carregar os cursos.' }))
      .finally(() => setCarregando(false))
  }, [recarga])

  function abrirNovo() {
    setEditando(null)
    setForm(FORM_VAZIO)
    setErros({})
    setFormAberto(true)
  }

  function abrirEdicao(curso: Curso) {
    setEditando(curso.id)
    setForm({ nome: curso.nome, codigo: curso.codigo, coordenadorId: String(curso.coordenadorId) })
    setErros({})
    setFormAberto(true)
  }

  function campo(nome: keyof FormCurso) {
    return (valor: string) => setForm({ ...form, [nome]: valor })
  }

  async function salvar(evento?: FormEvent) {
    evento?.preventDefault()
    const novosErros = validarCurso(form)
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0) return

    const dados = { nome: form.nome.trim(), codigo: form.codigo.trim(), coordenadorId: Number(form.coordenadorId) }
    setSalvando(true)
    try {
      if (editando === null) await cursoService.criar(dados)
      else await cursoService.atualizar(editando, dados)
      setFormAberto(false)
      setMensagem({ variante: 'success', texto: 'Curso salvo.' })
      setRecarga((n) => n + 1)
    } catch (e) {
      if (e instanceof RegraError) {
        // Código repetido aparece no campo; o resto fica no topo do formulário.
        if (e.message.includes('código')) setErros({ codigo: e.message })
        else setErros({ coordenadorId: e.message })
      } else {
        setFormAberto(false)
        setMensagem({ variante: 'danger', texto: 'Não foi possível salvar o curso.' })
      }
    }
    setSalvando(false)
  }

  async function confirmarExclusao() {
    if (!excluindo) return
    try {
      await cursoService.excluir(excluindo.id)
      setMensagem({ variante: 'success', texto: 'Curso excluído.' })
      setRecarga((n) => n + 1)
    } catch (e) {
      setMensagem({
        variante: 'danger',
        texto: e instanceof RegraError ? e.message : 'Não foi possível excluir o curso.',
      })
    }
    setExcluindo(null)
  }

  const nomeCoordenador = (id: number) => coordenadores.find((u) => u.id === id)?.nome ?? '—'
  const botaoNovo = <Button onClick={abrirNovo}>Cadastrar curso</Button>

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Cursos</h1>
        {cursos.length > 0 && <Button onClick={abrirNovo}>+ Novo curso</Button>}
      </div>

      {mensagem && (
        <Alert variante={mensagem.variante} onFechar={() => setMensagem(null)}>
          {mensagem.texto}
        </Alert>
      )}

      {carregando ? (
        <Spinner mensagem="Carregando cursos…" />
      ) : (
        <Table
          legenda="Cursos"
          linhas={cursos}
          chave={(c) => c.id}
          vazio={<EstadoVazio mensagem="Nenhum curso cadastrado." acao={botaoNovo} />}
          colunas={[
            { cabecalho: 'Nome', render: (c) => c.nome },
            { cabecalho: 'Código', render: (c) => c.codigo },
            { cabecalho: 'Coordenador', render: (c) => nomeCoordenador(c.coordenadorId) },
            {
              cabecalho: 'Ações',
              alinhamento: 'end',
              render: (c) => (
                <div className="d-flex gap-2 justify-content-end">
                  <Button variante="outline-primary" tamanho="sm" onClick={() => abrirEdicao(c)}>
                    Editar
                  </Button>
                  <Button variante="outline-danger" tamanho="sm" onClick={() => setExcluindo(c)}>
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
        titulo={editando === null ? 'Novo curso' : 'Editar curso'}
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
          <Input rotulo="Nome" nome="nome" valor={form.nome} onChange={campo('nome')} erro={erros.nome} obrigatorio />
          <Input
            rotulo="Código"
            nome="codigo"
            valor={form.codigo}
            onChange={campo('codigo')}
            erro={erros.codigo}
            obrigatorio
          />
          <Select
            rotulo="Coordenador responsável"
            nome="coordenadorId"
            opcoes={coordenadores.map((u) => ({ valor: String(u.id), rotulo: u.nome }))}
            valor={form.coordenadorId}
            onChange={campo('coordenadorId')}
            erro={erros.coordenadorId}
            obrigatorio
          />
        </form>
      </Modal>

      <Modal
        aberto={excluindo !== null}
        titulo="Excluir curso?"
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
        Excluir o curso {excluindo?.nome}? Esta ação não pode ser desfeita.
      </Modal>
    </>
  )
}
