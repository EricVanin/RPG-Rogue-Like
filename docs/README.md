# Documentacao do MVP

Esta pasta concentra a fonte de verdade do MVP web do jogo. O arquivo `GDD.md` continua valendo como visao ampla do produto, mas os arquivos em `docs/` definem o recorte jogavel que vamos construir agora.

## Ordem de leitura recomendada

Para IA e novos devs:

1. `README.md`
2. `00-project-brief.md`
3. `01-game-rules.md`
4. `02-core-loop.md`
5. `07-tech-stack.md`
6. `08-architecture.md`
7. `13-tasks-current-sprint.md`

Leitura complementar por area:

- Classe e conteudo: `03-warrior-class.md`, `04-enemies-and-encounters.md`, `05-run-progression.md`
- Direcao criativa: `06-visual-direction.md`
- Contratos tecnicos: `09-content-schema.md`
- Organizacao do trabalho: `10-ai-collaboration-guide.md`, `11-decision-log.md`, `12-backlog.md`, `14-roadmap-mvp.md`

## Fonte de verdade

- Visao macro: `../GDD.md`
- Escopo oficial do MVP: `00-project-brief.md`
- Regras canonicas do jogo: `01-game-rules.md`
- Arquitetura oficial: `08-architecture.md`
- Fila ativa de implementacao: `13-tasks-current-sprint.md`

## Regras de manutencao

- Mudou escopo, regra, stack ou direcao? Atualize primeiro `11-decision-log.md`.
- Mudou conteudo do jogo? Atualize o arquivo tematico correspondente e ajuste backlog ou tasks.
- Nao introduzir features novas no codigo sem registrar antes em docs.
- Em caso de conflito entre arquivos, vale o mais especifico para o MVP.
