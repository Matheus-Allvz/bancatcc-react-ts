import { describe, expect, it } from 'vitest'
import { agoraIsoLocal } from './data'

describe('agoraIsoLocal', () => {
  it('usa os componentes locais da data, sem converter para UTC', () => {
    // new Date(ano, mês, dia, ...) é sempre hora local, em qualquer fuso
    expect(agoraIsoLocal(new Date(2026, 11, 1, 23, 5, 9))).toBe('2026-12-01T23:05:09')
    expect(agoraIsoLocal(new Date(2027, 0, 2, 0, 0, 0))).toBe('2027-01-02T00:00:00')
  })
})
