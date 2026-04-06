import { abilityDefinitions } from "../content/abilities";
import { unitDefinitions } from "../content/units";
import { manhattanDistance, positionsEqual, tileKey } from "../../shared/utils/grid";
import type { CombatState, UnitRuntimeState } from "./types";
import { canUseAbility, endCurrentTurn, getActiveUnit, getReachableTilesForUnit, getLivingUnits, moveActiveUnit, useAbility } from "./combat";

function getClosestTarget(state: CombatState, actor: UnitRuntimeState): UnitRuntimeState | undefined {
  return getLivingUnits(state, actor.team === "player" ? "enemy" : "player").sort(
    (left, right) => manhattanDistance(actor.tile, left.tile) - manhattanDistance(actor.tile, right.tile),
  )[0];
}

function chooseTileByDistance(
  state: CombatState,
  actor: UnitRuntimeState,
  target: UnitRuntimeState,
  comparer: (candidateDistance: number, bestDistance: number, reachCost: number, bestReachCost: number) => boolean,
): boolean {
  const reachable = getReachableTilesForUnit(state, actor.id);
  const currentDistance = manhattanDistance(actor.tile, target.tile);

  let bestTile = actor.tile;
  let bestReachCost = Number.POSITIVE_INFINITY;
  let bestDistance = currentDistance;

  for (const [positionKey, reachCost] of reachable.entries()) {
    if (positionKey === tileKey(actor.tile)) {
      continue;
    }

    const [x, y] = positionKey.split(",").map(Number);
    const candidate = { x, y };
    const candidateDistance = manhattanDistance(candidate, target.tile);

    if (comparer(candidateDistance, bestDistance, reachCost, bestReachCost)) {
      bestTile = candidate;
      bestReachCost = reachCost;
      bestDistance = candidateDistance;
    }
  }

  if (positionsEqual(bestTile, actor.tile)) {
    return false;
  }

  return moveActiveUnit(state, bestTile);
}

function moveTowardTarget(state: CombatState, actor: UnitRuntimeState, target: UnitRuntimeState): boolean {
  return chooseTileByDistance(
    state,
    actor,
    target,
    (candidateDistance, bestDistance, reachCost, bestReachCost) =>
      candidateDistance < bestDistance || (candidateDistance === bestDistance && reachCost < bestReachCost),
  );
}

function moveAwayFromTarget(state: CombatState, actor: UnitRuntimeState, target: UnitRuntimeState): boolean {
  return chooseTileByDistance(
    state,
    actor,
    target,
    (candidateDistance, bestDistance, reachCost, bestReachCost) =>
      candidateDistance > bestDistance || (candidateDistance === bestDistance && reachCost < bestReachCost),
  );
}

function getPrimaryAbilityId(actor: UnitRuntimeState): string {
  const definition = unitDefinitions[actor.definitionId];
  const offensiveAbility = definition?.abilities.find((abilityId) => abilityDefinitions[abilityId]?.actionCost === "main");
  return offensiveAbility ?? definition?.abilities[0] ?? "raider-strike";
}

function tryUseMainAbility(state: CombatState, actor: UnitRuntimeState, target: UnitRuntimeState): boolean {
  let abilityId = getPrimaryAbilityId(actor);

  if (actor.definitionId === "fallen-captain") {
    const adjacent = manhattanDistance(actor.tile, target.tile) <= 1;
    if (adjacent && actor.turn.mainAvailable && actor.cooldowns["captain-cleave"] === 0) {
      abilityId = "captain-cleave";
    } else {
      abilityId = "captain-strike";
    }
  }

  if (abilityDefinitions[abilityId]?.targetRule === "self") {
    return useAbility(state, abilityId, actor.tile);
  }

  if (!canUseAbility(state, abilityId, target.tile)) {
    return false;
  }

  return useAbility(state, abilityId, target.tile);
}

function tryUseBonusAbility(state: CombatState, actor: UnitRuntimeState): boolean {
  const definition = unitDefinitions[actor.definitionId];
  const bonusAbilityId = definition?.abilities.find((abilityId) => abilityDefinitions[abilityId]?.actionCost === "bonus");

  if (!bonusAbilityId || !actor.turn.bonusAvailable) {
    return false;
  }

  if ((actor.definitionId === "iron-warden" || actor.definitionId === "fallen-captain") && actor.hp <= Math.ceil(actor.stats.hp * 0.6)) {
    return useAbility(state, bonusAbilityId, actor.tile);
  }

  return false;
}

function handleMeleeTurn(state: CombatState, actor: UnitRuntimeState, target: UnitRuntimeState): void {
  tryUseBonusAbility(state, actor);

  if (tryUseMainAbility(state, actor, target)) {
    endCurrentTurn(state);
    return;
  }

  if (actor.turn.movementRemaining > 0) {
    moveTowardTarget(state, actor, target);
  }

  if (state.result === "ongoing" && actor.alive && actor.turn.mainAvailable) {
    tryUseMainAbility(state, actor, target);
  }

  endCurrentTurn(state);
}

function handleRangedTurn(state: CombatState, actor: UnitRuntimeState, target: UnitRuntimeState): void {
  const targetDistance = manhattanDistance(actor.tile, target.tile);
  const preferredMinDistance = actor.role === "ranged" ? 2 : 1;

  if (targetDistance < preferredMinDistance && actor.turn.movementRemaining > 0) {
    moveAwayFromTarget(state, actor, target);
  }

  if (state.result === "ongoing" && actor.alive && actor.turn.mainAvailable && tryUseMainAbility(state, actor, target)) {
    endCurrentTurn(state);
    return;
  }

  if (actor.turn.movementRemaining > 0) {
    moveTowardTarget(state, actor, target);
  }

  if (state.result === "ongoing" && actor.alive && actor.turn.mainAvailable) {
    tryUseMainAbility(state, actor, target);
  }

  endCurrentTurn(state);
}

export function performEnemyTurn(state: CombatState): void {
  const actor = getActiveUnit(state);

  if (!actor || actor.team !== "enemy" || state.result !== "ongoing") {
    return;
  }

  const target = getClosestTarget(state, actor);

  if (!target) {
    endCurrentTurn(state);
    return;
  }

  if (actor.role === "ranged" || actor.role === "caster") {
    handleRangedTurn(state, actor, target);
    return;
  }

  handleMeleeTurn(state, actor, target);
}
