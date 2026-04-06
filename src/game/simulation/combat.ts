import { abilityDefinitions } from "../content/abilities";
import { unitDefinitions } from "../content/units";
import {
  getOrthogonalNeighbors,
  getReachableTiles,
  manhattanDistance,
  positionsEqual,
  tileKey,
  type GridPosition,
} from "../../shared/utils/grid";
import type {
  AbilityDefinition,
  CombatEvent,
  CombatState,
  EncounterDefinition,
  Team,
  UnitRuntimeState,
} from "./types";

const TEAM_PRIORITY: Record<Team, number> = {
  player: 0,
  enemy: 1,
};

function createEvent(state: CombatState, text: string, emphasis: CombatEvent["emphasis"] = "info"): void {
  state.eventLog.push({
    id: state.nextEventId,
    text,
    emphasis,
  });
  state.nextEventId += 1;
}

function buildRuntimeUnit(encounterUnit: EncounterDefinition["units"][number]): UnitRuntimeState {
  const definition = unitDefinitions[encounterUnit.unitDefinitionId];

  if (!definition) {
    throw new Error(`Unknown unit definition: ${encounterUnit.unitDefinitionId}`);
  }

  const cooldowns = Object.fromEntries(definition.abilities.map((abilityId) => [abilityId, 0]));
  const abilityPower = Object.fromEntries(definition.abilities.map((abilityId) => [abilityId, 0]));

  return {
    id: encounterUnit.runtimeId,
    definitionId: definition.id,
    name: definition.name,
    role: definition.role,
    team: definition.team,
    tile: { ...encounterUnit.tile },
    stats: { ...definition.stats },
    hp: definition.stats.hp,
    shield: 0,
    cooldowns,
    abilityPower,
    statuses: {
      stunTurns: 0,
      slowTurns: 0,
      bleedTurns: 0,
      shieldDuration: 0,
    },
    turn: {
      mainAvailable: false,
      bonusAvailable: false,
      movementRemaining: 0,
    },
    alive: true,
  };
}

function sortTurnOrder(units: UnitRuntimeState[]): string[] {
  return [...units]
    .sort((left, right) => {
      if (right.stats.initiative !== left.stats.initiative) {
        return right.stats.initiative - left.stats.initiative;
      }

      if (TEAM_PRIORITY[left.team] !== TEAM_PRIORITY[right.team]) {
        return TEAM_PRIORITY[left.team] - TEAM_PRIORITY[right.team];
      }

      return left.name.localeCompare(right.name);
    })
    .map((unit) => unit.id);
}

export function createCombatState(encounter: EncounterDefinition, width = 8, height = 8): CombatState {
  const units = encounter.units.map(buildRuntimeUnit);
  const turnOrder = sortTurnOrder(units);
  const currentUnitId = turnOrder[0];
  const state: CombatState = {
    combatId: encounter.id,
    arenaId: encounter.arenaId,
    width,
    height,
    turnIndex: 0,
    currentUnitId,
    units,
    turnOrder,
    eventLog: [],
    result: "ongoing",
    nextEventId: 1,
  };

  createEvent(state, `Combat starts. ${getActiveUnit(state)?.name ?? "Unknown"} acts first.`, "turn");
  startTurn(state);
  return state;
}

export function createEmptyCombatState(width = 8, height = 8): CombatState {
  return {
    combatId: "empty",
    arenaId: "stone-arena",
    width,
    height,
    turnIndex: 0,
    currentUnitId: "",
    units: [],
    turnOrder: [],
    eventLog: [],
    result: "ongoing",
    nextEventId: 1,
  };
}

export function getActiveUnit(state: CombatState): UnitRuntimeState | undefined {
  return state.units.find((unit) => unit.id === state.currentUnitId && unit.alive);
}

export function getUnitById(state: CombatState, unitId: string): UnitRuntimeState | undefined {
  return state.units.find((unit) => unit.id === unitId);
}

export function getLivingUnits(state: CombatState, team?: Team): UnitRuntimeState[] {
  return state.units.filter((unit) => unit.alive && (!team || unit.team === team));
}

export function getUnitAtTile(state: CombatState, position: GridPosition): UnitRuntimeState | undefined {
  return state.units.find((unit) => unit.alive && positionsEqual(unit.tile, position));
}

function getOccupiedTiles(state: CombatState, excludeUnitId?: string): Set<string> {
  return new Set(
    state.units
      .filter((unit) => unit.alive && unit.id !== excludeUnitId)
      .map((unit) => tileKey(unit.tile)),
  );
}

function applyRawDamage(state: CombatState, target: UnitRuntimeState, amount: number, sourceLabel: string): void {
  let remaining = amount;

  if (target.shield > 0) {
    const absorbed = Math.min(target.shield, remaining);
    target.shield -= absorbed;
    remaining -= absorbed;

    if (absorbed > 0) {
      createEvent(state, `${target.name} blocks ${absorbed} damage with shield.`, "status");
    }
  }

  if (remaining > 0) {
    target.hp = Math.max(0, target.hp - remaining);
    createEvent(state, `${sourceLabel} deals ${remaining} damage to ${target.name}.`, "damage");
  }

  if (target.hp === 0) {
    target.alive = false;
    createEvent(state, `${target.name} falls in battle.`, "turn");
  }
}

