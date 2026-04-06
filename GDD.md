# 🎮 GDD — Tactical Roguelike PvPvE Game

## 1. 📌 Game Overview

**Nome (working title):** TBD  
**Gênero:** Tactical Turn-Based / Roguelike / PvPvE  
**Plataforma:** Web / Mobile (inicialmente Web)  
**Estilo:** Pixel Art / Dark Fantasy

### 🧠 High Concept

Um jogo tático em grid baseado em turnos onde jogadores enfrentam:

- Outros players (PvP)
- Inimigos controlados por IA (PvE)
- Ambos ao mesmo tempo (PvPvE)

O jogo possui dois pilares:

1. Combate tático competitivo
2. Progressão roguelike em dungeons

---

## 2. 🔁 Core Gameplay Loop

### 🧩 Loop Geral

Entrar na dungeon  
→ Avançar andares  
→ Evento aleatório  
→ Combate  
→ Escolher upgrade  
→ Repetir até morrer ou vencer

---

### ⚔️ Loop de Combate

Início combate  
→ Ordem de turno (iniciativa)  
→ Jogadores executam ações  
→ Aplicação de dano / efeitos  
→ Verificação de vitória  
→ Fim combate

---

## 3. ⚔️ Sistema de Combate

### 3.1 Turnos

- Sistema baseado em iniciativa
- Ordem definida no início da partida
- Ciclo contínuo até o fim do combate

---

### 3.2 Ações por turno

Cada jogador pode realizar:

- 1 Ação Principal
- 1 Ação Bônus
- Movimento limitado

---

### 3.3 Movimento

- Grid baseado 16x16
- Movimento ortogonal
- Custo por tile (fixo no MVP)

---

### 3.4 Ataque Básico

- Custo: 1 ação principal
- Alcance: 1 tile
- Fórmula:

Dano = Ataque - Defesa

---

### 3.5 Skills

Tipos:

- Target (alvo único)
- AoE (área)
- Buff / Debuff

Exemplo:

{
"nome": "Fireball",
"tipo": "AoE",
"alcance": 3,
"area": "cruz",
"dano": 10,
"cooldown": 2
}

---

### 3.6 Status Effects

- Burn → dano por turno
- Stun → perde turno
- Slow → reduz movimento
- Shield → reduz dano

---

## 4. 🧠 Sistema Roguelike

### 4.1 Progressão por Run

- Jogador inicia sem upgrades
- Ganha melhorias a cada andar
- Perde tudo ao morrer

---

### 4.2 Sistema de Upgrades

Após cada combate:

Escolher 1 entre 3 opções:

- +Dano
- +HP
- Nova Skill
- Upgrade de Skill
- Buff passivo

---

### 4.3 Tipos de Upgrade

#### 📈 Estatísticos

- Ataque
- Defesa
- HP

#### 🔥 Habilidades

- Nova skill
- Upgrade

#### 🧠 Passivos

- +Movimento
- Redução cooldown
- Chance crítica

---

## 5. 🏰 Sistema de Dungeon

### 5.1 Estrutura

Dungeon em formato de torre:

- Ex: 10 andares
- Cada andar = evento

---

### 5.2 Tipos de Andar

- Combate (PvE)
- Evento
- Loja
- Elite / Boss
- PvP

---

### 5.3 Distribuição (exemplo)

- Combate: 40%
- Evento: 20%
- Loja: 15%
- Elite: 15%
- PvP: 10%

---

## 6. 👥 Multiplayer

### 6.1 Modos

#### 🔴 Arena PvP (MVP)

- 1v1 até 4 players
- Último vivo vence

#### 🟣 Dungeon Solo

- PvE com eventos

#### 🔵 Dungeon Coop

- Jogadores em equipe

#### 🟡 PvPvE (Core)

- PvP dentro da dungeon

---

### 6.2 PvPvE (Diferencial)

Durante a dungeon:

- Chance de encontrar outro player
- Invasões
- Combates inesperados

Resultado:

- Vencedor continua run
- Perdedor perde tudo

---

## 7. 🤖 Sistema de Mobs

Tipos:

- Melee
- Ranged
- Elite
- Boss

IA inicial:

- Atacar alvo mais próximo
- Usar skill quando possível

---

## 8. 🛒 Sistema de Loja

Mercador pode vender:

- Cura
- Buff
- Skills
- Upgrades

---

## 9. 🧍 Sistema de Personagens

### MVP

- Todos iguais
- Mesmo kit

### Futuro

- Classes:
  - Tank
  - DPS
  - Mage
  - Support

---

## 10. 🏆 Condição de Vitória

### PvP

- Último jogador vivo

### Dungeon

- Completar torre ou sobreviver mais andares

---

## 11. 🌐 Arquitetura Multiplayer (High Level)

- Server authoritative
- Turn-based sincronizado
- Estado controlado pelo servidor

Fluxo:

1. Servidor define turno
2. Cliente envia ação
3. Servidor valida
4. Atualiza estado
5. Broadcast para players

---

## 12. 🚀 Roadmap de Desenvolvimento

### Fase 1 — MVP

- PvP Arena
- Grid 5x5
- 1 ataque + 2 skills
- Multiplayer básico

---

### Fase 2

- Dungeon solo
- Sistema de upgrades

---

### Fase 3

- Coop dungeon
- PvPvE

---

### Fase 4

- Classes
- Balanceamento
- Ranking

---

## 13. 💡 Diferenciais

- Roguelike com PvP dinâmico
- Combate tático simples e acessível
- Multiplayer leve (turn-based)

---

## 14. ⚠️ Riscos

- Sincronização multiplayer
- Balanceamento PvP
- Snowball de upgrades

---

## 15. 🔮 Visão futura

- Mobile game competitivo
- Sistema de ranking
- Monetização (cosméticos / passes)
