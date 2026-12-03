import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Input } from '../components/Input'
import { Select } from '../components/Select'
import { Spinner } from '../components/Spinner'
import { TextArea } from '../components/TextArea'
import { useAuth } from '../context/authContexto'
import type { PeriodoLetivo } from '../models'
import { validarTcc, type FormTcc } from '../models/regras/validacoes'
import { RegraError } from '../services/erros'
import { periodoService } from '../services/periodoService'
import { professorService, type ProfessorComUsuario } from '../services/professorService'
import { tccService } from '../services/tccService'

const FORM_VAZIO: FormTcc = {
  titulo: '',
  resumo: '',
  palavras_chave: '',
  orientadorId: '',
  coorientadorId: '',
  periodoId: '',
}

export default function CadastrarTcc() {
  const { usuario } = useAuth()
  const navigate = useNavigate()

  const [professores, setProfessores] = useState<ProfessorComUsuario[]>([])
  const [periodos, setPeriodos] = useState<PeriodoLetivo[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')

  const [form, setForm] = useState<FormTcc>(FORM_VAZIO)
  const [erros, setErros] = useState<Partial<Record<keyof FormTcc, string>>>({})
  const [mensagem, setMensagem] = useState('')
  const [salvando, setSalvando] = useState(false)

  // Orientadores e períodos para os Selects.
  useEffect(() => {
    Promise.all([professorService.listarComUsuario(), periodoService.listar()])
      .then(([listaProfessores, listaPeriodos]) => {
        setProfessores(listaProfessores)
        setPeriodos(listaPeriodos)
      })
      .catch(() => setErroCarga('Não foi possível carregar professores e períodos. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }, [])

  function mudar(campo: keyof FormTcc, valor: string) {
    setForm({ ...form, [campo]: valor })
  }

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setMensagem('')

    const encontrados = validarTcc(form)
    setErros(encontrados)
    if (Object.keys(encontrados).length > 0) {
      setMensagem('Corrija os campos destacados.')
      return
    }
    if (usuario?.alunoId === undefined) {
      setMensagem('Seu usuário não está vinculado a um aluno.')
      return
    }

    setSalvando(true)
    try {
      await tccService.cadastrar(form, usuario.alunoId)
      navigate('/aluno', { state: { sucesso: 'TCC cadastrado com sucesso.' } })
    } catch (e) {
      setMensagem(e instanceof RegraError ? e.message : 'Não foi possível cadastrar o TCC.')
      setSalvando(false)
    }
  }

  const opcoesProfessor = professores.map((p) => ({ valor: String(p.id), rotulo: p.usuario.nome }))
  const opcoesPeriodo = periodos.map((p) => ({ valor: String(p.id), rotulo: p.descricao }))

  if (carregando) return <Spinner mensagem="Carregando…" />

  return (
    <>
      <h1 className="h3 mb-3">Cadastrar TCC</h1>
      {erroCarga && <Alert variante="danger">{erroCarga}</Alert>}
      {mensagem && <Alert variante="danger">{mensagem}</Alert>}

      {!erroCarga && (
        <Card>
          <form onSubmit={enviar} noValidate>
            <Input rotulo="Título" nome="titulo" valor={form.titulo} onChange={(v) => mudar('titulo', v)} erro={erros.titulo} obrigatorio />
            <TextArea rotulo="Resumo" nome="resumo" valor={form.resumo} onChange={(v) => mudar('resumo', v)} erro={erros.resumo} obrigatorio />
            <Input
              rotulo="Palavras-chave"
              nome="palavras_chave"
              valor={form.palavras_chave}
              onChange={(v) => mudar('palavras_chave', v)}
              erro={erros.palavras_chave}
              obrigatorio
            />
            <Select
              rotulo="Período letivo"
              nome="periodoId"
              opcoes={opcoesPeriodo}
              valor={form.periodoId}
              onChange={(v) => mudar('periodoId', v)}
              erro={erros.periodoId}
              obrigatorio
            />
            <Select
              rotulo="Orientador"
              nome="orientadorId"
              opcoes={opcoesProfessor}
              valor={form.orientadorId}
              onChange={(v) => mudar('orientadorId', v)}
              erro={erros.orientadorId}
              obrigatorio
            />
            <Select
              rotulo="Coorientador (opcional)"
              nome="coorientadorId"
              opcoes={opcoesProfessor}
              valor={form.coorientadorId}
              onChange={(v) => mudar('coorientadorId', v)}
              erro={erros.coorientadorId}
              placeholder="Nenhum"
            />
            <div className="d-flex gap-2">
              <Button variante="secondary" onClick={() => navigate('/aluno')}>
                Cancelar
              </Button>
              <Button tipo="submit" carregando={salvando}>
                {salvando ? 'Salvando…' : 'Salvar TCC'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </>
  )
}
