import { describe, expect, it } from 'vitest'
import type { StatusBanca } from '../Banca'
import type { StatusTcc } from '../Tcc'
import {
  DURACAO_PADRAO_MINUTOS,
  MAX_SUPLENTES,
  NUM_AVALIADORES,
  montarMembrosBanca,
  podeSolicitarBanca,
  salaIdParaModalidade,
  validarSolicitacaoBanca,
  type FormSolicitacaoBanca,
} from './banca'
import { NUM_TITULARES } from './resultado'

const tcc = { orientadorId: 10 }
const periodo = { inicio_agendamento: '2026-11-01', fim_agendamento: '2027-12-31' }
const formOk: FormSolicitacaoBanca = {
  avaliadoresIds: [20, 30],
  suplenteId: 40,
  data_hora_inicio: '2026-12-10T14:00',
  duracao_minutos: 60,
  modalidade: 'PRESENCIAL',
  salaId: 1,
  link_remoto: '',
}
const erros = (parcial: Partial<FormSolicitacaoBanca>, p = periodo) =>
  validarSolicitacaoBanca({ ...formOk, ...parcial }, tcc, p)

describe('constantes de política', () => {
  it('AC_010_10_constantes_unicas', () => {
    expect(NUM_AVALIADORES).toBe(2)
    expect(MAX_SUPLENTES).toBe(1)
    expect(DURACAO_PADRAO_MINUTOS).toBe(60)
    expect(NUM_TITULARES).toBe(1 + NUM_AVALIADORES)
  })
})

describe('podeSolicitarBanca', () => {
  it('AC_010_1_apto_banca_sem_banca_ativa_pode_solicitar', () => {
    expect(podeSolicitarBanca({ status: 'APTO_BANCA' }, [])).toEqual({ ok: true })
  })

  it('AC_010_1_bancas_canceladas_ou_realizadas_nao_impedem', () => {
    const bancas = [{ status: 'CANCELADA' as StatusBanca }, { status: 'REALIZADA' as StatusBanca }]
    expect(podeSolicitarBanca({ status: 'APTO_BANCA' }, bancas)).toEqual({ ok: true })
  })

  it('AC_010_2_outros_status_do_tcc_sao_bloqueados_com_mensagem', () => {
    const outros: StatusTcc[] = [
      'EM_ANDAMENTO',
      'AGENDADO',
      'APROVADO',
      'APROVADO_COM_RESSALVAS',
      'REPROVADO',
      'CONCLUIDO',
    ]
    for (const status of outros) {
      const r = podeSolicitarBanca({ status }, [])
      expect(r.ok).toBe(false)
      if (!r.ok) expect(r.mensagem).not.toBe('')
    }
  })

  it('AC_010_2_segunda_banca_ativa_e_recusada', () => {
    for (const status of ['SOLICITADA', 'CONFIRMADA', 'REAGENDADA'] as StatusBanca[]) {
      const r = podeSolicitarBanca({ status: 'APTO_BANCA' }, [{ status }])
      expect(r.ok).toBe(false)
    }
  })
})

