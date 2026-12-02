export interface IndicadorProps {
  legenda: string
  valor: number | string
}

/** Contador do painel: legenda pequena + número grande. */
export function Indicador({ legenda, valor }: IndicadorProps) {
  return (
    <div className="card h-100">
      <div className="card-body">
        <div className="small text-secondary">{legenda}</div>
        <div className="display-6 fw-bold">{valor}</div>
      </div>
    </div>
  )
}
