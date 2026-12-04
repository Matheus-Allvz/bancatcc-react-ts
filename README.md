# BancaTCC

Sistema web para gerenciar o agendamento de bancas de Trabalho de Conclusão de Curso (TCC): cadastro de TCCs e versões em PDF, aprovação pelo orientador, solicitação e confirmação de bancas, avaliação dos membros e apuração do resultado.

Front-end em React + TypeScript (Vite), com Bootstrap, e uma API fake com JSON Server.

## Integrante

- **Matheus Alves da Costa** (trabalho individual)

## Como executar

Requisitos: Node.js e npm.

```bash
# 1. Instalar as dependências
npm install

# 2. Subir a API (JSON Server 0.17.4, porta 3001, lê e grava o db.json)
npm run api

# 3. Em outro terminal, subir a aplicação (Vite)
npm run dev
```

Abra o endereço mostrado pelo Vite (normalmente http://localhost:5173). A API responde em http://localhost:3001.

Outros comandos:

| Comando | O que faz |
|---|---|
| `npm run build` | Confere os tipos (TypeScript estrito) e gera o build em `dist/` |
| `npm run lint` | Roda o lint (inclui a proibição de `any`) |
| `npm test` | Roda os testes unitários (Vitest) das regras puras e dos services |
| `npm run checar-db` | Confere a integridade do `db.json` (chaves estrangeiras, unicidade, mínimos do seed) |

## Usuários de teste

A senha de todos é **`123`**.

| Perfil | Nome | E-mail |
|---|---|---|
| Aluno | Ana Aluna | `ana@univ.edu.br` |
| Aluno | Bruno Souza | `bruno@univ.edu.br` |
| Aluno | Clara Dias | `clara@univ.edu.br` |
| Aluno | Diego Rocha | `diego@univ.edu.br` |
| Professor | Carlos Lima | `carlos@univ.edu.br` |
| Professor | Marina Alves | `marina@univ.edu.br` |
| Professor | Paulo Ramos | `paulo@univ.edu.br` |
| Professor | Renata Gomes | `renata@univ.edu.br` |
| Coordenador | Helena Costa | `helena@univ.edu.br` |

Igor Inativo (`igor@univ.edu.br`) é um usuário **inativo**, usado para testar o bloqueio de login.

## Requisitos implementados

Obrigatórios (RF01–RF14):

- [x] **RF01** Login e controle de acesso por perfil (Aluno, Professor, Coordenador)
- [x] **RF02** CRUD de salas
- [x] **RF03** CRUD de períodos letivos
- [x] **RF04** CRUD de professores (titulação, professor externo e instituição de origem)
- [x] **RF05** Cadastro de TCC (com orientador, coorientador opcional e período escolhido numa lista)
- [x] **RF06** Envio de versões do TCC em PDF
- [x] **RF07** Validação do arquivo (somente PDF, até 20 MB)
- [x] **RF08** Histórico de versões do TCC
- [x] **RF09** Aprovação ou rejeição da versão pelo orientador
- [x] **RF10** Solicitação de banca (orientador como presidente, 2 avaliadores e 1 suplente opcional)
- [x] **RF11** Conflito de sala e reagendamento
- [x] **RF12** Agenda de bancas do coordenador (confirmar, reagendar e cancelar)
- [x] **RF13** Avaliação da banca por cada membro
- [x] **RF14** Nota final, resultado e atualização do status do TCC

Bônus (RF15–RF18):

- [x] **RF15** Disponibilidade dos professores e horários livres em comum na solicitação de banca
- [x] **RF16** Ata imprimível da banca
- [x] **RF17** Notificações com indicador de não lidas
- [x] **RF18** Painéis iniciais por perfil (contadores e próximas ações)

Extras pedidos além do enunciado:

- [x] CRUD de **cursos** pelo coordenador
- [x] CRUD de **alunos** pelo coordenador (cria também o usuário de acesso)

## Desvios do modelo de dados (MER)

- **`senha` em texto simples** no lugar de `senha_hash`, como o enunciado permite. Qualquer pessoa com acesso à API lê as senhas em `/usuarios`.
- **Exigência de correções sem campo novo:** a avaliação não tem campo extra para isso. Um parecer que **começa com `[CORREÇÕES]`** conta como exigência de correções. A tela acrescenta o prefixo quando o membro marca "Exige correções". Só o presidente da banca informa o prazo de correções.
- **Chaves estrangeiras opcionais** (`Banca.salaId` em banca remota, `Tcc.coorientadorId`, `Notificacao.bancaId`) não são gravadas como `null`: a chave é omitida quando não há valor. Motivo: o JSON Server 0.17.4 retorna erro 500 em qualquer DELETE enquanto existir uma chave estrangeira `null` no `db.json`. Ausente equivale ao "nulo" do MER.

## Avisos

- **Não use dados reais.** Todos os dados do `db.json` são fictícios, a senha é guardada em texto simples e o login é feito no navegador. Não exponha a porta 3001.
- **Datas do seed:** o período letivo `2026-2` tem janela de agendamento de 01/11/2026 a 31/12/2027, e as bancas do seed são de dezembro de 2026. Se o roteiro de testes for executado depois dessa janela, ajuste as datas do período e das bancas no `db.json`.
- **O JSON Server grava no `db.json`** enquanto você usa o sistema. Para voltar ao estado inicial, restaure o arquivo (por exemplo, `git checkout db.json`).
- Os PDFs não são guardados: o sistema registra só os metadados (nome, tamanho, tipo, versão e data).
