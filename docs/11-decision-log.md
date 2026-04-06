# Decision Log

## 2026-04-06

### MVP solo-first

- Contexto: o GDD original priorizava arena PvP no MVP
- Decisao: validar primeiro a run solo roguelike
- Impacto: multiplayer, PvP e PvPvE saem do escopo imediato

### Camera isometrica com 3D

- Contexto: o MVP precisa comunicar combate tatico com leitura espacial
- Decisao: usar camera isometrica fixa em cena 3D stylized
- Impacto: stack muda para renderer 3D e assets passam a ser low-poly stylized

### Stack oficial

- Contexto: o projeto ainda nao e React-first e precisa de loop claro
- Decisao: `Three.js + TypeScript + Vite`
- Impacto: controle direto de render, HUD em DOM e menor complexidade inicial

### Estrutura da run

- Contexto: era preciso escolher um formato leve de progressao
- Decisao: mapa de nos com arenas separadas
- Impacto: exploracao continua fica para depois do MVP

### Classe inicial

- Contexto: o primeiro slice precisa de uma fantasia clara
- Decisao: guerreiro como unica classe jogavel
- Impacto: conteudo, inimigos e upgrades passam a ser balanceados ao redor de combate de curta distancia

### Direcao visual

- Contexto: imagem de referencia enviada sugere um fantasy heroico com leitura forte
- Decisao: adaptar esse tom para 3D low-poly stylized/chibi
- Impacto: foco em silhueta, contraste e carisma acima de realismo

### Referencia do guerreiro

- Contexto: foi definida uma imagem base para orientar as classes iniciais
- Decisao: usar o cavaleiro da imagem como referencia principal do guerreiro do MVP
- Impacto: o heroi deve preservar elmo fechado, crista vermelha, espada e escudo como leitura central

### Controle do prototipo

- Contexto: a HUD minima precisava ficar jogavel sem depender de console
- Decisao: o prototipo inicial usa mouse + atalhos de teclado
- Impacto: acoes principais ficam acessiveis por clique e por `M`, `1`, `2`, `3` e `E`

### Contrato tecnico do combate

- Contexto: a primeira implementacao do slice exigiu alguns campos runtime que nao estavam explicitos no schema
- Decisao: formalizar `team` em `UnitDefinition`, `UnitRuntimeState` como contrato explicito e `EncounterDefinition.units` com runtime id + tile
- Impacto: docs e codigo passam a falar a mesma lingua para spawn, turno e leitura de estado

### Sprint de combate encadeado

- Contexto: o prototipo de arena precisava validar mais do que um duelo isolado
- Decisao: conectar `3` encontros em sequencia curta com recompensa placeholder entre vitorias
- Impacto: o slice agora exercita carry-over de HP, upgrades e escalada antes do mapa de nos existir

### Habilidades em area e upgrades por habilidade

- Contexto: `Whirlwind` e recompensas de combate exigiram um runtime mais flexivel
- Decisao: adicionar `abilityPower` por unidade e tratar habilidades em area dentro da simulacao
- Impacto: o projeto fica pronto para upgrades de skill sem acoplar regra ao render

### Economia inicial da run

- Contexto: a loja precisava de um recurso para criar decisao real sem depender de metaprogressao
- Decisao: usar `gold` como moeda temporaria da run, com saldo inicial simples e ganhos por combate
- Impacto: a loja do MVP consegue existir agora, mesmo antes de tuning fino de curva

### Mapa de nos do MVP

- Contexto: a primeira run completa precisava ser curta e legivel
- Decisao: usar um mapa estatico de `7` nos jogaveis mais o ponto inicial
- Impacto: o projeto valida o loop de rota sem ainda depender de geracao procedural

### Boss do MVP

- Contexto: a run precisava de fechamento jogavel
- Decisao: implementar `Fallen Captain` como boss atual do MVP
- Impacto: o encerramento da run agora existe no codigo e vira alvo de tuning, nao apenas de design
