export interface DisponibilidadeProfessor {
  id: number
  professorId: number
  /** ISO 8601 */
  inicio: string
  /** ISO 8601 */
  fim: string
}

export type NovaDisponibilidadeProfessor = Omit<DisponibilidadeProfessor, 'id'>
