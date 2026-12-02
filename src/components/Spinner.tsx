export interface SpinnerProps {
  /** Texto exibido e lido por leitores de tela, ex.: "Carregando salas…". */
  mensagem?: string
}

/** Estado de carregamento centralizado, com altura mínima para a tela não pular. */
export function Spinner({ mensagem = 'Carregando…' }: SpinnerProps) {
  return (
    <div
      className="d-flex flex-column align-items-center justify-content-center gap-2 py-5 text-secondary"
      style={{ minHeight: '10rem' }}
      role="status"
    >
      <div className="spinner-border text-primary" aria-hidden="true" />
      <span>{mensagem}</span>
    </div>
  )
}
