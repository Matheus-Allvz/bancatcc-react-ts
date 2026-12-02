import type { NovoUsuario, Usuario } from '../models'
import { criarCrud } from './crud'

/** Atenção: `Usuario` inclui `senha`; telas nunca devem exibi-la (TDD §7). */
export const usuarioService = criarCrud<Usuario, NovoUsuario>('usuarios')
