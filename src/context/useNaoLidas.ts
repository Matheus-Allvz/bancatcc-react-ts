import { useEffect, useState } from 'react'
import { EVENTO_NOTIFICACOES, notificacaoService } from '../services/notificacaoService'

/** Quantidade de notificações não lidas do usuário; recontada quando alguma é marcada como lida. */
export function useNaoLidas(usuarioId: number | undefined): number {
  const [naoLidas, setNaoLidas] = useState(0)

  useEffect(() => {
    if (usuarioId === undefined) return
    function contar() {
      notificacaoService
        .contarNaoLidas(usuarioId as number)
        .then(setNaoLidas)
        .catch(() => setNaoLidas(0))
    }
    contar()
    window.addEventListener(EVENTO_NOTIFICACOES, contar)
    return () => window.removeEventListener(EVENTO_NOTIFICACOES, contar)
  }, [usuarioId])

  return naoLidas
}
