import type { CombatRenderState } from "../../render/adapters/combatToRenderState";
import type { ProjectedPoint } from "../../render/app/ThreeArenaView";
import type { GridPosition } from "../../shared/utils/grid";
import { getUnitVisual } from "./visualRegistry";

type ProjectionFn = (position: GridPosition, worldY?: number) => ProjectedPoint;

function getTileKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

function formatStatusLabel(unit: CombatRenderState["units"][number], tileHighlight: "none" | "active" | "move" | "target"): string {
  if (unit.isActive) {
    return "Acting";
  }

  if (tileHighlight === "target") {
    return "Target";
  }

  if (unit.shield > 0) {
    return `Guard ${unit.shield}`;
  }

  return unit.statusTags[0] ?? unit.role;
}

export class TacticalOverlayView {
  constructor(
    private container: HTMLElement,
    private projectPosition: ProjectionFn,
  ) {}

  update(renderState: CombatRenderState): void {
    const tileHighlights = new Map(renderState.tiles.map((tile) => [tile.key, tile.highlight]));

    this.container.innerHTML = `
      <div class="tactical-overlay">
        ${renderState.units
          .filter((unit) => unit.team === "enemy")
          .map((unit) => {
            const point = this.projectPosition(unit.position, unit.team === "player" ? 1.18 : 1.05);
            if (!point.visible) {
              return "";
            }

            const visual = getUnitVisual(unit.definitionId);
            const tileHighlight = tileHighlights.get(getTileKey(unit.position)) ?? "none";
            const badgeClass = [
              "tactical-hp-bar",
              unit.isActive ? "is-active" : "",
              tileHighlight === "target" ? "is-target" : "",
            ]
              .filter(Boolean)
              .join(" ");

            const hpRatio = Math.max(0, Math.min(100, (unit.hp / Math.max(unit.maxHp, 1)) * 100));

            return `
              <article
                class="${badgeClass}"
                style="left:${point.x.toFixed(1)}px;top:${point.y.toFixed(1)}px;--unit-accent:${visual.accent};--unit-accent-soft:${visual.accentSoft};"
              >
                <div class="tactical-hp-bar__label">
                  <strong>${unit.name}</strong>
                  <span>${formatStatusLabel(unit, tileHighlight)}</span>
                </div>
                <div class="tactical-hp-bar__track">
                  <span style="width:${hpRatio.toFixed(1)}%"></span>
                </div>
              </article>
            `;
          })
          .join("")}
      </div>
    `;
  }
}