function resolveCombatIfNeeded(state: CombatState): void {
  const playersAlive = getLivingUnits(state, "player").length > 0;
  const enemiesAlive = getLivingUnits(state, "enemy").length > 0;

  if (playersAlive && enemiesAlive) {
    return;
  }

  state.result = playersAlive ? "victory" : "defeat";
  createEvent(state, playersAlive ? "Victory. The arena is clear." : "Defeat. The warrior is down.", "turn");
}

function decrementCooldowns(unit: UnitRuntimeState): void {
  for (const abilityId of Object.keys(unit.cooldowns)) {
    if (unit.cooldowns[abilityId] > 0) {
      unit.cooldowns[abilityId] -= 1;
    }
  }
}

export function startTurn(state: CombatState): void {
  if (state.result !== "ongoing") {
    return;
  }

  const unit = getActiveUnit(state);

  if (!unit) {
    resolveCombatIfNeeded(state);
    return;
  }

  decrementCooldowns(unit);

  if (unit.statuses.shieldDuration > 0) {
    unit.statuses.shieldDuration -= 1;
    if (unit.statuses.shieldDuration === 0 && unit.shield > 0) {
      unit.shield = 0;
      createEvent(state, `${unit.name}'s guard fades.`, "status");
    }
  }

  if (unit.statuses.bleedTurns > 0) {
    unit.statuses.bleedTurns -= 1;
    applyRawDamage(state, unit, 2, `${unit.name}'s bleed`);
    resolveCombatIfNeeded(state);
    if (!unit.alive || state.result !== "ongoing") {
      return;
    }
  }

  const movementPenalty = unit.statuses.slowTurns > 0 ? 1 : 0;
  if (unit.statuses.slowTurns > 0) {
    unit.statuses.slowTurns -= 1;
  }

  const stunned = unit.statuses.stunTurns > 0;
  if (stunned) {
    unit.statuses.stunTurns -= 1;
    createEvent(state, `${unit.name} is stunned and loses the main action.`, "status");
  }

  unit.turn = {
    mainAvailable: !stunned,
    bonusAvailable: true,
    movementRemaining: Math.max(0, unit.stats.movement - movementPenalty),
  };

  createEvent(state, `${unit.name}'s turn begins.`, "turn");
}

function findNextLivingTurnIndex(state: CombatState): number {
  for (let offset = 1; offset <= state.turnOrder.length; offset += 1) {
    const nextIndex = (state.turnIndex + offset) % state.turnOrder.length;
    const nextUnit = getUnitById(state, state.turnOrder[nextIndex]);

    if (nextUnit?.alive) {
      return nextIndex;
    }
  }

  return state.turnIndex;
}

export function endCurrentTurn(state: CombatState): void {
  if (state.result !== "ongoing") {
    return;
  }

  resolveCombatIfNeeded(state);
  if (state.result !== "ongoing") {
    return;
  }

  const nextTurnIndex = findNextLivingTurnIndex(state);
  state.turnIndex = nextTurnIndex;
  state.currentUnitId = state.turnOrder[nextTurnIndex];
  startTurn(state);
}

export function getReachableTilesForUnit(state: CombatState, unitId: string): Map<string, number> {
  const unit = getUnitById(state, unitId);

  if (!unit || !unit.alive) {
    return new Map();
  }

  return getReachableTiles(unit.tile, unit.turn.movementRemaining, getOccupiedTiles(state, unit.id), state.width, state.height);
}

export function moveActiveUnit(state: CombatState, target: GridPosition): boolean {
  const unit = getActiveUnit(state);

  if (!unit || state.result !== "ongoing" || unit.turn.movementRemaining <= 0) {
    return false;
  }

  const reachable = getReachableTilesForUnit(state, unit.id);
  const distance = reachable.get(tileKey(target));

  if (distance === undefined || distance === 0) {
    return false;
  }

  unit.tile = { ...target };
  unit.turn.movementRemaining -= distance;
  createEvent(state, `${unit.name} moves ${distance} tile${distance > 1 ? "s" : ""}.`);
  return true;
}

function isAbilityReady(unit: UnitRuntimeState, ability: AbilityDefinition): boolean {
  const actionAvailable = ability.actionCost === "main" ? unit.turn.mainAvailable : unit.turn.bonusAvailable;
  return actionAvailable && unit.cooldowns[ability.id] === 0;
}

function spendAction(unit: UnitRuntimeState, ability: AbilityDefinition): void {
  if (ability.actionCost === "main") {
    unit.turn.mainAvailable = false;
  } else {
    unit.turn.bonusAvailable = false;
  }

  if (ability.cooldown > 0) {
    unit.cooldowns[ability.id] = ability.cooldown;
  }
}

