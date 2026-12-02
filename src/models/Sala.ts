export interface Sala {
  id: number
  nome: string
  bloco: string
  capacidade: number
  possui_projetor: boolean
}

export type NovaSala = Omit<Sala, 'id'>
