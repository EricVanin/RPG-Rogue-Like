# Tasks da Sprint Atual

## Status da sprint anterior

Sprint concluida em `2026-04-06`.

Entregas fechadas:

- scaffold tecnico com `Vite + TypeScript + Three.js`
- arena tatica `8x8` com camera isometrica
- simulacao de combate com alternancia de turnos e encerramento do encontro
- guerreiro jogavel com `Slash`, `Shield Bash` e `Guard`
- HUD minima com HP, turno, cooldown, log e acoes
- `Raider` funcional com IA basica

## Status da sprint atual

Sprint concluida em `2026-04-06`.

Entregas fechadas:

- `Whirlwind` implementado
- `Cult Archer` e `Bone Acolyte` implementados
- `3` encontros encadeados com `2 a 4` inimigos
- HUD com leitura tatica mais forte
- tela de recompensa `1 entre 3`
- elite `Iron Warden`

## Objetivo da proxima sprint

Sair do slice de combate encadeado e entrar no primeiro loop real de run, conectando combate, mapa de nos e telas intermediarias.

## Status da sprint atual

Sprint concluida em `2026-04-06`.

Entregas fechadas:

- mapa de nos inicial com rota curta
- `RunState` separado do `CombatState`
- loja simples com `gold`
- `2` eventos simples
- boss `Fallen Captain`
- tela de resultado da run

## Objetivo da proxima sprint

Polir a run completa do MVP com melhor tuning, feedback visual, debug e mais variedade curta de conteudo.

## Tasks ativas

### 1. Tuning de economia e curva

- Entregavel: ajuste de `gold`, cura, loja e recompensas
- Pronto quando: a run nao depender de uma unica rota boa para chegar viva no boss

### 2. Expandir pool de upgrades

- Entregavel: mais upgrades de atributo, habilidade e passivo
- Pronto quando: repetidas runs curtas apresentarem escolhas diferentes com impacto legivel

### 3. Polir feedback visual e UX

- Entregavel: melhorias em camera, selecao de tile e VFX simples
- Pronto quando: alcance, hit, guard e turno forem entendidos sem ambiguidade

### 4. Ferramentas de debug

- Entregavel: overlays de grid, alcance, turno e estado da run
- Pronto quando: tuning puder ser feito sem depender de inspeção manual no codigo

### 5. Variar conteudo curto da run

- Entregavel: mais encontros, mais um evento e pelo menos uma arena extra
- Pronto quando: duas runs seguidas nao parecerem identicas

### 6. Rodada de playtest interno

- Entregavel: checklist preenchido com achados de balanceamento e leitura
- Pronto quando: houver lista priorizada de ajustes para o fechamento do MVP

## Entraves atuais

- O slice ainda usa proxies 3D gerados em codigo, sem `GLB` real
- Os valores de `gold`, cura e upgrades ainda sao placeholder de tuning
- O boss e a loja estao jogaveis, mas ainda sem feedback visual dedicado
- A run existe, mas a variedade de conteudo ainda e baixa

## Tarefas ainda bloqueadas

- Save de sessao
