import type { Avaliacao } from '../Avaliacao'
import type { ResultadoBanca } from '../Banca'
import type { MembroBanca } from '../MembroBanca'
import type { StatusTcc } from '../Tcc'
import { NUM_AVALIADORES } from './banca'

/** Nota mínima para aprovação (6,00 nunca reprova). */
export const NOTA_MINIMA_APROVACAO = 6
/**
 * A banca só é apurada com as avaliações dos 3 titulares (presidente + 2 avaliadores).
 * Derivada de NUM_AVALIADORES (banca.ts) para as duas constantes da política não divergirem.
 */
export const NUM_TITULARES = 1 + NUM_AVALIADORES
export const PREFIXO_CORRECOES = '[CORREÇÕES]'

/** Arredonda a 2 casas, meio para cima (half-up), sem o ruído do ponto flutuante. */
function arredondar2(valor: number): number {
  const limpo = Number(valor.toPrecision(15))
  const deslocado = Number(`${limpo}e2`)
  // Notação exponencial (valores minúsculos) não aceita o sufixo "e2": usa o caminho simples.
  return Number.isNaN(deslocado) ? Math.round(limpo * 100) / 100 : Math.round(deslocado) / 100
}

/** Média dos titulares com 2 casas (half-up); `null` se a lista for vazia. */
export function calcularNotaFinal(notasTitulares: readonly number[]): number | null {
  if (notasTitulares.length === 0) return null
  const soma = notasTitulares.reduce((acc, n) => acc + n, 0)
  return arredondar2(soma / notasTitulares.length)
}

/** Compara a nota já arredondada: < 6,00 REPROVADO; senão APROVADO_COM_RESSALVAS ou APROVADO. */
export function calcularResultado(notaFinal: number, algumTitularExigiuCorrecoes: boolean): ResultadoBanca {
  if (notaFinal < NOTA_MINIMA_APROVACAO) return 'REPROVADO'
  return algumTitularExigiuCorrecoes ? 'APROVADO_COM_RESSALVAS' : 'APROVADO'
}

/** Parecer que começa com o prefixo (ignorando espaços à esquerda), sensível a maiúsculas. */
export function exigeCorrecoes(parecer: string): boolean {
  return parecer.trimStart().startsWith(PREFIXO_CORRECOES)
}

/** Parecer sem o prefixo, para exibir o texto limpo. */
export function textoDoParecer(parecer: string): string {
  const p = parecer.trimStart()
  return p.startsWith(PREFIXO_CORRECOES) ? p.slice(PREFIXO_CORRECOES.length).trim() : parecer.trim()
}

/** Acrescenta o prefixo quando há correções (sem duplicar); senão devolve o texto aparado. */
export function montarParecer(texto: string, exigeCorrecoesMarcado: boolean): string {
  const marcar = exigeCorrecoesMarcado || exigeCorrecoes(texto)
  return marcar ? `${PREFIXO_CORRECOES} ${textoDoParecer(texto)}`.trimEnd() : texto.trim()
}

/**
 * Apura a banca: média dos titulares (papel ≠ SUPLENTE) e resultado.
 * Devolve `null` enquanto algum dos 3 titulares não avaliou. O suplente é ignorado
 * (nota e correções).
 */
export function apurarBanca(
  membros: readonly MembroBanca[],
  avaliacoes: readonly Avaliacao[],
): { notaFinal: number; resultado: ResultadoBanca } | null {
  const titulares = membros.filter((m) => m.papel !== 'SUPLENTE')
  if (titulares.length !== NUM_TITULARES) return null

  const avaliacoesTitulares: Avaliacao[] = []
  for (const t of titulares) {
    const a = avaliacoes.find((x) => x.membroBancaId === t.id)
    if (!a) return null
    avaliacoesTitulares.push(a)
  }

  const notaFinal = calcularNotaFinal(avaliacoesTitulares.map((a) => a.nota))
  if (notaFinal === null) return null
  const correcoes = avaliacoesTitulares.some((a) => exigeCorrecoes(a.parecer))
  return { notaFinal, resultado: calcularResultado(notaFinal, correcoes) }
}

/** Status do TCC a partir do resultado da banca (mapeamento 1:1). */
export function statusTccPorResultado(resultado: ResultadoBanca): StatusTcc {
  return resultado
}
