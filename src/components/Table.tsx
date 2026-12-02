import type { ReactNode } from 'react'
import { Spinner } from './Spinner'

export interface ColunaTabela<T> {
  cabecalho: string
  render: (item: T) => ReactNode
  /** `end` para a coluna Ações. */
  alinhamento?: 'start' | 'end'
}

export interface TableProps<T> {
  colunas: ColunaTabela<T>[]
  linhas: T[]
  chave: (item: T) => number
  /** Mostrado quando não há linhas (estado vazio). */
  vazio?: ReactNode
  /** Legenda invisível (acessibilidade). */
  legenda?: string
  carregando?: boolean
}

export function Table<T>({ colunas, linhas, chave, vazio, legenda, carregando = false }: TableProps<T>) {
  if (carregando) return <Spinner />
  if (linhas.length === 0 && vazio !== undefined) return <>{vazio}</>

  const classe = (c: ColunaTabela<T>) => (c.alinhamento === 'end' ? 'text-end' : undefined)

  return (
    <div className="table-responsive">
      <table className="table table-hover align-middle">
        {legenda && <caption className="visually-hidden">{legenda}</caption>}
        <thead>
          <tr>
            {colunas.map((c) => (
              <th key={c.cabecalho} scope="col" className={classe(c)}>
                {c.cabecalho}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {linhas.map((item) => (
            <tr key={chave(item)}>
              {colunas.map((c) => (
                <td key={c.cabecalho} className={classe(c)}>
                  {c.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
