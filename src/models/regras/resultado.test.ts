import { describe, expect, it } from 'vitest'
import type { Avaliacao } from '../Avaliacao'
import type { MembroBanca, PapelMembro } from '../MembroBanca'
import {
  PREFIXO_CORRECOES,
  apurarBanca,
  calcularNotaFinal,
  calcularResultado,
  exigeCorrecoes,
  montarParecer,
  statusTccPorResultado,
  textoDoParecer,
} from './resultado'
import { apurarBanca as apurarBancaDoBarrel, calcularNotaFinal as calcularNotaFinalDoBarrel } from '../regras'

const membro = (id: number, papel: PapelMembro): MembroBanca => ({
  id,
  bancaId: 1,
  professorId: id,
  papel,
  status_convite: 'ACEITO',
})
const aval = (membroBancaId: number, nota: number, parecer = 'Bom trabalho'): Avaliacao => ({
  id: membroBancaId,
  membroBancaId,
  nota,
  parecer,
  registrada_em: '2026-12-01T10:00:00',
})
const titulares = [membro(1, 'PRESIDENTE'), membro(2, 'AVALIADOR'), membro(3, 'AVALIADOR')]

describe('calcularNotaFinal', () => {
  it('AC_014_1_media_aritmetica_dos_titulares', () => {
    expect(calcularNotaFinal([8, 9, 10])).toBe(9)
  })
  it('AC_014_1_arredonda_a_2_casas', () => {
    expect(calcularNotaFinal([7, 7, 8])).toBe(7.33)
    expect(calcularNotaFinal([8, 8, 9])).toBe(8.33)
    expect(calcularNotaFinal([9, 9, 8])).toBe(8.67)
  })
  it('AC_014_12_meio_arredonda_para_cima', () => {
    expect(calcularNotaFinal([7.005])).toBe(7.01)
    expect(calcularNotaFinal([1.005])).toBe(1.01)
    expect(calcularNotaFinal([5.99, 6.0])).toBe(6) // 5,995 → 6,00
  })
  it('AC_014_1_lista_vazia_devolve_null', () => {
    expect(calcularNotaFinal([])).toBeNull()
  })
})

describe('calcularResultado', () => {
  it('AC_014_3_abaixo_de_6_reprova', () => {
    expect(calcularResultado(5.99, false)).toBe('REPROVADO')
    expect(calcularResultado(0, true)).toBe('REPROVADO')
  })
  it('AC_014_6_seis_exato_nunca_reprova', () => {
    expect(calcularResultado(6, false)).toBe('APROVADO')
    expect(calcularResultado(6, true)).toBe('APROVADO_COM_RESSALVAS')
  })
  it('AC_014_4_com_correcao_de_titular_aprova_com_ressalvas', () => {
    expect(calcularResultado(8.5, true)).toBe('APROVADO_COM_RESSALVAS')
  })
  it('AC_014_5_sem_correcao_aprova', () => {
    expect(calcularResultado(10, false)).toBe('APROVADO')
  })
  it('AC_014_3_reprovado_prevalece_sobre_correcoes', () => {
    expect(calcularResultado(5, true)).toBe('REPROVADO')
  })
})

describe('prefixo de correções', () => {
  it('AC_013_8_exigeCorrecoes_so_com_prefixo_exato_no_inicio', () => {
    expect(exigeCorrecoes('[CORREÇÕES] ajustar capítulo 2')).toBe(true)
    expect(exigeCorrecoes('   [CORREÇÕES] ajustar')).toBe(true)
    expect(exigeCorrecoes('[correções] ajustar')).toBe(false)
    expect(exigeCorrecoes('[CORRECOES] ajustar')).toBe(false)
    expect(exigeCorrecoes('Precisa de [CORREÇÕES] no meio')).toBe(false)
    expect(exigeCorrecoes('Bom trabalho')).toBe(false)
  })
  it('AC_013_8_montarParecer_acrescenta_prefixo_sem_duplicar', () => {
    expect(montarParecer('Ajustar introdução', true)).toBe(`${PREFIXO_CORRECOES} Ajustar introdução`)
    expect(montarParecer('[CORREÇÕES] Ajustar', true)).toBe('[CORREÇÕES] Ajustar')
    expect(montarParecer('[CORREÇÕES] Ajustar', false)).toBe('[CORREÇÕES] Ajustar')
    expect(montarParecer('  Tudo certo  ', false)).toBe('Tudo certo')
  })
  it('AC_013_8_textoDoParecer_remove_o_prefixo', () => {
    expect(textoDoParecer('[CORREÇÕES] Ajustar')).toBe('Ajustar')
    expect(textoDoParecer('Tudo certo')).toBe('Tudo certo')
    expect(textoDoParecer(PREFIXO_CORRECOES)).toBe('')
  })
})

