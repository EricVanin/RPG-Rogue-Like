# Classe: Guerreiro

## Fantasia

Classe de linha de frente que domina espacos curtos, aguenta pressao e transforma bom posicionamento em vantagem. O guerreiro deve parecer seguro, pesado e decisivo, nao rapido nem explosivo.

## Norte visual

O heroi deve se inspirar na referencia salva em `assets/references/initial-classes/`, com:

- elmo fechado de leitura forte
- crista vermelha
- escudo grande como assinatura visual
- espada de uma mao
- proporcao stylized heroica

Na adaptacao para o jogo, o foco e comunicar defesa, peso e confianca em camera isometrica.

## Papel tatico

- Entrar primeiro na zona de risco
- Punir inimigos adjacentes
- Absorver dano
- Controlar pequenos grupos

## Atributos base sugeridos

- HP: `32`
- Ataque: `8`
- Defesa: `4`
- Movimento: `3`
- Iniciativa: media

Esses numeros sao ponto de partida para tuning, nao contrato definitivo de balanceamento.

## Kit inicial

### Ataque basico: Slash

- Tipo: corpo a corpo
- Alcance: `1`
- Custo: acao principal
- Efeito: dano simples em alvo adjacente

### Shield Bash

- Tipo: controle
- Alcance: `1`
- Custo: acao principal
- Cooldown: `2`
- Efeito: dano baixo + aplica `stun` curto ou empurra `1` tile

### Guard

- Tipo: defesa
- Custo: acao bonus
- Cooldown: `2`
- Efeito: ganha `shield` temporario ate o proximo turno

### Whirlwind

- Tipo: area curta
- Alcance: adjacente
- Custo: acao principal
- Cooldown: `3`
- Efeito: dano em inimigos ortogonais adjacentes

## Curva de evolucao esperada

- Inicio: kit seguro e previsivel
- Meio da run: mais pressao em area, mais consistencia defensiva
- Fim da run: guerreiro vira ancora de combate com boa resposta a grupos

## Identidade de upgrades

Priorizar:

- sobrevivencia ativa
- recompensa por ficar adjacente
- sinergia entre escudo, controle e area curta
