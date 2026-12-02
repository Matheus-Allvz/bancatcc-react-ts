export interface TextAreaProps {
  rotulo: string
  nome: string
  valor: string
  onChange: (valor: string) => void
  erro?: string
  obrigatorio?: boolean
  placeholder?: string
  linhas?: number
  maxLength?: number
  ajuda?: string
}

export function TextArea({
  rotulo,
  nome,
  valor,
  onChange,
  erro,
  obrigatorio,
  placeholder,
  linhas = 3,
  maxLength,
  ajuda,
}: TextAreaProps) {
  const descricao = erro ? `${nome}-erro` : ajuda || maxLength ? `${nome}-ajuda` : undefined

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
      <textarea
        id={nome}
        name={nome}
        className={`form-control${erro ? ' is-invalid' : ''}`}
        rows={linhas}
        value={valor}
        onChange={(evento) => onChange(evento.target.value)}
        required={obrigatorio}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao}
      />
      {erro && (
        <div id={`${nome}-erro`} className="invalid-feedback">
          {erro}
        </div>
      )}
      {!erro && (ajuda || maxLength) && (
        <div id={`${nome}-ajuda`} className="form-text">
          {ajuda}
          {ajuda && maxLength ? ' · ' : ''}
          {maxLength ? `${valor.length}/${maxLength}` : ''}
        </div>
      )}
    </div>
  )
}
