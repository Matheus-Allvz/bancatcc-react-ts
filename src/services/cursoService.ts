import type { Curso, NovoCurso } from '../models'
import { criarCrud } from './crud'

export const cursoService = criarCrud<Curso, NovoCurso>('cursos')
