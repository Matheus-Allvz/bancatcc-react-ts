export interface OpcaoSelect {
  valor: string
  rotulo: string
}

export interface SelectProps {
  rotulo: string
  nome: string
  opcoes: OpcaoSelect[]
  valor: string
  onChange: (valor: string) => void
  erro?: string
  placeholder?: string
  obrigatorio?: boolean
  ajuda?: string
  desabilitado?: boolean
}

export function Select({
  rotulo,
  nome,
  opcoes,
  valor,
  onChange,
  erro,
  placeholder = 'Selecione…',
  obrigatorio,
  ajuda,
  desabilitado,
}: SelectProps) {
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
      <select
        id={nome}
        name={nome}
        className={`form-select${erro ? ' is-invalid' : ''}`}
        value={valor}
        onChange={(evento) => onChange(evento.target.value)}
        required={obrigatorio}
        disabled={desabilitado}
        aria-invalid={erro ? true : undefined}
        aria-describedby={descricao}
      >
        <option value="">{placeholder}</option>
        {opcoes.map((opcao) => (
          <option key={opcao.valor} value={opcao.valor}>
            {opcao.rotulo}
          </option>
        ))}
      </select>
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
