import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { FileInput } from '../components/FileInput'
import { Select } from '../components/Select'
import { Spinner } from '../components/Spinner'
import { useAuth } from '../context/authContexto'
import type { Tcc, TipoArquivo } from '../models'
import { validarArquivoPdf } from '../models/regras/arquivo'
import { arquivoService } from '../services/arquivoService'
import { tccService } from '../services/tccService'

const TIPOS = [
  { valor: 'PRE_BANCA', rotulo: 'Pré-banca' },
  { valor: 'VERSAO_CORRIGIDA', rotulo: 'Versão corrigida' },
  { valor: 'VERSAO_FINAL', rotulo: 'Versão final' },
]

export default function EnvioPdf() {
  const { tccId } = useParams()
  const { usuario } = useAuth()
  const navigate = useNavigate()

  const [tcc, setTcc] = useState<Tcc | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState('')

  const [tipo, setTipo] = useState('')
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [erroTipo, setErroTipo] = useState('')
  const [erroArquivo, setErroArquivo] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    tccService
      .buscarPorId(Number(tccId))
      .then(setTcc)
      .catch(() => setMensagem('Não foi possível carregar o TCC.'))
      .finally(() => setCarregando(false))
  }, [tccId])

  if (carregando) return <Spinner mensagem="Carregando…" />
  if (!tcc || tcc.alunoId !== usuario?.alunoId) {
    return <Alert variante="danger">{mensagem || 'Este TCC não foi encontrado para o seu usuário.'}</Alert>
  }

  const voltar = () => navigate(`/aluno/tccs/${tcc.id}`)

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    setMensagem('')

    const novoErroTipo = tipo === '' ? 'Selecione o tipo da versão.' : ''
    let novoErroArquivo = ''
    if (!arquivo) {
      novoErroArquivo = 'Selecione um arquivo PDF.'
    } else {
      const validacao = validarArquivoPdf(arquivo)
      if (!validacao.valido) novoErroArquivo = validacao.mensagem
    }
    setErroTipo(novoErroTipo)
    setErroArquivo(novoErroArquivo)
    if (novoErroTipo || novoErroArquivo || !arquivo || !tcc || !usuario) return

    setEnviando(true)
    try {
      await arquivoService.registrarVersao(tcc.id, tipo as TipoArquivo, arquivo, usuario.usuarioId)
      navigate(`/aluno/tccs/${tcc.id}`, { state: { mensagem: 'PDF enviado com sucesso.' } })
    } catch {
      setMensagem('Não foi possível enviar o PDF. Tente de novo.')
      setEnviando(false)
    }
  }

  return (
    <>
      <h1 className="h3 mb-3">Enviar PDF — {tcc.titulo}</h1>

      {mensagem && <Alert variante="danger">{mensagem}</Alert>}

      <Card>
        <form onSubmit={enviar} noValidate>
          <Select
            rotulo="Tipo"
            nome="tipo"
            opcoes={TIPOS}
            valor={tipo}
            onChange={setTipo}
            erro={erroTipo}
            obrigatorio
            desabilitado={enviando}
          />
          <FileInput
            rotulo="Arquivo PDF"
            onSelecionar={setArquivo}
            erro={erroArquivo}
            nomeArquivo={arquivo?.name}
            desabilitado={enviando}
          />
          <div className="d-flex gap-2">
            <Button variante="secondary" onClick={voltar} desabilitado={enviando}>
              Cancelar
            </Button>
            <Button tipo="submit" carregando={enviando}>
              Enviar PDF
            </Button>
          </div>
        </form>
      </Card>
    </>
  )
}
