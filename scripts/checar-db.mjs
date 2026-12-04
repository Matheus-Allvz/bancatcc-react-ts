// Integridade do seed (db.json): FKs, unicidade, mínimos do AC-020.4–10 e nota final das bancas.
// Uso: node scripts/checar-db.mjs [caminho/do/db.json]   (padrão: ./db.json)
// Sai com 0 se tudo estiver certo e 1 se houver qualquer problema.
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

const caminho = resolve(process.argv[2] ?? 'db.json')
const problemas = []
const erro = (msg) => problemas.push(msg)

let db
try {
  db = JSON.parse(readFileSync(caminho, 'utf8'))
} catch (e) {
  console.error(`Não foi possível ler ${caminho}: ${e.message}`)
  process.exit(1)
}

// AC-020.1: uma coleção por entidade
const COLECOES = [
  'usuarios', 'cursos', 'alunos', 'professores', 'periodos', 'tccs', 'arquivos', 'salas',
  'disponibilidades', 'bancas', 'membrosBanca', 'avaliacoes', 'atas', 'notificacoes',
]
for (const c of COLECOES) {
  if (!Array.isArray(db[c])) erro(`Coleção ausente ou inválida: ${c}`)
}
if (problemas.length > 0) finalizar()

const col = (nome) => db[nome]
const ids = Object.fromEntries(COLECOES.map((c) => [c, new Set(col(c).map((x) => x.id))]))

// ids únicos e numéricos
for (const c of COLECOES) {
  const vistos = new Set()
  for (const x of col(c)) {
    if (typeof x.id !== 'number') erro(`${c}: registro sem id numérico (${JSON.stringify(x).slice(0, 60)})`)
    else if (vistos.has(x.id)) erro(`${c}: id duplicado ${x.id}`)
    vistos.add(x.id)
  }
}

// Chaves estrangeiras: [coleção, campo, coleção alvo, opcional]
const FKS = [
  ['cursos', 'coordenadorId', 'usuarios'],
  ['alunos', 'usuarioId', 'usuarios'],
  ['alunos', 'cursoId', 'cursos'],
  ['professores', 'usuarioId', 'usuarios'],
  ['tccs', 'alunoId', 'alunos'],
  ['tccs', 'orientadorId', 'professores'],
  ['tccs', 'coorientadorId', 'professores', true],
  ['tccs', 'periodoId', 'periodos'],
  ['arquivos', 'tccId', 'tccs'],
  ['arquivos', 'enviadoPorId', 'usuarios'],
  ['disponibilidades', 'professorId', 'professores'],
  ['bancas', 'tccId', 'tccs'],
  ['bancas', 'salaId', 'salas', true],
  ['bancas', 'arquivoAvaliadoId', 'arquivos'],
  ['membrosBanca', 'bancaId', 'bancas'],
  ['membrosBanca', 'professorId', 'professores'],
  ['avaliacoes', 'membroBancaId', 'membrosBanca'],
  ['atas', 'bancaId', 'bancas'],
  ['notificacoes', 'usuarioId', 'usuarios'],
  ['notificacoes', 'bancaId', 'bancas', true],
]
for (const [colecao, campo, alvo, opcional] of FKS) {
  for (const x of col(colecao)) {
    const v = x[campo]
    if (v === undefined || v === null) {
      if (!opcional) erro(`${colecao}#${x.id}: FK obrigatória ${campo} ausente`)
    } else if (!ids[alvo].has(v)) {
      erro(`${colecao}#${x.id}: ${campo}=${v} não existe em ${alvo}`)
    }
  }
}

// Chave estrangeira nunca é gravada como null: o JSON Server 0.17.4 dá erro 500 em qualquer DELETE
// enquanto existir uma FK nula. Sem valor, a chave deve ser omitida.
for (const c of COLECOES) {
  for (const x of col(c)) {
    for (const [campo, valor] of Object.entries(x)) {
      if (campo.endsWith('Id') && valor === null) erro(`${c}#${x.id}: ${campo} não pode ser null (omita a chave)`)
    }
  }
}

