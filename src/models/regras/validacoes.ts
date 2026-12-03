/** Erros por campo (chave = nome do campo do formulário); objeto vazio = válido. */
export type Erros<T> = Partial<Record<keyof T, string>>

const OBRIGATORIO = 'Campo obrigatório.'

function vazio(valor: string | undefined | null): boolean {
  return valor === undefined || valor === null || valor.trim() === ''
}

/** Nota: número finito em [0, 10]. */
export function validarNota(nota: number): string | null {
  if (typeof nota !== 'number' || !Number.isFinite(nota)) return 'Informe uma nota válida.'
  if (nota < 0 || nota > 10) return 'A nota deve estar entre 0 e 10.'
  return null
}

export interface FormPeriodo {
  descricao: string
  inicio_agendamento: string
  fim_agendamento: string
  prazo_envio_pre_banca: string
  prazo_envio_versao_final: string
}

/** Datas AAAA-MM-DD comparam bem como texto (sem `new Date`, D-16). */
export function validarPeriodo(form: FormPeriodo): Erros<FormPeriodo> {
  const erros: Erros<FormPeriodo> = {}
  const campos: (keyof FormPeriodo)[] = [
    'descricao',
    'inicio_agendamento',
    'fim_agendamento',
    'prazo_envio_pre_banca',
    'prazo_envio_versao_final',
  ]
  for (const campo of campos) {
    if (vazio(form[campo])) erros[campo] = OBRIGATORIO
  }
  if (!erros.inicio_agendamento && !erros.fim_agendamento && form.fim_agendamento < form.inicio_agendamento) {
    erros.fim_agendamento = 'O fim do agendamento não pode ser anterior ao início.'
  }
  return erros
}

export interface FormTcc {
  titulo: string
  resumo: string
  palavras_chave: string
  orientadorId: string
  coorientadorId: string
  periodoId: string
}

/** Ids chegam como texto dos `Select`; coorientador é opcional. */
export function validarTcc(form: FormTcc): Erros<FormTcc> {
  const erros: Erros<FormTcc> = {}
  const obrigatorios: (keyof FormTcc)[] = ['titulo', 'resumo', 'palavras_chave', 'orientadorId', 'periodoId']
  for (const campo of obrigatorios) {
    if (vazio(form[campo])) erros[campo] = OBRIGATORIO
  }
  if (!erros.orientadorId && !vazio(form.coorientadorId) && form.coorientadorId === form.orientadorId) {
    erros.coorientadorId = 'O coorientador deve ser diferente do orientador.'
  }
  return erros
}

export interface FormSala {
  nome: string
  bloco: string
  capacidade: string
}

/** `capacidade` deve ser inteiro > 0. */
export function validarSala(form: FormSala): Erros<FormSala> {
  const erros: Erros<FormSala> = {}
  if (vazio(form.nome)) erros.nome = OBRIGATORIO
  if (vazio(form.bloco)) erros.bloco = OBRIGATORIO
  if (vazio(form.capacidade)) {
    erros.capacidade = OBRIGATORIO
  } else if (!/^\d+$/.test(form.capacidade.trim()) || Number(form.capacidade) <= 0) {
    erros.capacidade = 'A capacidade deve ser um número inteiro maior que zero.'
  }
  return erros
}

export interface FormProfessor {
  nome: string
  email: string
  senha: string
  siape: string
  titulacao: string
  area_atuacao: string
  externo: boolean
  instituicao_origem: string
}

export interface FormCurso {
  nome: string
  codigo: string
  /** id do coordenador, como texto vindo do Select */
  coordenadorId: string
}

/** Curso: nome, código e coordenador responsável são obrigatórios. */
export function validarCurso(form: FormCurso): Erros<FormCurso> {
  const erros: Erros<FormCurso> = {}
  if (vazio(form.nome)) erros.nome = 'Informe o nome.'
  if (vazio(form.codigo)) erros.codigo = 'Informe o código.'
  if (vazio(form.coordenadorId)) erros.coordenadorId = 'Selecione o coordenador.'
  return erros
}

/** Externo habilita (e exige) `instituicao_origem`; interno ignora o campo. */
export function validarProfessor(form: FormProfessor): Erros<FormProfessor> {
  const erros: Erros<FormProfessor> = {}
  const obrigatorios: (keyof FormProfessor)[] = ['nome', 'email', 'senha', 'siape', 'titulacao', 'area_atuacao']
  for (const campo of obrigatorios) {
    if (vazio(form[campo] as string)) erros[campo] = OBRIGATORIO
  }
  if (!erros.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
    erros.email = 'Informe um e-mail válido.'
  }
  if (form.externo && vazio(form.instituicao_origem)) {
    erros.instituicao_origem = 'Informe a instituição de origem do professor externo.'
  }
  return erros
}

export interface FormAluno {
  nome: string
  email: string
  senha: string
  matricula: string
  /** id do curso, como texto vindo do Select */
  cursoId: string
}

/** Aluno: nome, e-mail (formato), senha, matrícula e curso são obrigatórios. */
export function validarAluno(form: FormAluno): Erros<FormAluno> {
  const erros: Erros<FormAluno> = {}
  if (vazio(form.nome)) erros.nome = 'Informe o nome.'
  if (vazio(form.email)) erros.email = 'Informe o e-mail.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) erros.email = 'Informe um e-mail válido.'
  if (vazio(form.senha)) erros.senha = 'Informe a senha.'
  if (vazio(form.matricula)) erros.matricula = 'Informe a matrícula.'
  if (vazio(form.cursoId)) erros.cursoId = 'Selecione o curso.'
  return erros
}
