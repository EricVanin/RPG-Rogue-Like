import type { DebugState } from "../../game/input/CombatController";
import type { GridPosition } from "../../shared/utils/grid";
import type { CombatRenderState } from "../../render/adapters/combatToRenderState";
import type { ProjectedPoint } from "../../render/app/ThreeArenaView";

type ProjectionFn = (position: GridPosition, worldY?: number) => ProjectedPoint;

function clampLabel(value: string): string {
  return value.length > 18 ? `${value.slice(0, 18)}...` : value;
}

export class DebugOverlayView {
  constructor(
    private container: HTMLElement,
    private projectPosition: ProjectionFn,
  ) {}

  update(renderState: CombatRenderState, debugState: DebugState): void {
    const layers: string[] = [];

    if (debugState.toggles.grid) {
      layers.push(this.renderGridLayer(renderState));
    }

    if (debugState.toggles.reach) {
      layers.push(this.renderReachLayer(renderState));
    }

    if (debugState.toggles.turn) {
      layers.push(this.renderTurnLayer(renderState, debugState));
    }

    if (debugState.toggles.run) {
      layers.push(this.renderRunLayer(debugState));
    }

    this.container.innerHTML = layers.join("");
  }

  private renderGridLayer(renderState: CombatRenderState): string {
    const labels = renderState.tiles
      .map((tile) => {
        const point = this.projectPosition(tile.position, 0.05);
        if (!point.visible) {
          return "";
        }

        return `
          <span
            class="debug-anchor debug-grid-label"
            style="left:${point.x.toFixed(1)}px;top:${point.y.toFixed(1)}px;"
          >
            ${tile.position.x},${tile.position.y}
          </span>
        `;
      })
      .join("");

    return `<div class="debug-layer">${labels}</div>`;
  }

  private renderReachLayer(renderState: CombatRenderState): string {
    const labels = renderState.tiles
      .filter((tile) => tile.highlight !== "none")
      .map((tile) => {
        const point = this.projectPosition(tile.position, 0.11);
        if (!point.visible) {
          return "";
        }

        const label =
          tile.highlight === "move" ? "MOVE" : tile.highlight === "target" ? "HIT" : "TURN";

        return `
          <span
            class="debug-anchor debug-badge debug-${tile.highlight}"
            style="left:${point.x.toFixed(1)}px;top:${point.y.toFixed(1)}px;"
          >
            ${label}
          </span>
        `;
      })
      .join("");

    return `<div class="debug-layer">${labels}</div>`;
  }

  private renderTurnLayer(renderState: CombatRenderState, debugState: DebugState): string {
    const orderLookup = new Map(debugState.turnOrder.map((entry, index) => [entry.unitId, index + 1]));

    const unitAnchors = renderState.units
      .map((unit) => {
        const point = this.projectPosition(unit.position, 0.95);
        if (!point.visible) {
          return "";
        }

        const order = orderLookup.get(unit.id);
        const stateClass = unit.isActive ? "is-active" : unit.team === "player" ? "is-player" : "is-enemy";

        return `
          <span
            class="debug-anchor debug-unit-tag ${stateClass}"
            style="left:${point.x.toFixed(1)}px;top:${point.y.toFixed(1)}px;"
          >
            ${order ? `#${order}` : "-"} ${clampLabel(unit.id)}
          </span>
        `;
      })
      .join("");

    const orderRows = debugState.turnOrder
      .map(
        (entry, index) => `
          <div class="debug-row ${entry.isActive ? "is-active" : ""}">
            <strong>#${index + 1} ${entry.name}</strong>
            <span>${entry.hp}/${entry.maxHp} HP${entry.statuses.length > 0 ? ` | ${entry.statuses.join(", ")}` : ""}</span>
          </div>
        `,
      )
      .join("");

    return `
      <div class="debug-layer">${unitAnchors}</div>
      <aside class="debug-panel debug-panel-top-right">
        <span class="debug-title">Turn Debug</span>
        <p>${debugState.encounterId ?? "no-combat"} | ${debugState.phase}</p>
        <div class="debug-list">
          ${orderRows || "<p>No active combat order.</p>"}
        </div>
      </aside>
    `;
  }

  private renderRunLayer(debugState: DebugState): string {
    return `
      <aside class="debug-panel debug-panel-bottom-left">
        <span class="debug-title">Run Debug</span>
        <div class="debug-list">
          <div class="debug-row">
            <strong>Node</strong>
            <span>${debugState.currentNodeLabel} (${debugState.currentNodeId})</span>
          </div>
          <div class="debug-row">
            <strong>Run</strong>
            <span>${debugState.runSummary.status} | ${debugState.runSummary.gold}g</span>
          </div>
          <div class="debug-row">
            <strong>Warrior</strong>
            <span>${debugState.runSummary.warriorHp}/${debugState.runSummary.warriorMaxHp} HP</span>
          </div>
          <div class="debug-row">
            <strong>Path</strong>
            <span>${debugState.runSummary.pathLength} visited | ${debugState.runSummary.completedNodes} completed</span>
          </div>
          <div class="debug-row">
            <strong>Highlights</strong>
            <span>move ${debugState.highlightCounts.move} | hit ${debugState.highlightCounts.target}</span>
          </div>
          ${
            debugState.runSummary.outcomeReason
              ? `
                <div class="debug-row">
                  <strong>Outcome</strong>
                  <span>${debugState.runSummary.outcomeReason}</span>
                </div>
              `
              : ""
          }
        </div>
      </aside>
    `;
  }
}
