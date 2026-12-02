import type { NovaSala, Sala } from '../models'
import { criarCrud } from './crud'

export const salaService = criarCrud<Sala, NovaSala>('salas')
