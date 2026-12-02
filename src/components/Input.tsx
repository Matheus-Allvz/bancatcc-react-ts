export interface InputProps {
  rotulo: string
  nome: string
  tipo?: 'text' | 'email' | 'password' | 'number' | 'date' | 'datetime-local' | 'url'
  valor: string
  onChange: (valor: string) => void
  erro?: string
  obrigatorio?: boolean
  placeholder?: string
  ajuda?: string
  desabilitado?: boolean
  min?: number | string
  max?: number | string
  step?: number | string
}

export function Input({
  rotulo,
  nome,
  tipo = 'text',
  valor,
  onChange,
  erro,
  obrigatorio,
  placeholder,
  ajuda,
  desabilitado,
  min,
  max,
  step,
}: InputProps) {
  const descricao = erro ? `${nome}-erro` : ajuda ? `${nome}-ajuda` : undefined

  return (
    <div className="mb-3">
      <label htmlFor={nome} className="form-label">
        {rotulo}
        {obrigatorio && (
          <span className="text-danger" aria-hidden="true">
            {' '}
            *
          </span>
        )}
      </label>
      <input
        id={nome}
        name={nome}
        type={tipo}
        className={`form-control${erro ? ' is-invalid' : ''}`}
        value={valor}
        onChange={(evento) => onChange(evento.target.value)}
        required={obrigatorio}
        placeholder={placeholder}
        disabled={desabilitado}
        min={min}
        max={max}
        step={step}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao}
      />
      {erro ? (
        <div id={`${nome}-erro`} className="invalid-feedback">
          {erro}
        </div>
      ) : (
        ajuda && (
          <div id={`${nome}-ajuda`} className="form-text">
            {ajuda}
          </div>
        )
      )}
    </div>
  )
}
