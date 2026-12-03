import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Alert } from '../components/Alert'
import { Card } from '../components/Card'
import { Indicador } from '../components/Indicador'
import { Spinner } from '../components/Spinner'
import type { Banca } from '../models'
import { bancaService } from '../services/bancaService'

export default function PainelCoordenador() {
  const [bancas, setBancas] = useState<Banca[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  useEffect(() => {
    bancaService
      .listar()
      .then(setBancas)
      .catch(() => setErro('Não foi possível carregar o painel. Verifique se a API está no ar (porta 3001).'))
      .finally(() => setCarregando(false))
  }, [])

  const contar = (status: Banca['status']) => bancas.filter((b) => b.status === status).length
  const paraConfirmar = contar('SOLICITADA') + contar('REAGENDADA')

  return (
    <>
      <h1 className="h3 mb-3">Painel do coordenador</h1>
      {erro && <Alert variante="danger">{erro}</Alert>}
      {!erro && carregando && <Spinner mensagem="Carregando…" />}

      {!erro && !carregando && (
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

          <div className="row g-3">
            <div className="col-12 col-lg-6">
              <Card titulo="Próximas ações">
                {paraConfirmar === 0 ? (
                  <p className="mb-0 text-secondary">Nada pendente por aqui.</p>
                ) : (
                  <p className="mb-0">
                    {paraConfirmar} banca(s) para confirmar. <Link to="/coordenador/bancas">Abrir agenda de bancas</Link>
                  </p>
                )}
              </Card>
            </div>
            <div className="col-12 col-lg-6">
              <Card titulo="Atalhos">
                <div className="d-flex flex-wrap gap-2">
                  <Link className="btn btn-outline-primary" to="/coordenador/salas">
                    Salas
                  </Link>
                  <Link className="btn btn-outline-primary" to="/coordenador/periodos">
                    Períodos
                  </Link>
                  <Link className="btn btn-outline-primary" to="/coordenador/professores">
                    Professores
                  </Link>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
    </>
  )
}
