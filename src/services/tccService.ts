import type { NovoTcc, PeriodoLetivo, Tcc } from '../models'
import { validarTcc } from '../models/regras/validacoes'
import type { FormTcc } from '../models/regras/validacoes'
import { agoraIsoLocal } from '../models/regras/data'
import { api } from './api'
import { criarCrud } from './crud'
import { RegraError } from './erros'

const crud = criarCrud<Tcc, NovoTcc>('tccs')

export const tccService = {
  listar: crud.listar,
  buscarPorId: crud.buscarPorId,
  atualizar: crud.atualizar,

  /** Cria o TCC do aluno logado, sempre EM_ANDAMENTO, no período escolhido pelo aluno. */
  async cadastrar(form: FormTcc, alunoId: number): Promise<Tcc> {
    const erros = validarTcc(form)
    const primeiroErro = Object.values(erros)[0]
    if (primeiroErro) throw new RegraError(primeiroErro)

    const periodoId = Number(form.periodoId)
    const periodos = await api.get<PeriodoLetivo[]>('/periodos', { id: periodoId })
    if (periodos.length === 0) throw new RegraError('O período letivo escolhido não existe.')

    const novo: NovoTcc = {
      alunoId,
      orientadorId: Number(form.orientadorId),
      periodoId,
      titulo: form.titulo.trim(),
      resumo: form.resumo.trim(),
      palavras_chave: form.palavras_chave.trim(),
      status: 'EM_ANDAMENTO',
    }
    if (form.coorientadorId) novo.coorientadorId = Number(form.coorientadorId)

    return api.post<Tcc>('/tccs', { ...novo, criado_em: agoraIsoLocal() })
  },
}