// Unicidade
const unico = (colecao, campo) => {
  const vistos = new Map()
  for (const x of col(colecao)) {
    const v = x[campo]
    if (v === undefined || v === null) continue
    if (vistos.has(v)) erro(`${colecao}: ${campo} duplicado (${v}) nos ids ${vistos.get(v)} e ${x.id}`)
    else vistos.set(v, x.id)
  }
}
unico('usuarios', 'email')
unico('professores', 'siape')
unico('alunos', 'matricula')
unico('cursos', 'codigo')

// Vínculos de perfil
const usuarioPorId = new Map(col('usuarios').map((u) => [u.id, u]))
for (const a of col('alunos')) {
  if (usuarioPorId.get(a.usuarioId)?.perfil !== 'ALUNO') erro(`alunos#${a.id}: usuário ${a.usuarioId} não tem perfil ALUNO`)
}
for (const p of col('professores')) {
  if (usuarioPorId.get(p.usuarioId)?.perfil !== 'PROFESSOR') erro(`professores#${p.id}: usuário ${p.usuarioId} não tem perfil PROFESSOR`)
}
for (const c of col('cursos')) {
  if (usuarioPorId.get(c.coordenadorId)?.perfil !== 'COORDENADOR') erro(`cursos#${c.id}: coordenador ${c.coordenadorId} não tem perfil COORDENADOR`)
}

// AC-020.11: arquivos só com metadados
const CAMPOS_PROIBIDOS = ['conteudo', 'content', 'base64', 'dados', 'data', 'blob']
for (const a of col('arquivos')) {
  for (const campo of CAMPOS_PROIBIDOS) {
    if (campo in a) erro(`arquivos#${a.id}: campo "${campo}" sugere conteúdo do PDF (só metadados são permitidos)`)
  }
}

// AC-020.4–10: mínimos
const MINIMOS = [
  ['AC-020.4', 'alunos', 2],
  ['AC-020.5', 'professores', 4],
  ['AC-020.6', 'salas', 3],
  ['AC-020.7', 'periodos', 1],
  ['AC-020.8', 'tccs', 2],
  ['AC-020.9', 'bancas', 2],
]
for (const [ac, colecao, minimo] of MINIMOS) {
  if (col(colecao).length < minimo) erro(`${ac}: ${colecao} tem ${col(colecao).length}, mínimo ${minimo}`)
}
for (const perfil of ['ALUNO', 'PROFESSOR', 'COORDENADOR']) {
  if (!col('usuarios').some((u) => u.perfil === perfil)) erro(`AC-020.10: nenhum usuário com perfil ${perfil}`)
}

// Nota final das bancas realizadas = média (half-up, 2 casas) das avaliações dos titulares
const arredondar2 = (v) => Math.round(Number(`${Number(v.toPrecision(15))}e2`)) / 100
for (const b of col('bancas')) {
  if (b.nota_final === null || b.nota_final === undefined) continue
  const titulares = col('membrosBanca').filter((m) => m.bancaId === b.id && m.papel !== 'SUPLENTE')
  const notas = []
  for (const t of titulares) {
    const av = col('avaliacoes').find((a) => a.membroBancaId === t.id)
    if (!av) erro(`bancas#${b.id}: tem nota_final, mas o titular (membro ${t.id}) não avaliou`)
    else notas.push(av.nota)
  }
  if (notas.length > 0 && notas.length === titulares.length) {
    const esperada = arredondar2(notas.reduce((s, n) => s + n, 0) / notas.length)
    if (esperada !== b.nota_final) erro(`bancas#${b.id}: nota_final=${b.nota_final}, mas a média dos titulares é ${esperada}`)
  }
}

finalizar()

function finalizar() {
  if (problemas.length > 0) {
    console.error(`Integridade do seed: ${problemas.length} problema(s) em ${caminho}`)
    for (const p of problemas) console.error(`  - ${p}`)
    process.exit(1)
  }
  console.log(`Integridade do seed OK (${caminho})`)
  process.exit(0)
}
