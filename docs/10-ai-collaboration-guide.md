# Guia de Colaboracao com IA

## Objetivo

Permitir que qualquer IA entre no projeto e contribua sem reabrir decisoes importantes nem expandir escopo sem querer.

## Ordem minima de leitura antes de codar

1. `README.md`
2. `00-project-brief.md`
3. `01-game-rules.md`
4. `07-tech-stack.md`
5. `08-architecture.md`
6. `13-tasks-current-sprint.md`

## Regras de trabalho

- Trabalhar dentro do escopo do MVP solo-first
- Nao introduzir multiplayer, coop ou classes extras sem pedido explicito
- Nao mover a stack para React sem nova decisao registrada
- Nao tratar o render 3D como fonte da verdade
- Nao criar arquivos duplicados de planejamento sem necessidade

## Como registrar mudancas

- Decisao importante: atualizar `11-decision-log.md`
- Mudanca de regra: atualizar `01-game-rules.md`
- Mudanca de stack ou arquitetura: atualizar `07-tech-stack.md` e `08-architecture.md`
- Nova frente de trabalho: refletir em `12-backlog.md` e `13-tasks-current-sprint.md`

## Como abrir novas tasks

- Primeiro confirmar se a demanda existe em `12-backlog.md`
- Se estiver pronta para execucao, mover para `13-tasks-current-sprint.md`
- Toda task deve ter:
  - objetivo
  - entregavel
  - criterio de pronto

## Comportamentos desejados

- Preferir pequenas entregas verificaveis
- Explicitar assuncoes
- Manter nomes consistentes entre docs e codigo
- Preservar contexto antes de otimizar ou refatorar