function getTargetUnit(
  state: CombatState,
  actor: UnitRuntimeState,
  ability: AbilityDefinition,
  target: GridPosition | undefined,
): UnitRuntimeState | undefined {
  if (ability.targetRule === "self") {
    return actor;
  }

  if (!target) {
    return undefined;
  }

  const targetUnit = getUnitAtTile(state, target);

  if (!targetUnit || !targetUnit.alive) {
    return undefined;
  }

  if (ability.targetRule === "enemy" && targetUnit.team === actor.team) {
    return undefined;
  }

  if (ability.targetRule === "ally" && targetUnit.team !== actor.team) {
    return undefined;
  }

  if (manhattanDistance(actor.tile, targetUnit.tile) > ability.range) {
    return undefined;
  }

  return targetUnit;
}

function getAffectedUnits(
  state: CombatState,
  actor: UnitRuntimeState,
  ability: AbilityDefinition,
  target: GridPosition | undefined,
): UnitRuntimeState[] {
  if (ability.targetRule === "self") {
    if (ability.area === "single") {
      return [actor];
    }

    if (ability.area === "cross") {
      return getOrthogonalNeighbors(actor.tile)
        .map((position) => getUnitAtTile(state, position))
        .filter((unit): unit is UnitRuntimeState => Boolean(unit && unit.alive && unit.team !== actor.team));
    }
  }

  const targetUnit = getTargetUnit(state, actor, ability, target);
  return targetUnit ? [targetUnit] : [];
}

function applyDamageEffect(
  state: CombatState,
  actor: UnitRuntimeState,
  target: UnitRuntimeState,
  effect: Extract<AbilityDefinition["effects"][number], { type: "damage" }>,
  ability: AbilityDefinition,
): void {
  const bonus = actor.abilityPower[ability.id] ?? 0;
  const scaledAmount = effect.scaleWithAttack ? actor.stats.attack + effect.amount + bonus : effect.amount + bonus;
  const finalDamage = Math.max(1, scaledAmount - target.stats.defense);
  applyRawDamage(state, target, finalDamage, `${actor.name}'s ${ability.name}`);
}

function applyEffect(
  state: CombatState,
  actor: UnitRuntimeState,
  target: UnitRuntimeState,
  effect: AbilityDefinition["effects"][number],
  ability: AbilityDefinition,
): void {
  switch (effect.type) {
    case "damage":
      applyDamageEffect(state, actor, target, effect, ability);
      break;
    case "shield":
      target.shield += effect.amount + (actor.abilityPower[ability.id] ?? 0);
      target.statuses.shieldDuration = Math.max(target.statuses.shieldDuration, effect.durationTurns ?? 1);
      createEvent(
        state,
        `${target.name} gains ${effect.amount + (actor.abilityPower[ability.id] ?? 0)} shield from ${ability.name}.`,
        "status",
      );
      break;
    case "status":
      if (effect.status === "stun") {
        target.statuses.stunTurns = Math.max(target.statuses.stunTurns, effect.turns);
        createEvent(state, `${target.name} is stunned by ${ability.name}.`, "status");
      } else if (effect.status === "slow") {
        target.statuses.slowTurns = Math.max(target.statuses.slowTurns, effect.turns);
        createEvent(state, `${target.name} is slowed by ${ability.name}.`, "status");
      } else if (effect.status === "bleed") {
        target.statuses.bleedTurns = Math.max(target.statuses.bleedTurns, effect.turns);
        createEvent(state, `${target.name} starts bleeding from ${ability.name}.`, "status");
      }
      break;
  }
}

export function canUseAbility(state: CombatState, abilityId: string, target?: GridPosition): boolean {
  const actor = getActiveUnit(state);
  const ability = abilityDefinitions[abilityId];

  if (!actor || !ability || state.result !== "ongoing") {
    return false;
  }

  if (!isAbilityReady(actor, ability)) {
    return false;
  }

  return getAffectedUnits(state, actor, ability, target).length > 0;
}

export function useAbility(state: CombatState, abilityId: string, target?: GridPosition): boolean {
  const actor = getActiveUnit(state);
  const ability = abilityDefinitions[abilityId];

  if (!actor || !ability || !isAbilityReady(actor, ability) || state.result !== "ongoing") {
    return false;
  }

  const affectedUnits = getAffectedUnits(state, actor, ability, target);

  if (affectedUnits.length === 0) {
    return false;
  }

  for (const affectedUnit of affectedUnits) {
    for (const effect of ability.effects) {
      applyEffect(state, actor, affectedUnit, effect, ability);
    }
  }

  spendAction(actor, ability);
  resolveCombatIfNeeded(state);
  return true;
}

export function getTargetableTilesForAbility(state: CombatState, abilityId: string, unitId = state.currentUnitId): GridPosition[] {
  const actor = getUnitById(state, unitId);
  const ability = abilityDefinitions[abilityId];

  if (!actor || !ability || !actor.alive || state.result !== "ongoing") {
    return [];
  }

  if (ability.targetRule === "self") {
    if (ability.area === "cross" && getAffectedUnits(state, actor, ability, actor.tile).length === 0) {
      return [];
    }

    return [{ ...actor.tile }];
  }

  return state.units
    .filter((candidate) => candidate.alive && candidate.team !== actor.team)
    .filter((candidate) => manhattanDistance(actor.tile, candidate.tile) <= ability.range)
    .map((candidate) => ({ ...candidate.tile }));
}