describe('validarSolicitacaoBanca', () => {
  it('AC_010_5_formulario_valido_nao_tem_erros', () => {
    expect(erros({})).toEqual({})
  })

  it('AC_010_5_suplente_e_opcional', () => {
    expect(erros({ suplenteId: null })).toEqual({})
    expect(erros({ suplenteId: undefined })).toEqual({})
  })

  it('AC_010_10_exige_exatamente_2_avaliadores', () => {
    expect(erros({ avaliadoresIds: [20] }).avaliadoresIds).toBeDefined()
    expect(erros({ avaliadoresIds: [] }).avaliadoresIds).toBeDefined()
    expect(erros({ avaliadoresIds: [20, 30, 50] }).avaliadoresIds).toBeDefined()
  })

  it('AC_010_12_professor_em_dois_papeis_e_erro', () => {
    expect(erros({ avaliadoresIds: [20, 20] }).avaliadoresIds).toBeDefined()
    expect(erros({ suplenteId: 20 }).suplenteId).toBeDefined()
    expect(erros({ avaliadoresIds: [10, 30] }).avaliadoresIds).toBeDefined() // orientador como avaliador
    expect(erros({ suplenteId: 10 }).suplenteId).toBeDefined() // orientador como suplente
  })

  it('AC_010_11_presidente_diferente_do_orientador_e_rejeitado', () => {
    expect(erros({ presidenteId: 99 }).presidenteId).toBeDefined()
    expect(erros({ presidenteId: 10 })).toEqual({})
  })

  it('AC_010_7_presencial_e_hibrida_exigem_sala', () => {
    expect(erros({ modalidade: 'PRESENCIAL', salaId: null }).salaId).toBeDefined()
    expect(erros({ modalidade: 'HIBRIDA', salaId: null, link_remoto: 'https://x.y' }).salaId).toBeDefined()
  })

  it('AC_010_8_remota_exige_link_e_nao_exige_sala', () => {
    expect(erros({ modalidade: 'REMOTA', salaId: null, link_remoto: '' }).link_remoto).toBeDefined()
    expect(erros({ modalidade: 'REMOTA', salaId: null, link_remoto: '  ' }).link_remoto).toBeDefined()
    expect(erros({ modalidade: 'REMOTA', salaId: null, link_remoto: 'https://x.y' })).toEqual({})
  })

  it('AC_010_9_hibrida_exige_sala_e_link', () => {
    expect(erros({ modalidade: 'HIBRIDA', salaId: 1, link_remoto: '' }).link_remoto).toBeDefined()
    expect(erros({ modalidade: 'HIBRIDA', salaId: 1, link_remoto: 'https://x.y' })).toEqual({})
  })

  it('AC_010_8_remota_forca_sala_nula', () => {
    expect(salaIdParaModalidade('REMOTA', 5)).toBeUndefined()
    expect(salaIdParaModalidade('PRESENCIAL', 5)).toBe(5)
    expect(salaIdParaModalidade('HIBRIDA', 5)).toBe(5)
  })

  it('AC_010_13_data_fora_da_janela_e_rejeitada', () => {
    expect(erros({ data_hora_inicio: '2026-10-31T23:59' }).data_hora_inicio).toBeDefined()
    expect(erros({ data_hora_inicio: '2028-01-01T00:00' }).data_hora_inicio).toBeDefined()
  })

  it('AC_010_13_limites_da_janela_sao_inclusivos_ate_23_59_59', () => {
    expect(erros({ data_hora_inicio: '2026-11-01T00:00' })).toEqual({})
    expect(erros({ data_hora_inicio: '2027-12-31T23:59:59' })).toEqual({})
  })

  it('AC_010_13_data_em_formato_invalido_e_rejeitada', () => {
    expect(erros({ data_hora_inicio: '10/12/2026 14:00' }).data_hora_inicio).toBeDefined()
  })

  it('AC_010_14_campos_obrigatorios_vazios_ficam_invalidos', () => {
    const e = erros({ data_hora_inicio: '', modalidade: '' })
    expect(e.data_hora_inicio).toBeDefined()
    expect(e.modalidade).toBeDefined()
  })

  it('AC_010_14_duracao_deve_ser_maior_que_zero', () => {
    expect(erros({ duracao_minutos: 0 }).duracao_minutos).toBeDefined()
    expect(erros({ duracao_minutos: -5 }).duracao_minutos).toBeDefined()
    expect(erros({ duracao_minutos: Number.NaN }).duracao_minutos).toBeDefined()
    expect(erros({ duracao_minutos: 1 })).toEqual({})
  })
})

describe('montarMembrosBanca', () => {
  it('AC_010_11_orientador_do_tcc_e_o_presidente_automatico', () => {
    const membros = montarMembrosBanca(tcc, { avaliadoresIds: [20, 30], suplenteId: 40 })
    const presidentes = membros.filter((m) => m.papel === 'PRESIDENTE')
    expect(presidentes).toEqual([{ professorId: 10, papel: 'PRESIDENTE', status_convite: 'PENDENTE' }])
  })

  it('AC_010_6_membros_nascem_com_convite_pendente_e_papeis_corretos', () => {
    const membros = montarMembrosBanca(tcc, { avaliadoresIds: [20, 30], suplenteId: 40 })
    expect(membros).toHaveLength(4)
    expect(membros.every((m) => m.status_convite === 'PENDENTE')).toBe(true)
    expect(membros.filter((m) => m.papel === 'AVALIADOR').map((m) => m.professorId)).toEqual([20, 30])
    expect(membros.filter((m) => m.papel === 'SUPLENTE').map((m) => m.professorId)).toEqual([40])
  })

  it('AC_010_5_sem_suplente_monta_3_membros', () => {
    expect(montarMembrosBanca(tcc, { avaliadoresIds: [20, 30], suplenteId: null })).toHaveLength(3)
  })
})
