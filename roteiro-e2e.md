# Roteiro e2e — registro de execução

**Situação: pendente — a pessoa executa o roteiro no navegador.**

Nenhum critério de aceite (AC) de tipo `[e2e]` foi executado no navegador por quem implementou: o ambiente de desenvolvimento só rodou `npm run build`, `npm run lint` e `npm test`. Cada critério abaixo fica como **pendente** até a pessoa conferir.

## Como executar

1. Em um terminal: `npm run api` (JSON Server na porta 3001, sobre o `db.json` do seed).
2. Em outro: `npm run dev` e abrir o endereço mostrado (porta 5173).
3. Entrar com os usuários de teste do README (senha `123`) e percorrer as telas.
4. Para voltar ao estado inicial, restaurar o `db.json` com `git checkout db.json`.

## Registro por área (preencher: OK / FALHOU + observação)

| Área | ACs | Resultado |
|---|---|---|
| Login e guarda por perfil (RF01) | AC-001.1 a 001.7 | pendente |
| Salas (RF02) | AC-002.1 a 002.6 | pendente |
| Períodos letivos (RF03) | AC-003.1 a 003.4, 003.6, 003.7 | pendente |
| Professores (RF04) | AC-004.1 a 004.8 | pendente |
| Cadastro de TCC (RF05) | AC-005.1 a 005.5, 005.7 a 005.9 | pendente |
| Envio de PDF (RF06, RF07) | AC-006.1 a 006.3, 006.7, AC-007.4 a 007.6 | pendente |
| Histórico de versões (RF08) | AC-008.1 a 008.5 | pendente |
| Aprovação do PDF (RF09) | AC-009.1 a 009.7 | pendente |
| Solicitar banca (RF10, RF11) | AC-010.3 a 010.10, 010.13, 010.14, AC-011.5, 011.6 | pendente |
| Agenda de bancas (RF12) | AC-012.1 a 012.9, AC-011.8 | pendente |
| Avaliação e resultado (RF13, RF14) | AC-013.1, 013.3 a 013.9, AC-014.10 | pendente |
| Cursos e alunos (extra) | AC-022.1 a 022.8, AC-023.1 a 023.10 | pendente |
| Bônus: disponibilidade, ata, notificações, painéis | AC-015.1, 015.2, AC-016.1, AC-017.1, 017.2, AC-018.1, 018.2 | pendente |
| Build | AC-019.1 | **OK** — `npm run build` sem erros |
