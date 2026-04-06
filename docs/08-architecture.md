# Arquitetura

## Principio central

Separar simulacao, render, UI e conteudo desde o inicio. O estado do jogo nao pode morar em objetos da cena 3D.

## Estrutura sugerida

```text
src/
  game/
    simulation/
    content/
    input/
    run/
  render/
    app/
    camera/
    scene/
    objects/
    fx/
    adapters/
  ui/
    hud/
    screens/
    overlays/
  shared/
    types/
    utils/
```

## Responsabilidades

- `game/simulation`: regras de combate, turnos, dano, IA, status
- `game/content`: definicoes de unidades, skills, encontros, upgrades, nos
- `game/input`: mapeamento de acao do jogador
- `game/run`: progressao da run, mapa de nos, recompensas
- `render/*`: cena, camera, luz, animacao, feedback visual
- `ui/*`: HUD, node map, telas de vitoria ou derrota
- `shared/*`: tipos, constantes e utilitarios puros

## Fluxo de estado

1. Input do jogador gera uma intencao
2. A simulacao valida e aplica a acao
3. O estado atualizado produz eventos
4. O render e a UI consomem snapshot + eventos
5. FX e animacoes reforcam o resultado visual

## Convencoes de mundo

- Camera isometrica fixa
- Grid ortogonal `8x8`
- Arena em unidades consistentes com o grid
- Objetos visuais ancorados ao centro do tile
- Colisao do MVP resolvida por ocupacao de tile, nao por fisica

## UI e overlay

- Barra de vida, cooldown e turno atual em DOM
- Mapa de nos em DOM
- Telas de recompensa e loja em DOM
- Canvas 3D fica reservado ao playfield

## Persistencia

- O MVP precisa apenas de estado de sessao
- Save persistente e opcional depois do vertical slice

## Observabilidade

- Flags de debug para mostrar grid, turno, alcance e HP
- Logs de evento da simulacao para testes e replay simples
