import { describe, expect, it } from 'vitest'
import { validarCurso, validarNota, validarPeriodo, validarProfessor, validarSala, validarTcc } from './validacoes'

const periodo = {
  descricao: '2026-2',
  inicio_agendamento: '2026-11-01',
  fim_agendamento: '2027-12-31',
  prazo_envio_pre_banca: '2026-11-15',
  prazo_envio_versao_final: '2027-01-15',
}

const tcc = {
  titulo: 'T',
  resumo: 'R',
  palavras_chave: 'a, b',
  orientadorId: '1',
  coorientadorId: '',
  periodoId: '1',
}

const professor = {
  nome: 'Ana',
  email: 'ana@univ.edu.br',
  senha: '123',
  siape: '99',
  titulacao: 'DOUTOR',
  area_atuacao: 'IA',
  externo: false,
  instituicao_origem: '',
}

describe('validarNota', () => {
  it('AC_013_2_rejeita_fora_de_0_a_10_e_nao_finita', () => {
    expect(validarNota(-0.1)).not.toBeNull()
    expect(validarNota(10.1)).not.toBeNull()
    expect(validarNota(Number.NaN)).not.toBeNull()
    expect(validarNota(Number.POSITIVE_INFINITY)).not.toBeNull()
  })
  it('AC_013_2_aceita_limites', () => {
    expect(validarNota(0)).toBeNull()
    expect(validarNota(10)).toBeNull()
    expect(validarNota(6.5)).toBeNull()
  })
})

describe('validarPeriodo', () => {
  it('AC_003_5_rejeita_fim_anterior_ao_inicio', () => {
    const erros = validarPeriodo({ ...periodo, fim_agendamento: '2026-10-31' })
    expect(erros.fim_agendamento).toBeDefined()
  })
  it('AC_003_5_aceita_periodo_valido_e_fim_igual_ao_inicio', () => {
    expect(validarPeriodo(periodo)).toEqual({})
    expect(validarPeriodo({ ...periodo, fim_agendamento: periodo.inicio_agendamento })).toEqual({})
  })
  it('campos_vazios_geram_erro_por_campo', () => {
    const erros = validarPeriodo({ ...periodo, descricao: ' ', prazo_envio_pre_banca: '' })
    expect(Object.keys(erros).sort()).toEqual(['descricao', 'prazo_envio_pre_banca'])
  })
})

describe('validarTcc', () => {
  it('AC_005_6_rejeita_orientador_igual_ao_coorientador', () => {
    const erros = validarTcc({ ...tcc, coorientadorId: '1' })
    expect(erros.coorientadorId).toBeDefined()
  })
  it('AC_005_6_coorientador_e_opcional_e_diferente_passa', () => {
    expect(validarTcc(tcc)).toEqual({})
    expect(validarTcc({ ...tcc, coorientadorId: '2' })).toEqual({})
  })
  it('campos_vazios_incluindo_periodo_geram_erro_por_campo', () => {
    const erros = validarTcc({ ...tcc, titulo: '', periodoId: '' })
    expect(Object.keys(erros).sort()).toEqual(['periodoId', 'titulo'])
  })
})

describe('validarSala', () => {
  it('capacidade_deve_ser_inteiro_maior_que_zero', () => {
    const base = { nome: 'S1', bloco: 'A' }
    expect(validarSala({ ...base, capacidade: '30' })).toEqual({})
    for (const ruim of ['0', '-3', '2.5', 'abc']) {
      expect(validarSala({ ...base, capacidade: ruim }).capacidade).toBeDefined()
    }
  })
  it('campos_vazios_geram_erro_por_campo', () => {
    expect(Object.keys(validarSala({ nome: '', bloco: '', capacidade: '' })).sort()).toEqual([
      'bloco',
      'capacidade',
      'nome',
    ])
  })
})

describe('validarCurso', () => {
  it('curso completo passa e campos vazios geram erro por campo', () => {
    expect(validarCurso({ nome: 'SI', codigo: 'SI', coordenadorId: '3' })).toEqual({})
    const erros = validarCurso({ nome: '', codigo: ' ', coordenadorId: '' })
    expect(Object.keys(erros).sort()).toEqual(['codigo', 'coordenadorId', 'nome'])
  })
})

describe('validarProfessor', () => {
  it('professor_valido_passa', () => {
    expect(validarProfessor(professor)).toEqual({})
  })
  it('campos_vazios_geram_erro_por_campo', () => {
    const erros = validarProfessor({ ...professor, siape: '', area_atuacao: '' })
    expect(Object.keys(erros).sort()).toEqual(['area_atuacao', 'siape'])
  })
  it('externo_exige_instituicao_de_origem', () => {
    expect(validarProfessor({ ...professor, externo: true }).instituicao_origem).toBeDefined()
    expect(validarProfessor({ ...professor, externo: true, instituicao_origem: 'USP' })).toEqual({})
    expect(validarProfessor({ ...professor, externo: false })).toEqual({})
  })
  it('email_invalido_e_rejeitado', () => {
    expect(validarProfessor({ ...professor, email: 'sem-arroba' }).email).toBeDefined()
  })
})