describe('apurarBanca', () => {
  it('AC_014_11_devolve_null_se_algum_titular_nao_avaliou', () => {
    expect(apurarBanca(titulares, [aval(1, 8), aval(2, 9)])).toBeNull()
    expect(apurarBanca(titulares, [])).toBeNull()
  })
  it('AC_014_1_apura_com_as_3_avaliacoes', () => {
    expect(apurarBanca(titulares, [aval(1, 8), aval(2, 9), aval(3, 10)])).toEqual({
      notaFinal: 9,
      resultado: 'APROVADO',
    })
  })
  it('AC_014_2_suplente_fora_da_media', () => {
    const membros = [...titulares, membro(4, 'SUPLENTE')]
    expect(apurarBanca(membros, [aval(1, 8), aval(2, 8), aval(3, 8), aval(4, 0)])).toEqual({
      notaFinal: 8,
      resultado: 'APROVADO',
    })
  })
  it('AC_014_2_suplente_nao_e_exigido', () => {
    const membros = [...titulares, membro(4, 'SUPLENTE')]
    expect(apurarBanca(membros, [aval(1, 7), aval(2, 7), aval(3, 7)])).not.toBeNull()
  })
  it('AC_014_4_correcao_de_titular_gera_ressalvas', () => {
    const r = apurarBanca(titulares, [aval(1, 8), aval(2, 8, '[CORREÇÕES] ajustar'), aval(3, 8)])
    expect(r).toEqual({ notaFinal: 8, resultado: 'APROVADO_COM_RESSALVAS' })
  })
  it('AC_014_4_correcao_do_suplente_e_ignorada', () => {
    const membros = [...titulares, membro(4, 'SUPLENTE')]
    const r = apurarBanca(membros, [aval(1, 8), aval(2, 8), aval(3, 8), aval(4, 8, '[CORREÇÕES] x')])
    expect(r?.resultado).toBe('APROVADO')
  })
  it('AC_014_3_media_abaixo_de_6_reprova', () => {
    expect(apurarBanca(titulares, [aval(1, 5), aval(2, 6), aval(3, 5)])?.resultado).toBe('REPROVADO')
  })
  it('AC_014_6_media_6_00_arredondada_nao_reprova', () => {
    // (5,99 + 6 + 6) / 3 = 5,9966… → 6,00 já arredondado
    expect(apurarBanca(titulares, [aval(1, 5.99), aval(2, 6), aval(3, 6)])).toEqual({
      notaFinal: 6,
      resultado: 'APROVADO',
    })
  })
  it('AC_014_11_nao_apura_sem_exatamente_3_titulares', () => {
    expect(apurarBanca(titulares.slice(0, 2), [aval(1, 8), aval(2, 8)])).toBeNull()
  })
})

describe('funções puras da pasta models (barrel ../regras)', () => {
  it('AC_019_11_calcularNotaFinal_e_funcao_pura_exportada_por_models', () => {
    const notas = [7, 8, 9]
    expect(calcularNotaFinalDoBarrel(notas)).toBe(8)
    expect(calcularNotaFinalDoBarrel(notas)).toBe(8) // mesma entrada, mesma saída
    expect(notas).toEqual([7, 8, 9]) // não altera a entrada
  })
  it('AC_019_11_apurarBanca_e_funcao_pura_exportada_por_models', () => {
    const membros = titulares
    const avaliacoes = [aval(1, 8), aval(2, 9), aval(3, 10)]
    expect(apurarBancaDoBarrel(membros, avaliacoes)).toEqual({ notaFinal: 9, resultado: 'APROVADO' })
    expect(membros).toHaveLength(3)
    expect(avaliacoes).toHaveLength(3)
  })
})

describe('statusTccPorResultado', () => {
  it('AC_014_9_mapeia_1_para_1', () => {
    expect(statusTccPorResultado('APROVADO')).toBe('APROVADO')
    expect(statusTccPorResultado('APROVADO_COM_RESSALVAS')).toBe('APROVADO_COM_RESSALVAS')
    expect(statusTccPorResultado('REPROVADO')).toBe('REPROVADO')
  })
})
