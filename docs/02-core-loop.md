# Core Loop

## Fluxo da run

1. Iniciar run
2. Gerar seed e mapa de nos
3. Escolher proximo no disponivel
4. Resolver encontro
5. Receber recompensa
6. Atualizar estado da run
7. Repetir ate boss ou derrota

## Estrutura do mapa de nos

- Run curta com `6 a 8` nos
- O boss e sempre o ultimo no
- Cada rota precisa ter pelo menos uma escolha relevante
- Tipos de no do MVP:
  - combate normal
  - evento
  - loja
  - elite
  - boss

## Fluxo de um encontro de combate

1. Carregar arena
2. Posicionar jogador e inimigos
3. Rodar combate por turnos
4. Encerrar encontro
5. Abrir tela de recompensa

## Recompensa

Depois de encontros validos o jogador escolhe `1 entre 3`:

- upgrade de atributo
- upgrade de habilidade
- passivo de run

## Derrota e encerramento

- Se o guerreiro for derrotado, a run termina
- Toda progressao da run e perdida
- O resultado da run deve mostrar:
  - no alcancado
  - upgrades escolhidos
  - causa da derrota ou vitoria

## Metas de sensacao

- Entrar em combate rapido
- Ler o mapa de nos sem friccao
- Sentir crescimento claro apos cada encontro
- Fechar uma run completa em uma unica sessao
