import type { GridPosition } from "../../shared/utils/grid";

export type Team = "player" | "enemy";
export type UnitRole = "player" | "melee" | "ranged" | "caster" | "elite" | "boss";
export type ActionCost = "main" | "bonus";
export type CombatResult = "ongoing" | "victory" | "defeat";
export type CombatActionId = "move" | "slash" | "shield-bash" | "whirlwind" | "guard";
export type StatusKind = "stun" | "slow" | "bleed";
export type RunStatus = "in_progress" | "victory" | "defeat";
export type NodeKind = "start" | "combat" | "event" | "shop" | "elite" | "boss";

export type EffectDefinition =
  | {
      type: "damage";
      amount: number;
      scaleWithAttack?: boolean;
    }
  | {
      type: "shield";
      amount: number;
      durationTurns?: number;
    }
  | {
      type: "status";
      status: StatusKind;
      turns: number;
    };

export type AbilityDefinition = {
  id: string;
  name: string;
  actionCost: ActionCost;
  range: number;
  area: "single" | "cross" | "line";
  cooldown: number;
  targetRule: "enemy" | "ally" | "self" | "tile";
  effects: EffectDefinition[];
  description: string;
};

export type UnitDefinition = {
  id: string;
  name: string;
  role: UnitRole;
  team: Team;
  stats: {
    hp: number;
    attack: number;
    defense: number;
    movement: number;
    initiative: number;
  };
  abilities: string[];
  tags: string[];
  visuals: {
    modelId: string;
    scale: number;
  };
};

export type UnitTurnState = {
  mainAvailable: boolean;
  bonusAvailable: boolean;
  movementRemaining: number;
};

export type UnitStatuses = {
  stunTurns: number;
  slowTurns: number;
  bleedTurns: number;
  shieldDuration: number;
};

export type UnitRuntimeState = {
  id: string;
  definitionId: string;
  name: string;
  role: UnitRole;
  team: Team;
  tile: GridPosition;
  stats: UnitDefinition["stats"];
  hp: number;
  shield: number;
  cooldowns: Record<string, number>;
  abilityPower: Record<string, number>;
  statuses: UnitStatuses;
  turn: UnitTurnState;
  alive: boolean;
};

export type CombatEvent = {
  id: number;
  text: string;
  emphasis?: "damage" | "status" | "turn" | "info";
};

export type CombatState = {
  combatId: string;
  arenaId: string;
  width: number;
  height: number;
  turnIndex: number;
  currentUnitId: string;
  units: UnitRuntimeState[];
  turnOrder: string[];
  eventLog: CombatEvent[];
  result: CombatResult;
  nextEventId: number;
};

export type EncounterDefinition = {
  id: string;
  arenaId: string;
  rewardType: "upgrade" | "shop" | "event" | "boss";
  units: Array<{
    unitDefinitionId: string;
    runtimeId: string;
    tile: GridPosition;
  }>;
};

export type RunNodeDefinition = {
  id: string;
  label: string;
  kind: NodeKind;
  nextNodeIds: string[];
  encounterId?: string;
  eventId?: string;
  shopId?: string;
  position: {
    column: number;
    row: number;
  };
};

export type RunState = {
  seed: string;
  currentNodeId: string;
  completedNodeIds: string[];
  warrior: UnitRuntimeState;
  upgrades: string[];
  gold: number;
  status: RunStatus;
  nodePath: string[];
  outcomeReason: string | null;
};
