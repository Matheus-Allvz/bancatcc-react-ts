import type { PerfilUsuario } from '../models'

export interface ItemMenu {
  rotulo: string
  para: string
}

/**
 * Bônus (P1): só entram no menu quando a tarefa correspondente estiver pronta.
 * T-039 liga `disponibilidade`; T-038 liga `notificacoes`.
 */
export const BONUS_NO_MENU = {
  disponibilidade: false,
  notificacoes: false,
}

const NOTIFICACOES: ItemMenu = { rotulo: 'Notificações', para: '/notificacoes' }

const MENU_BASE: Record<PerfilUsuario, ItemMenu[]> = {
  ALUNO: [
    { rotulo: 'Painel', para: '/aluno' },
    { rotulo: 'Cadastrar TCC', para: '/aluno/tccs/novo' },
  ],
  PROFESSOR: [
    { rotulo: 'Painel', para: '/professor' },
    { rotulo: 'Orientações', para: '/professor/orientacoes' },
    { rotulo: 'Minhas bancas', para: '/professor/bancas' },
  ],
  COORDENADOR: [
    { rotulo: 'Painel', para: '/coordenador' },
    { rotulo: 'Agenda de bancas', para: '/coordenador/bancas' },
    { rotulo: 'Salas', para: '/coordenador/salas' },
    { rotulo: 'Períodos', para: '/coordenador/periodos' },
    { rotulo: 'Professores', para: '/coordenador/professores' },
    { rotulo: 'Cursos', para: '/coordenador/cursos' },
    { rotulo: 'Alunos', para: '/coordenador/alunos' },
  ],
}

/** Itens do menu para o perfil (AC-019.14): nada de outro perfil aparece. */
export function menuDoPerfil(perfil: PerfilUsuario): ItemMenu[] {
  const itens = [...MENU_BASE[perfil]]
  if (perfil === 'PROFESSOR' && BONUS_NO_MENU.disponibilidade) {
    itens.push({ rotulo: 'Disponibilidade', para: '/professor/disponibilidade' })
  }
  if (BONUS_NO_MENU.notificacoes) itens.push(NOTIFICACOES)
  return itens
}
