function doisDigitos(n: number): string {
  return String(n).padStart(2, '0')
}

/**
 * Agora no horário local, no formato `AAAA-MM-DDTHH:mm:ss` (sem fuso), o mesmo das
 * datas do db.json. `toISOString()` devolveria UTC e adiantaria 3 horas no Brasil.
 */
export function agoraIsoLocal(data: Date = new Date()): string {
  const dia = `${data.getFullYear()}-${doisDigitos(data.getMonth() + 1)}-${doisDigitos(data.getDate())}`
  const hora = `${doisDigitos(data.getHours())}:${doisDigitos(data.getMinutes())}:${doisDigitos(data.getSeconds())}`
  return `${dia}T${hora}`
}
