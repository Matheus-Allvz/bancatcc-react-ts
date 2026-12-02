import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'

export interface ModalProps {
  aberto: boolean
  titulo: string
  onFechar: () => void
  rodape?: ReactNode
  tamanho?: 'sm' | 'lg' | 'xl'
  children: ReactNode
}

const FOCAVEIS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/** Modal controlado por estado React (sem JS do Bootstrap): Esc, clique no fundo e prisão de foco à mão. */
export function Modal({ aberto, titulo, onFechar, rodape, tamanho, children }: ModalProps) {
  const idTitulo = useId()
  const dialogoRef = useRef<HTMLDivElement>(null)
  const corpoRef = useRef<HTMLDivElement>(null)
  const onFecharRef = useRef(onFechar)

  useEffect(() => {
    onFecharRef.current = onFechar
  })

  useEffect(() => {
    if (!aberto) return
    const anterior = document.activeElement as HTMLElement | null
    const overflowAnterior = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const dialogo = dialogoRef.current
    const primeiro = corpoRef.current?.querySelector<HTMLElement>(FOCAVEIS)
    ;(primeiro ?? dialogo)?.focus()

    function aoTeclar(evento: KeyboardEvent) {
      if (evento.key === 'Escape') {
        onFecharRef.current()
        return
      }
      if (evento.key !== 'Tab' || !dialogo) return
      const itens = Array.from(dialogo.querySelectorAll<HTMLElement>(FOCAVEIS))
      if (itens.length === 0) {
        evento.preventDefault()
        return
      }
      const ini = itens[0]
      const fim = itens[itens.length - 1]
      const ativo = document.activeElement
      if (evento.shiftKey && (ativo === ini || ativo === dialogo)) {
        evento.preventDefault()
        fim.focus()
      } else if (!evento.shiftKey && ativo === fim) {
        evento.preventDefault()
        ini.focus()
      }
    }

    document.addEventListener('keydown', aoTeclar)
    return () => {
      document.removeEventListener('keydown', aoTeclar)
      document.body.style.overflow = overflowAnterior
      anterior?.focus()
    }
  }, [aberto])

  if (!aberto) return null

  return (
    <>
      <div
        className="modal fade show d-block"
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        onMouseDown={(evento) => {
          if (evento.target === evento.currentTarget) onFechar()
        }}
      >
        <div
          className={`modal-dialog modal-dialog-centered modal-dialog-scrollable${tamanho ? ` modal-${tamanho}` : ''}`}
        >
          <div className="modal-content" ref={dialogoRef} tabIndex={-1}>
            <div className="modal-header">
              <h3 className="modal-title fs-5" id={idTitulo}>
                {titulo}
              </h3>
              <button type="button" className="btn-close" aria-label="Fechar" onClick={onFechar} />
            </div>
            <div className="modal-body" ref={corpoRef}>
              {children}
            </div>
            {rodape && <div className="modal-footer">{rodape}</div>}
          </div>
        </div>
      </div>
      <div className="modal-backdrop fade show" />
    </>
  )
}
