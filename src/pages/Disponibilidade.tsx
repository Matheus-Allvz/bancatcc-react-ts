import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Alert } from '../components/Alert'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { EstadoVazio } from '../components/EstadoVazio'
import { Input } from '../components/Input'
import { Table } from '../components/Table'
import { useAuth } from '../context/authContexto'
import type { DisponibilidadeProfessor } from '../models'
import { disponibilidadeService } from '../services/disponibilidadeService'

/** "2026-12-10T14:00:00" → "10/12/2026 14:00" (sem criar Date, para não mudar o fuso). */
function formatarDataHora(iso: string): string {
  const [data, hora = ''] = iso.split('T')
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano} ${hora.slice(0, 5)}`.trim()
}

export default function Disponibilidade() {
  const { usuario } = useAuth()
  const professorId = usuario?.professorId

  const [lista, setLista] = useState<DisponibilidadeProfessor[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')

  const [inicio, setInicio] = useState('')
  const [fim, setFim] = useState('')
  const [erros, setErros] = useState<{ inicio?: string; fim?: string }>({})
  const [mensagem, setMensagem] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [salvando, setSalvando] = useState(false)

  const carregar = useCallback(() => {
    if (professorId === undefined) return Promise.resolve()
    return disponibilidadeService
      .listarPorProfessor(professorId)
      .then(setLista)
      .catch(() => setErroCarga('Não foi possível carregar suas disponibilidades. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }, [professorId])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (professorId === undefined) return
    setMensagem('')
    setSucesso('')

    const novosErros: { inicio?: string; fim?: string } = {}
    if (inicio === '') novosErros.inicio = 'Informe o início.'
    if (fim === '') novosErros.fim = 'Informe o fim.'
    // Mesmo formato (AAAA-MM-DDTHH:mm), então comparar o texto equivale a comparar o tempo.
    if (!novosErros.inicio && !novosErros.fim && fim <= inicio) novosErros.fim = 'O fim deve ser depois do início.'
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0) return

    setSalvando(true)
    try {
      await disponibilidadeService.criar({ professorId, inicio, fim })
      setInicio('')
      setFim('')
      setSucesso('Disponibilidade cadastrada.')
      await carregar()
    } catch {
      setMensagem('Não foi possível cadastrar a disponibilidade.')
    } finally {
      setSalvando(false)
    }
  }

  const colunas = [
    { cabecalho: 'Início', render: (d: DisponibilidadeProfessor) => formatarDataHora(d.inicio) },
    { cabecalho: 'Fim', render: (d: DisponibilidadeProfessor) => formatarDataHora(d.fim) },
  ]

  return (
    <>
      <h1 className="h3 mb-3">Disponibilidade</h1>
      {professorId === undefined && <Alert variante="warning">Seu usuário não está vinculado a um professor.</Alert>}
      {sucesso && (
        <Alert variante="success" onFechar={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}
      {mensagem && <Alert variante="danger">{mensagem}</Alert>}
      {erroCarga && <Alert variante="danger">{erroCarga}</Alert>}

      {professorId !== undefined && (
        <>
          <div className="mb-3">
            <Card titulo="Novo intervalo">
              <form onSubmit={enviar} noValidate>
                <Input rotulo="Início" nome="inicio" tipo="datetime-local" valor={inicio} onChange={setInicio} erro={erros.inicio} obrigatorio />
                <Input rotulo="Fim" nome="fim" tipo="datetime-local" valor={fim} onChange={setFim} erro={erros.fim} obrigatorio />
                <Button tipo="submit" carregando={salvando}>
                  {salvando ? 'Salvando…' : 'Adicionar'}
                </Button>
              </form>
            </Card>
          </div>

          {!erroCarga && (
            <Table
              colunas={colunas}
              linhas={lista}
              chave={(d) => d.id}
              legenda="Minhas disponibilidades"
              carregando={carregando}
              vazio={<EstadoVazio mensagem="Você ainda não cadastrou nenhum intervalo." />}
            />
          )}
        </>
      )}
    </>
  )
}
