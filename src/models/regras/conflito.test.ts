import { describe, expect, it } from 'vitest'
import type { Banca, StatusBanca } from '../Banca'
import { verificarConflitoSala } from './conflito'

function banca(parcial: Partial<Banca> = {}): Banca {
  return {
    id: 1,
    tccId: 1,
    salaId: 1,
    arquivoAvaliadoId: 1,
    data_hora_inicio: '2026-12-10T14:00:00',
    duracao_minutos: 60,
    modalidade: 'PRESENCIAL',
    status: 'CONFIRMADA',
    criado_em: '2026-12-01T10:00:00',
    ...parcial,
  }
}

const candidata = (inicio: string, salaId: number | null = 1, duracao = 60) => ({
  salaId,
  data_hora_inicio: inicio,
  duracao_minutos: duracao,
})

describe('verificarConflitoSala', () => {
  it('AC_011_1_sobreposicao_retorna_a_banca_em_conflito', () => {
    const existente = banca()
    expect(verificarConflitoSala(candidata('2026-12-10T14:30:00'), [existente])).toBe(existente)
    expect(verificarConflitoSala(candidata('2026-12-10T13:30:00'), [existente])).toBe(existente)
    expect(verificarConflitoSala(candidata('2026-12-10T14:00:00', 1, 15), [existente])).toBe(existente)
  })

  it('AC_011_2_fim_igual_ao_inicio_nao_conflita', () => {
    const existente = banca()
    expect(verificarConflitoSala(candidata('2026-12-10T15:00:00'), [existente])).toBeNull()
    expect(verificarConflitoSala(candidata('2026-12-10T13:00:00'), [existente])).toBeNull()
  })

  it('AC_011_3_salas_diferentes_e_sala_nula_nao_conflitam', () => {
    const existente = banca()
    expect(verificarConflitoSala(candidata('2026-12-10T14:00:00', 2), [existente])).toBeNull()
    expect(verificarConflitoSala(candidata('2026-12-10T14:00:00', null), [existente])).toBeNull()
    expect(
      verificarConflitoSala(candidata('2026-12-10T14:00:00'), [banca({ salaId: undefined })]),
    ).toBeNull()
  })

  it('AC_011_4_cancelada_e_ignorada_e_os_demais_status_ocupam_a_sala', () => {
    expect(verificarConflitoSala(candidata('2026-12-10T14:00:00'), [banca({ status: 'CANCELADA' })])).toBeNull()
    const ocupam: StatusBanca[] = ['REAGENDADA', 'SOLICITADA', 'CONFIRMADA', 'REALIZADA']
    for (const status of ocupam) {
      const existente = banca({ status })
      expect(verificarConflitoSala(candidata('2026-12-10T14:00:00'), [existente])).toBe(existente)
    }
  })

  it('AC_011_7_ignora_a_propria_banca_no_reagendamento', () => {
    const propria = banca({ id: 7 })
    expect(verificarConflitoSala(candidata('2026-12-10T14:00:00'), [propria], 7)).toBeNull()
    const outra = banca({ id: 8 })
    expect(verificarConflitoSala(candidata('2026-12-10T14:00:00'), [propria, outra], 7)).toBe(outra)
  })

  it('compara por data local sem depender de fuso (virada de dia)', () => {
    const existente = banca({ data_hora_inicio: '2026-12-10T23:30:00', duracao_minutos: 60 })
    expect(verificarConflitoSala(candidata('2026-12-11T00:15:00'), [existente])).toBe(existente)
    expect(verificarConflitoSala(candidata('2026-12-11T00:30:00'), [existente])).toBeNull()
  })
})
