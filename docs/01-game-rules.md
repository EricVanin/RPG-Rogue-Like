# Regras do Jogo

## Estrutura do combate

- Combate por turnos em grid
- Arena padrao do MVP: `8x8`
- Movimento ortogonal
- Um combate termina quando todas as unidades de um lado forem derrotadas

## Ordem de turno

- A iniciativa e determinada no inicio do combate
- A ordem permanece ciclica durante o encontro
- Empates usam prioridade fixa: jogador, elite, inimigo comum, summon

## Economia de turno

Cada unidade tem, por turno:

- 1 acao principal
- 1 acao bonus
- 1 reserva de movimento

Se uma regra nao disser o contrario:

- Ataques e skills ofensivas usam acao principal
- Defesas curtas, buffs rapidos e reposicionamentos especiais usam acao bonus
- Mover nao consome acao principal

## Movimento

- Movimento base do guerreiro: `3 tiles`
- Nao existe diagonal no MVP
- Tiles ocupados bloqueiam passagem
- Custo por tile e fixo
- O jogador pode encerrar o turno sem gastar todo o movimento

## Alcance e alvo

- Alcance corpo a corpo: `1 tile`
- Alcance de skill e medido em tiles ortogonais
- Linha de visao simplificada no MVP:
  - ataques melee nao usam linha de visao
  - ataques e skills a distancia falham se houver obstaculo solido

## Dano e mitigacao

Formula base:

`dano final = max(1, ataque + modificadores - defesa alvo - reducoes temporarias)`

Regras:

- Todo dano causa pelo menos `1`
- Escudo temporario absorve antes do HP
- Critico fica fora do MVP inicial

## Status iniciais do MVP

- `stun`: perde a acao principal do proximo turno
- `slow`: reduz movimento em `1`
- `shield`: concede escudo temporario
- `bleed`: recebe dano no inicio do proprio turno

## Regras canonicas

- Se uma habilidade mover e causar dano, o movimento resolve primeiro
- Cooldown comeca a contar apos a resolucao da habilidade
- Efeitos por turno disparam no inicio do turno da unidade afetada
- Derrota ocorre quando HP chega a `0`
- Nao existe revive no MVP
