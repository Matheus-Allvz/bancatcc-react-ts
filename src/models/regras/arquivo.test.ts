import { describe, expect, it } from 'vitest'
import { TAMANHO_MAX_PDF_BYTES, proximaVersao, validarArquivoPdf } from './arquivo'

describe('validarArquivoPdf', () => {
  it('AC_007_1_aceita_pdf_ate_20_mib_inclusive', () => {
    expect(validarArquivoPdf({ type: 'application/pdf', size: 1024 })).toEqual({ valido: true })
    expect(validarArquivoPdf({ type: 'application/pdf', size: TAMANHO_MAX_PDF_BYTES })).toEqual({ valido: true })
  })

  it('AC_007_2_rejeita_acima_de_20_mib_por_um_byte', () => {
    const r = validarArquivoPdf({ type: 'application/pdf', size: TAMANHO_MAX_PDF_BYTES + 1 })
    expect(r).toMatchObject({ valido: false, motivo: 'TAMANHO' })
    if (!r.valido) expect(r.mensagem).toMatch(/20 MB/)
  })

  it('AC_007_3_rejeita_tipo_diferente_de_pdf', () => {
    const r = validarArquivoPdf({ type: 'image/png', size: 10 })
    expect(r).toMatchObject({ valido: false, motivo: 'TIPO' })
    if (!r.valido) expect(r.mensagem).toMatch(/PDF/)
  })

  it('AC_007_3_checa_tipo_antes_do_tamanho', () => {
    const r = validarArquivoPdf({ type: 'text/plain', size: TAMANHO_MAX_PDF_BYTES * 2 })
    expect(r).toMatchObject({ valido: false, motivo: 'TIPO' })
  })
})

describe('proximaVersao', () => {
  it('AC_006_4_lista_vazia_gera_versao_1', () => {
    expect(proximaVersao([])).toBe(1)
  })

  it('AC_006_4_n_versoes_gera_n_mais_1', () => {
    expect(proximaVersao([{ versao: 1 }, { versao: 2 }, { versao: 3 }])).toBe(4)
  })

  it('AC_006_4_usa_o_maior_numero_mesmo_fora_de_ordem', () => {
    expect(proximaVersao([{ versao: 3 }, { versao: 1 }])).toBe(4)
  })
})
