import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { Card } from '../components/Card'
import { Input } from '../components/Input'
import { Spinner } from '../components/Spinner'
import { TextArea } from '../components/TextArea'
import { useAuth } from '../context/authContexto'
import type { Avaliacao, Banca, MembroBanca, Tcc } from '../models'
import { exigeCorrecoes, textoDoParecer } from '../models/regras/resultado'
import { validarNota } from '../models/regras/validacoes'
import { avaliacaoService } from '../services/avaliacaoService'
import { bancaService } from '../services/bancaService'
import { RegraError } from '../services/erros'
import { membroBancaService } from '../services/membroBancaService'
import { tccService } from '../services/tccService'

interface Dados {
  banca: Banca
  tcc: Tcc
  membros: MembroBanca[]
  avaliacoes: Avaliacao[]
}

/** "2026-12-10T14:00:00" → "10/12/2026 14:00" (sem criar Date, para não mudar o fuso). */
function formatarDataHora(iso: string): string {
  const [data, hora = ''] = iso.split('T')
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano} ${hora.slice(0, 5)}`.trim()
}

export default function AvaliacaoBanca() {
  const bancaId = Number(useParams().bancaId)
  const { usuario } = useAuth()
  const professorId = usuario?.professorId

  const [dados, setDados] = useState<Dados | null>(null)
  const [carregando, setCarregando] = useState(true)
  const [erroCarga, setErroCarga] = useState('')

  const [nota, setNota] = useState('')
  const [parecer, setParecer] = useState('')
  const [correcoes, setCorrecoes] = useState(false)
  const [prazo, setPrazo] = useState('')
  const [erros, setErros] = useState<{ nota?: string; parecer?: string; prazo?: string }>({})
  const [mensagem, setMensagem] = useState('')
  const [sucesso, setSucesso] = useState('')
  const [salvando, setSalvando] = useState(false)

  const carregar = useCallback(() => {
    return Promise.all([
      bancaService.buscarPorId(bancaId),
      membroBancaService.listarPorBanca(bancaId),
      avaliacaoService.listarPorBanca(bancaId),
    ])
      .then(async ([banca, membros, avaliacoes]) => {
        const tcc = await tccService.buscarPorId(banca.tccId)
        setDados({ banca, tcc, membros, avaliacoes })
      })
      .catch(() => setErroCarga('Não foi possível carregar a banca. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }, [bancaId])

  useEffect(() => {
    carregar()
  }, [carregar])

  async function enviar(evento: FormEvent) {
    evento.preventDefault()
    if (professorId === undefined || !dados) return
    setMensagem('')
    setSucesso('')

    const novosErros: { nota?: string; parecer?: string; prazo?: string } = {}
    const notaNumero = nota.trim() === '' ? Number.NaN : Number(nota)
    const erroNota = validarNota(notaNumero)
    if (erroNota) novosErros.nota = erroNota
    // O parecer é validado sem o prefixo [CORREÇÕES], mesmo que a pessoa o digite.
    if (textoDoParecer(parecer) === '') novosErros.parecer = 'Escreva o parecer.'
    if (presidente && precisaPrazo && prazo === '') novosErros.prazo = 'Informe o prazo para as correções.'
    setErros(novosErros)
    if (Object.keys(novosErros).length > 0) {
      setMensagem('Corrija os campos destacados.')
      return
    }

    setSalvando(true)
    try {
      const apurada = await avaliacaoService.registrar({
        bancaId,
        professorId,
        nota: notaNumero,
        parecer,
        exigeCorrecoes: correcoes,
        prazoCorrecoes: presidente ? prazo : undefined,
      })
      setSucesso(apurada ? 'Avaliação registrada. A banca foi apurada.' : 'Avaliação registrada.')
      await carregar()
    } catch (e) {
      setMensagem(e instanceof RegraError ? e.message : 'Não foi possível registrar a avaliação.')
    } finally {
      setSalvando(false)
    }
  }

  const meuMembro = dados?.membros.find((m) => m.professorId === professorId)
  const presidente = meuMembro?.papel === 'PRESIDENTE'
  const jaAvaliei = dados?.avaliacoes.some((a) => a.membroBancaId === meuMembro?.id) ?? false
  // Algum outro titular já pediu correções: o presidente precisa informar o prazo.
  // Só avaliações de titulares contam (o suplente é ignorado, como na apuração).
  const idsTitulares = dados?.membros.filter((m) => m.papel !== 'SUPLENTE').map((m) => m.id) ?? []
  const outroExigiu = dados?.avaliacoes.some((a) => idsTitulares.includes(a.membroBancaId) && exigeCorrecoes(a.parecer)) ?? false
  const precisaPrazo = correcoes || outroExigiu

  if (carregando) return <Spinner mensagem="Carregando banca…" />
  if (erroCarga) return <Alert variante="danger">{erroCarga}</Alert>
  if (!dados) return null
  const { banca, tcc } = dados

  return (
    <>
      <h1 className="h3 mb-3">Avaliação da banca — {tcc.titulo}</h1>

      <div className="mb-3">
        <Card titulo="Resumo da banca">
          <p className="mb-1">Data e hora: {formatarDataHora(banca.data_hora_inicio)}</p>
          <p className="mb-0">
            Status: <Badge status={banca.status} />
            {meuMembro && <> · Meu papel: {meuMembro.papel}</>}
          </p>
        </Card>
      </div>

      {sucesso && (
        <Alert variante="success" onFechar={() => setSucesso('')}>
          {sucesso}
        </Alert>
      )}
      {mensagem && <Alert variante="danger">{mensagem}</Alert>}

      {banca.status === 'REALIZADA' && banca.nota_final != null && banca.resultado && (
        <div className="mb-3">
          <Card titulo="Resultado">
            Nota final {banca.nota_final.toFixed(2).replace('.', ',')} · <Badge status={banca.resultado} />
          </Card>
        </div>
      )}

      {!meuMembro ? (
        <Alert variante="danger">Você não é membro desta banca.</Alert>
      ) : jaAvaliei ? (
        <Alert variante="warning">Você já registrou sua avaliação.</Alert>
      ) : banca.status !== 'CONFIRMADA' ? (
        <Alert variante="warning">A banca precisa estar confirmada para receber avaliações.</Alert>
      ) : (
        <Card>
          <form onSubmit={enviar} noValidate>
            <Input
              rotulo="Nota (0 a 10)"
              nome="nota"
              tipo="number"
              min={0}
              max={10}
              step={0.1}
              valor={nota}
              onChange={setNota}
              erro={erros.nota}
              obrigatorio
            />
            <TextArea rotulo="Parecer" nome="parecer" valor={parecer} onChange={setParecer} erro={erros.parecer} obrigatorio />
            <div className="form-check form-switch mb-1">
              <input
                id="correcoes"
                type="checkbox"
                className="form-check-input"
                checked={correcoes}
                onChange={(e) => setCorrecoes(e.target.checked)}
              />
              <label htmlFor="correcoes" className="form-check-label">
                Exige correções
              </label>
            </div>
            {correcoes && <div className="form-text mb-3">Ao registrar, o parecer será iniciado por [CORREÇÕES].</div>}

            {presidente && precisaPrazo && (
              <Input
                rotulo="Prazo para correções"
                nome="prazo"
                tipo="date"
                valor={prazo}
                onChange={setPrazo}
                erro={erros.prazo}
                obrigatorio
              />
            )}
            {!presidente && <div className="form-text mb-3">O prazo será definido pelo presidente da banca.</div>}

            <div className="d-flex gap-2">
              <Link className="btn btn-secondary" to="/professor/bancas">
                Voltar
              </Link>
              <Button tipo="submit" carregando={salvando}>
                {salvando ? 'Registrando…' : 'Registrar avaliação'}
              </Button>
            </div>
          </form>
        </Card>
      )}
    </>
  )
}
