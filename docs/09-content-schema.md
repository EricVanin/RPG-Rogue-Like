# Contratos de Conteudo

## Objetivo

Padronizar os dados que alimentam a simulacao e o render. A IA deve seguir estes formatos antes de inventar novos campos.

## RunState

```ts
type RunState = {
  seed: string
  currentNodeId: string
  completedNodeIds: string[]
  warrior: UnitRuntimeState
  upgrades: string[]
  gold: number
  status: "in_progress" | "victory" | "defeat"
  nodePath: string[]
  outcomeReason: string | null
}
```

## CombatState

```ts
type CombatState = {
  combatId: string
  arenaId: string
  width: number
  height: number
  turnIndex: number
  currentUnitId: string
  turnOrder: string[]
  units: UnitRuntimeState[]
  eventLog: CombatEvent[]
  result: "ongoing" | "victory" | "defeat"
  nextEventId: number
}
```

## UnitRuntimeState

```ts
type UnitRuntimeState = {
  id: string
  definitionId: string
  name: string
  role: "player" | "melee" | "ranged" | "caster" | "elite" | "boss"
  team: "player" | "enemy"
  tile: { x: number; y: number }
  stats: {
    hp: number
    attack: number
    defense: number
    movement: number
    initiative: number
  }
  hp: number
  shield: number
  cooldowns: Record<string, number>
  abilityPower: Record<string, number>
  statuses: {
    stunTurns: number
    slowTurns: number
    bleedTurns: number
    shieldDuration: number
  }
  turn: {
    mainAvailable: boolean
    bonusAvailable: boolean
    movementRemaining: number
  }
  alive: boolean
}
```

## UnitDefinition

```ts
type UnitDefinition = {
  id: string
  name: string
  role: "player" | "melee" | "ranged" | "caster" | "elite" | "boss"
  team: "player" | "enemy"
  stats: {
    hp: number
    attack: number
    defense: number
    movement: number
    initiative: number
  }
  abilities: string[]
  tags: string[]
  visuals: {
    modelId: string
    scale: number
  }
}
```

## AbilityDefinition

```ts
type AbilityDefinition = {
  id: string
  name: string
  actionCost: "main" | "bonus"
  range: number
  area: "single" | "cross" | "line"
  cooldown: number
  targetRule: "enemy" | "ally" | "self" | "tile"
  effects: EffectDefinition[]
  vfxId?: string
}
```

## UpgradeDefinition

```ts
type UpgradeDefinition = {
  id: string
  name: string
  description: string
  modifiers: {
    maxHp?: number
    heal?: number
    attack?: number
    defense?: number
    movement?: number
    abilityPower?: Record<string, number>
  }
}
```

## NodeDefinition

```ts
type NodeDefinition = {
  id: string
  label: string
  kind: "start" | "combat" | "event" | "shop" | "elite" | "boss"
  nextNodeIds: string[]
  encounterId?: string
  eventId?: string
  shopId?: string
  position: {
    column: number
    row: number
  }
}
```

## EncounterDefinition

```ts
type EncounterDefinition = {
  id: string
  arenaId: string
  rewardType: "upgrade" | "shop" | "event" | "boss"
  units: Array<{
    unitDefinitionId: string
    runtimeId: string
    tile: { x: number; y: number }
  }>
}
```

## Regra de extensao

- Nao adicionar campos sem registrar no `11-decision-log.md`
- Preferir dados declarativos a codigo embutido
- Nome de campo deve explicar intencao de gameplay, nao implementacao visual
