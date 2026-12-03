import { describe, expect, it } from 'vitest'
import { horariosLivresEmComum } from './disponibilidade'

const dia = '2026-12-10'
const i = (inicio: string, fim: string) => ({ inicio: `${dia}T${inicio}:00`, fim: `${dia}T${fim}:00` })

describe('horariosLivresEmComum', () => {
  it('sobreposição parcial devolve só a parte comum', () => {
    const r = horariosLivresEmComum([[i('08:00', '12:00')], [i('10:00', '16:00')]])
    expect(r).toEqual([i('10:00', '12:00')])
  })

  it('sobreposição total devolve o intervalo menor', () => {
    const r = horariosLivresEmComum([[i('08:00', '18:00')], [i('10:00', '11:00')]])
    expect(r).toEqual([i('10:00', '11:00')])
  })

  it('sem sobreposição devolve lista vazia (inclusive fim = início)', () => {
    expect(horariosLivresEmComum([[i('08:00', '10:00')], [i('11:00', '12:00')]])).toEqual([])
    expect(horariosLivresEmComum([[i('08:00', '10:00')], [i('10:00', '12:00')]])).toEqual([])
  })

  it('considera todos os membros', () => {
    const r = horariosLivresEmComum([[i('08:00', '18:00')], [i('09:00', '17:00')], [i('13:00', '20:00')]])
    expect(r).toEqual([i('13:00', '17:00')])
  })

  it('vários intervalos por membro', () => {
    const r = horariosLivresEmComum([
      [i('08:00', '10:00'), i('14:00', '18:00')],
      [i('09:00', '15:00')],
    ])
    expect(r).toEqual([i('09:00', '10:00'), i('14:00', '15:00')])
  })

  it('membro sem disponibilidade ou lista vazia não tem horário em comum', () => {
    expect(horariosLivresEmComum([[i('08:00', '18:00')], []])).toEqual([])
    expect(horariosLivresEmComum([])).toEqual([])
  })

  it('aceita hora sem segundos (datetime-local)', () => {
    const r = horariosLivresEmComum([
      [{ inicio: `${dia}T08:00`, fim: `${dia}T12:00` }],
      [{ inicio: `${dia}T10:00:00`, fim: `${dia}T16:00:00` }],
    ])
    expect(r).toEqual([i('10:00', '12:00')])
  })
})
