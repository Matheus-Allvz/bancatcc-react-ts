import type { Aluno, NovoAluno } from '../models'
import { criarCrud } from './crud'

export const alunoService = criarCrud<Aluno, NovoAluno>('alunos')
