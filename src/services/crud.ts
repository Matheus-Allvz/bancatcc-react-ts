import { api, type Query } from './api'

/** Superfície comum dos services: listar, buscarPorId, criar, atualizar (PATCH) e excluir. */
export interface Crud<T extends { id: number }, N> {
  listar: (filtros?: Query) => Promise<T[]>
  buscarPorId: (id: number) => Promise<T>
  criar: (novo: N) => Promise<T>
  atualizar: (id: number, parcial: Partial<N>) => Promise<T>
  excluir: (id: number) => Promise<void>
}

/** Cria o CRUD de uma coleção do JSON Server (ex.: `criarCrud<Sala, NovaSala>('salas')`). */
export function criarCrud<T extends { id: number }, N>(recurso: string): Crud<T, N> {
  return {
    listar: (filtros) => api.get<T[]>(`/${recurso}`, filtros),
    buscarPorId: (id) => api.get<T>(`/${recurso}/${id}`),
    criar: (novo) => api.post<T>(`/${recurso}`, novo),
    atualizar: (id, parcial) => api.patch<T>(`/${recurso}/${id}`, parcial),
    excluir: (id) => api.delete(`/${recurso}/${id}`),
  }
}
