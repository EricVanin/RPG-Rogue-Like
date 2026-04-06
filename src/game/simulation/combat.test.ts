import { describe, expect, it } from "vitest";
import { encounterDefinitions } from "../run/runContent";
import { performEnemyTurn } from "./ai";
import { createCombatState, endCurrentTurn, getActiveUnit, getUnitById, moveActiveUnit, useAbility } from "./combat";

const firstArenaEncounter = encounterDefinitions["gate-clash"];

describe("combat simulation", () => {
  it("lets the warrior move and spend movement only on valid tiles", () => {
    const state = createCombatState(firstArenaEncounter);
    const moved = moveActiveUnit(state, { x: 3, y: 4 });
    const warrior = getUnitById(state, "warrior-1");

    expect(moved).toBe(true);
    expect(warrior?.tile).toEqual({ x: 3, y: 4 });
    expect(warrior?.turn.movementRemaining).toBe(1);
  });

  it("applies guard shield and cooldown", () => {
    const state = createCombatState(firstArenaEncounter);
    const warrior = getUnitById(state, "warrior-1");

    expect(useAbility(state, "guard", warrior?.tile)).toBe(true);
    expect(warrior?.shield).toBe(6);
    expect(warrior?.cooldowns.guard).toBe(2);
    expect(warrior?.turn.bonusAvailable).toBe(false);
  });

  it("stuns the raider and removes the next main action", () => {
    const state = createCombatState(firstArenaEncounter);
    const warrior = getUnitById(state, "warrior-1");

    if (!warrior) {
      throw new Error("Warrior not found");
    }

    warrior.tile = { x: 5, y: 3 };
    expect(useAbility(state, "shield-bash", { x: 6, y: 3 })).toBe(true);

    endCurrentTurn(state);

    const activeEnemy = getActiveUnit(state);
    const raider = getUnitById(state, "raider-1");

    expect(activeEnemy?.id).toBe("raider-1");
    expect(raider?.statuses.stunTurns).toBe(0);
    expect(activeEnemy?.turn.mainAvailable).toBe(false);
  });

  it("lets whirlwind hit adjacent enemies in a cross", () => {
    const state = createCombatState(firstArenaEncounter);
    const warrior = getUnitById(state, "warrior-1");
    const raiderOne = getUnitById(state, "raider-1");
    const raiderTwo = getUnitById(state, "raider-2");

    if (!warrior || !raiderOne || !raiderTwo) {
      throw new Error("Encounter units missing");
    }

    warrior.tile = { x: 5, y: 4 };
    raiderOne.tile = { x: 5, y: 3 };
    raiderTwo.tile = { x: 6, y: 4 };

    expect(useAbility(state, "whirlwind", warrior.tile)).toBe(true);
    expect(raiderOne.hp).toBeLessThan(raiderOne.stats.hp);
    expect(raiderTwo.hp).toBeLessThan(raiderTwo.stats.hp);
    expect(warrior.turn.mainAvailable).toBe(false);
  });

  it("lets the raider move and attack with simple AI", () => {
    const state = createCombatState(firstArenaEncounter);
    endCurrentTurn(state);
    const warriorBefore = getUnitById(state, "warrior-1")?.hp ?? 0;

    performEnemyTurn(state);

    const warriorAfter = getUnitById(state, "warrior-1")?.hp ?? 0;
    const raider = getUnitById(state, "raider-1");

    expect(raider?.tile.x).toBeLessThan(6);
    expect(warriorAfter).toBeLessThanOrEqual(warriorBefore);
  });
});
