import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Card } from '../components/Card'
import { Indicador } from '../components/Indicador'
import { Spinner } from '../components/Spinner'
import { useAuth } from '../context/authContexto'
import type { Banca } from '../models'
import { arquivoService } from '../services/arquivoService'
import { avaliacaoService } from '../services/avaliacaoService'
import { bancaService } from '../services/bancaService'
import { membroBancaService } from '../services/membroBancaService'
import { tccService } from '../services/tccService'

export default function PainelProfessor() {
  const { usuario } = useAuth()
  const professorId = usuario?.professorId

  const [bancas, setBancas] = useState<Banca[]>([])
  const [versoesPendentes, setVersoesPendentes] = useState(0)
  const [bancasParaAvaliar, setBancasParaAvaliar] = useState(0)
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    if (professorId === undefined) return
    Promise.all([membroBancaService.listarPorProfessor(professorId), tccService.listar({ orientadorId: professorId })])
      .then(async ([membros, tccsOrientados]) => {
        // Bancas em que sou membro e quantas posso avaliar agora (confirmadas e sem avaliação minha).
        const minhasBancas = membros.length === 0 ? [] : await bancaService.listar({ id: membros.map((m) => m.bancaId) })
        let paraAvaliar = 0
        for (const membro of membros) {
          const banca = minhasBancas.find((b) => b.id === membro.bancaId)
          if (banca?.status !== 'CONFIRMADA') continue
          const avaliacoes = await avaliacaoService.listarPorBanca(banca.id)
          if (!avaliacoes.some((a) => a.membroBancaId === membro.id)) paraAvaliar++
        }

        // Versões de PDF dos TCCs que oriento esperando a minha decisão.
        const arquivos = await Promise.all(tccsOrientados.map((t) => arquivoService.listarPorTcc(t.id)))
        setVersoesPendentes(arquivos.flat().filter((a) => a.status === 'PENDENTE').length)
        setBancas(minhasBancas)
        setBancasParaAvaliar(paraAvaliar)
      })
      .catch(() => setErro('Não foi possível carregar o painel. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }, [professorId])

  const contar = (status: Banca['status']) => bancas.filter((b) => b.status === status).length

  return (
    <>
      <h1 className="h3 mb-3">Painel do professor</h1>
      {professorId === undefined && <Alert variante="warning">Seu usuário não está vinculado a um professor.</Alert>}
      {erro && <Alert variante="danger">{erro}</Alert>}

      {professorId !== undefined && !erro && carregando && <Spinner mensagem="Carregando…" />}

      {professorId !== undefined && !erro && !carregando && (
        <>
          <div className="row g-3 mb-3">
            <div className="col-12 col-md-4">
              <Indicador legenda="Bancas solicitadas" valor={contar('SOLICITADA')} />
            </div>
            <div className="col-12 col-md-4">
              <Indicador legenda="Bancas confirmadas" valor={contar('CONFIRMADA')} />
            </div>
            <div className="col-12 col-md-4">
              <Indicador legenda="Bancas realizadas" valor={contar('REALIZADA')} />
            </div>
          </div>

          <Card titulo="Próximas ações">
            {versoesPendentes === 0 && bancasParaAvaliar === 0 ? (
              <p className="mb-0 text-secondary">Nada pendente por aqui.</p>
            ) : (
              <ul className="mb-0">
                {versoesPendentes > 0 && (
                  <li>
                    {versoesPendentes} versão(ões) de PDF aguardando sua decisão.{' '}
                    <Link to="/professor/orientacoes">Ver orientações</Link>
                  </li>
                )}
                {bancasParaAvaliar > 0 && (
                  <li>
                    {bancasParaAvaliar} banca(s) aguardando sua avaliação. <Link to="/professor/bancas">Ver minhas bancas</Link>
                  </li>
                )}
              </ul>
            )}
          </Card>
        </>
      )}
    </>
  )
}
