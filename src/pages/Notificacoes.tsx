import { useEffect, useState } from 'react'
import { Alert } from '../components/Alert'
import { Badge } from '../components/Badge'
import { Button } from '../components/Button'
import { EstadoVazio } from '../components/EstadoVazio'
import { Spinner } from '../components/Spinner'
import { Table } from '../components/Table'
import { useAuth } from '../context/authContexto'
import type { Notificacao } from '../models'
import { notificacaoService } from '../services/notificacaoService'

const ROTULO_TIPO: Record<Notificacao['tipo'], string> = {
  CONVITE: 'Convite',
  AGENDAMENTO: 'Agendamento',
  LEMBRETE: 'Lembrete',
  ENVIO_ARQUIVO: 'Envio de arquivo',
  RESULTADO: 'Resultado',
}

/** "2026-11-01T10:30:00" → "01/11/2026 10:30" (sem criar Date, para não mudar o fuso). */
function formatarDataHora(iso: string): string {
  const [data, hora = ''] = iso.split('T')
  const [ano, mes, dia] = data.split('-')
  return `${dia}/${mes}/${ano} ${hora.slice(0, 5)}`.trim()
}

export default function Notificacoes() {
  const { usuario } = useAuth()
  const [lista, setLista] = useState<Notificacao[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState('')

  // Para recarregar a lista depois de marcar como lida, basta somar 1 a este contador.
  const [recarga, setRecarga] = useState(0)
  const usuarioId = usuario?.usuarioId

  useEffect(() => {
    if (usuarioId === undefined) return
    notificacaoService
      .listar(usuarioId)
      .then(setLista)
      .catch(() => setErro('Não foi possível carregar as notificações.'))
      .finally(() => setCarregando(false))
  }, [usuarioId, recarga])

  async function marcar(acao: () => Promise<void>) {
    try {
      await acao()
      setRecarga((n) => n + 1)
    } catch {
      setErro('Não foi possível atualizar as notificações.')
    }
  }

  if (carregando) return <Spinner mensagem="Carregando notificações…" />

  const temNaoLidas = lista.some((n) => !n.lida)

  return (
    <>
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h1 className="h3 mb-0">Notificações</h1>
        {temNaoLidas && usuario && (
          <Button
            variante="outline-primary"
            onClick={() => marcar(() => notificacaoService.marcarTodasComoLidas(usuario.usuarioId))}
          >
            Marcar todas como lidas
          </Button>
        )}
      </div>

      {erro && (
        <Alert variante="danger" onFechar={() => setErro('')}>
          {erro}
        </Alert>
      )}

      <Table
        legenda="Notificações"
        linhas={lista}
        chave={(n) => n.id}
        vazio={<EstadoVazio mensagem="Você não tem notificações." icone="bi-bell" />}
        colunas={[
          { cabecalho: 'Tipo', render: (n) => ROTULO_TIPO[n.tipo] },
          { cabecalho: 'Mensagem', render: (n) => (n.lida ? n.mensagem : <strong>{n.mensagem}</strong>) },
          { cabecalho: 'Data', render: (n) => formatarDataHora(n.enviada_em) },
          {
            cabecalho: 'Situação',
            render: (n) => <Badge variante={n.lida ? 'secondary' : 'primary'}>{n.lida ? 'Lida' : 'Nova'}</Badge>,
          },
          {
            cabecalho: 'Ações',
            alinhamento: 'end',
            render: (n) =>
              n.lida ? (
                '—'
              ) : (
                <Button
                  variante="outline-primary"
                  tamanho="sm"
                  onClick={() => marcar(() => notificacaoService.marcarComoLida(n.id))}
                >
                  Marcar como lida
                </Button>
              ),
          },
        ]}
      />
    </>
  )
}
