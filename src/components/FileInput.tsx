import { useId } from 'react'

export interface FileInputProps {
  rotulo: string
  /** Padrão application/pdf: fixa o atributo accept (AC-007.6). */
  aceita?: string
  onSelecionar: (arquivo: File | null) => void
  erro?: string
  nomeArquivo?: string
  ajuda?: string
  desabilitado?: boolean
}

/** Só exibe o `erro` recebido; a validação de tipo e tamanho fica em models/regras. */
export function FileInput({
  rotulo,
  aceita = 'application/pdf',
  onSelecionar,
  erro,
  nomeArquivo,
  ajuda = 'PDF de até 20 MB',
  desabilitado,
}: FileInputProps) {
  const id = useId()

  return (
    <div className="mb-3">
      <label htmlFor={id} className="form-label">
        {rotulo}
      </label>
      <input
        id={id}
        type="file"
        className={`form-control${erro ? ' is-invalid' : ''}`}
        accept={aceita}
        disabled={desabilitado}
        onChange={(evento) => onSelecionar(evento.target.files?.[0] ?? null)}
        aria-invalid={erro ? true : undefined}
        aria-describedby={erro ? `${id}-erro` : `${id}-ajuda`}
      />
      {erro ? (
        <div id={`${id}-erro`} className="invalid-feedback">
          {erro}
        </div>
      ) : (
        <div id={`${id}-ajuda`} className="form-text">
          {nomeArquivo ? `Selecionado: ${nomeArquivo}` : ajuda}
        </div>
      )}
    </div>
  )
}
