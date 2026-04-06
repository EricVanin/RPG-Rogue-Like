import { tileKey, type GridPosition } from "../../shared/utils/grid";
import type { HighlightMap } from "../../game/input/CombatController";
import type { CombatState } from "../../game/simulation/types";

export type RenderTile = {
  key: string;
  position: GridPosition;
  highlight: "none" | "active" | "move" | "target";
};

export type RenderUnit = {
  id: string;
  name: string;
  definitionId: string;
  team: "player" | "enemy";
  role: string;
  position: GridPosition;
  hp: number;
  maxHp: number;
  shield: number;
  isActive: boolean;
  statusTags: string[];
};

export type CombatRenderState = {
  arenaId: string;
  width: number;
  height: number;
  tiles: RenderTile[];
  units: RenderUnit[];
};

export function createCombatRenderState(combatState: CombatState, highlights: HighlightMap): CombatRenderState {
  const tiles: RenderTile[] = [];

  for (let y = 0; y < combatState.height; y += 1) {
    for (let x = 0; x < combatState.width; x += 1) {
      const key = tileKey({ x, y });
      tiles.push({
        key,
        position: { x, y },
        highlight: highlights.get(key) ?? "none",
      });
    }
  }

  const units = combatState.units
    .filter((unit) => unit.alive)
    .map((unit) => ({
      id: unit.id,
      name: unit.name,
      definitionId: unit.definitionId,
      team: unit.team,
      role: unit.role,
      position: unit.tile,
      hp: unit.hp,
      maxHp: unit.stats.hp,
      shield: unit.shield,
      isActive: unit.id === combatState.currentUnitId,
      statusTags: [
        unit.statuses.stunTurns > 0 ? `Stun ${unit.statuses.stunTurns}` : "",
        unit.statuses.slowTurns > 0 ? `Slow ${unit.statuses.slowTurns}` : "",
        unit.statuses.bleedTurns > 0 ? `Bleed ${unit.statuses.bleedTurns}` : "",
        unit.shield > 0 ? `Shield ${unit.shield}` : "",
      ].filter(Boolean),
    }));

  return {
    arenaId: combatState.arenaId,
    width: combatState.width,
    height: combatState.height,
    tiles,
    units,
  };
}
