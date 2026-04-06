import { abilityDefinitions } from "../../game/content/abilities";
import { upgradeDefinitions, type UpgradeDefinition } from "../../game/content/upgrades";
import { getReachableTilesForUnit, getTargetableTilesForAbility } from "../../game/simulation/combat";
import type { CombatActionId, CombatState, RunNodeDefinition, RunState, UnitRuntimeState } from "../../game/simulation/types";
import type {
  DebugOverlayId,
  DebugState,
  EncounterPhase,
  RunOutcome,
  SelectionMode,
} from "../../game/input/CombatController";
import type { EventDefinition, ShopDefinition } from "../../game/run/runContent";
import { getActionVisual, getNodeVisual, getUnitVisual, type ActionVisualId, type UnitVisualDefinition } from "./visualRegistry";

type HudHandlers = {
  onSelectMode: (mode: SelectionMode) => void;
  onEndTurn: () => void;
  onReset: () => void;
  onChooseReward: (upgradeId: string) => void;
  onChooseNode: (nodeId: string) => void;
  onChooseEvent: (choiceId: string) => void;
  onChooseShop: (offerId: string | "skip") => void;
  onToggleDebugOverlay: (overlayId: DebugOverlayId) => void;
};

type HudMeta = {
  phase: EncounterPhase;
  aiBusy: boolean;
  rewardChoices: UpgradeDefinition[];
  runOutcome: RunOutcome;
  runState: RunState;
  mapNodes: RunNodeDefinition[];
  availableNodes: RunNodeDefinition[];
  currentNode?: RunNodeDefinition;
  currentEvent?: EventDefinition;
  currentShop?: ShopDefinition;
  eventMessage: string | null;
  debugState: DebugState;
  showDebugTools: boolean;
};

type ActionCardState = "ready" | "selected" | "cooldown" | "blocked" | "waiting";

function getPlayerUnit(state: CombatState): UnitRuntimeState | undefined {
  return state.units.find((unit) => unit.team === "player");
}

function getUpgradeLabel(upgradeId: string): string {
  return upgradeDefinitions.find((upgrade) => upgrade.id === upgradeId)?.name ?? upgradeId;
}

function getUpgradeDefinition(upgradeId: string): UpgradeDefinition | undefined {
  return upgradeDefinitions.find((upgrade) => upgrade.id === upgradeId);
}

function getVisualStyle(visual: UnitVisualDefinition): string {
  return `--unit-accent:${visual.accent};--unit-accent-soft:${visual.accentSoft};--unit-frame:${visual.frame};`;
}

function getLastUpgrades(runState: RunState): UpgradeDefinition[] {
  return runState.upgrades
    .slice(-4)
    .map((upgradeId) => getUpgradeDefinition(upgradeId))
    .filter((upgrade): upgrade is UpgradeDefinition => Boolean(upgrade));
}

export class HudView {
  private debugDrawerOpen = false;

  constructor(
    private container: HTMLElement,
    private handlers: HudHandlers,
  ) {}

  update(state: CombatState, selectionMode: SelectionMode, meta: HudMeta): void {
    const activeUnit = state.units.find((unit) => unit.id === state.currentUnitId && unit.alive);
    const player = getPlayerUnit(state);
    const enemies = state.units.filter((unit) => unit.team === "enemy" && unit.alive);
    const isCombat = meta.phase === "combat";
    const isPlayerTurn = activeUnit?.team === "player" && state.result === "ongoing" && !meta.aiBusy && isCombat;

    if (!meta.showDebugTools) {
      this.debugDrawerOpen = false;
    }

    this.container.innerHTML = isCombat
      ? this.renderCombatHud(state, selectionMode, meta, player, enemies, isPlayerTurn)
      : this.renderFlowHud(meta);

    this.wireInteractions();
  }

  private renderCombatHud(
    state: CombatState,
    selectionMode: SelectionMode,
    meta: HudMeta,
    player: UnitRuntimeState | undefined,
    enemies: UnitRuntimeState[],
    isPlayerTurn: boolean,
  ): string {
    const activeUnit = state.units.find((unit) => unit.id === state.currentUnitId && unit.alive);
    const latestUpgrades = getLastUpgrades(meta.runState);

    return `
      <div class="hud-layer hud-layer--combat">
        <header class="combat-ribbon combat-card">
          <div class="combat-ribbon__intro">
            <span class="eyebrow">Turn Ribbon</span>
            <strong>${activeUnit?.name ?? "No active unit"}</strong>
            <p>${this.getCombatRibbonCopy(activeUnit, isPlayerTurn, meta.aiBusy)}</p>
          </div>
          <div class="turn-ribbon__track">
            ${this.renderTurnOrder(state)}
          </div>
        </header>

        <div class="hud-column hud-column--left">
          <section class="combat-card hero-panel">
            ${this.renderPlayerCard(player, meta, isPlayerTurn)}
          </section>
          <section class="combat-card upgrade-panel">
            <div class="panel-heading">
              <div>
                <span class="eyebrow">Recent Gains</span>
                <strong>Run Loadout</strong>
              </div>
              <span class="panel-count">${meta.runState.upgrades.length}</span>
            </div>
            <div class="upgrade-stack">
              ${
                latestUpgrades.length > 0
                  ? latestUpgrades
                      .map(
                        (upgrade) => `
                          <article class="upgrade-entry">
                            <strong>${upgrade.name}</strong>
                            <span>${upgrade.category}</span>
                            <small>${upgrade.description}</small>
                          </article>
                        `,
                      )
                      .join("")
                  : `<p class="muted-copy">No run upgrades yet. The first win should start the build.</p>`
              }
            </div>
            <div class="tag-list">
              ${
                meta.runState.warrior.passives.length > 0
                  ? meta.runState.warrior.passives.map((passiveId) => `<span class="tag-pill">${passiveId}</span>`).join("")
                  : `<span class="tag-pill is-muted">No passives online</span>`
              }
            </div>
          </section>
        </div>

        <div class="hud-column hud-column--right">
          <section class="combat-card combat-log-card">
            <div class="panel-heading">
              <div>
                <span class="eyebrow">Field Feed</span>
                <strong>Combat Log</strong>
              </div>
              <span class="panel-count">${state.eventLog.length}</span>
            </div>
            <div class="log-list">
              ${state.eventLog
                .slice(-6)
                .reverse()
                .map((entry) => `<p class="log-${entry.emphasis ?? "info"}">${entry.text}</p>`)
                .join("")}
            </div>
          </section>
          <section class="combat-card run-pouch-card">
            <div class="panel-heading">
              <div>
                <span class="eyebrow">Run State</span>
                <strong>Pouch And Pressure</strong>
              </div>
              <span class="panel-count">${enemies.length}</span>
            </div>
            <div class="run-pouch-grid">
              <span>Gold</span><strong>${meta.runState.gold}</strong>
              <span>Path</span><strong>${Math.max(0, meta.runState.nodePath.length - 1)}</strong>
              <span>Node</span><strong>${meta.currentNode?.label ?? "Arena"}</strong>
              <span>Threats</span><strong>${enemies.length}</strong>
              <span>Outcome</span><strong>${state.result === "ongoing" ? "Live" : state.result}</strong>
            </div>
            <div class="enemy-stack">
              ${enemies
                .map((enemy) => {
                  const visual = getUnitVisual(enemy.definitionId);
                  return `
                    <article class="enemy-entry" style="${getVisualStyle(visual)}">
                      ${this.renderPortrait(visual, "portrait-shell--tiny")}
                      <div>
                        <strong>${enemy.name}</strong>
                        <small>${enemy.hp}/${enemy.stats.hp} HP${enemy.shield > 0 ? ` | Guard ${enemy.shield}` : ""}</small>
                      </div>
                    </article>
                  `;
                })
                .join("")}
            </div>
          </section>
        </div>

        <footer class="combat-dock combat-card">
          <div class="combat-dock__header">
            <div>
              <span class="eyebrow">Command Deck</span>
              <strong>Frontline Actions</strong>
              <p>${this.renderActionHelp(selectionMode, player)}</p>
            </div>
            <div class="turn-state ${isPlayerTurn ? "is-ready" : "is-locked"}">
              ${isPlayerTurn ? "Your tempo window" : meta.aiBusy ? "Enemy resolving" : "Waiting for turn"}
            </div>
          </div>
          <div class="action-deck">
            ${this.renderActionCard(state, player, "move", selectionMode, isPlayerTurn)}
            ${this.renderActionCard(state, player, "slash", selectionMode, isPlayerTurn)}
            ${this.renderActionCard(state, player, "shield-bash", selectionMode, isPlayerTurn)}
            ${this.renderActionCard(state, player, "whirlwind", selectionMode, isPlayerTurn)}
            ${this.renderActionCard(state, player, "guard", selectionMode, isPlayerTurn)}
            ${this.renderEndTurnCard(isPlayerTurn)}
          </div>
        </footer>

        ${meta.showDebugTools ? this.renderDebugDrawer(meta.debugState) : ""}
      </div>
    `;
  }

  private renderFlowHud(meta: HudMeta): string {
    const heroVisual = getUnitVisual(meta.runState.warrior.definitionId);
    const currentNode = meta.currentNode;
    const nodeVisual = currentNode ? getNodeVisual(currentNode.kind) : getNodeVisual("start");

    return `
      <div class="hud-layer hud-layer--flow">
        <div class="flow-topbar">
          <section class="flow-chip flow-chip--hero combat-card" style="${getVisualStyle(heroVisual)}">
            ${this.renderPortrait(heroVisual, "portrait-shell--small")}
            <div class="flow-chip__body">
              <span class="eyebrow">Run Status</span>
              <strong>${meta.runState.warrior.name}</strong>
              <small>${meta.runState.warrior.hp}/${meta.runState.warrior.stats.hp} HP | ${meta.runState.gold} gold</small>
            </div>
          </section>
          <section class="flow-chip flow-chip--node combat-card" style="--node-accent:${nodeVisual.accent};--node-accent-soft:${nodeVisual.accentSoft};">
            <span class="eyebrow">Current Route</span>
            <strong>${currentNode?.label ?? "Camp"}</strong>
            <small>${nodeVisual.summary}</small>
          </section>
        </div>

        <section class="flow-stage combat-card">
          <div class="flow-stage__header">
            <div class="flow-stage__copy">
              <span class="eyebrow">Warrior Tower Run</span>
              <h1>${this.renderFlowTitle(meta)}</h1>
              <p>${this.getHeaderText(meta)}</p>
            </div>
            <aside class="flow-stage__hero" style="${getVisualStyle(heroVisual)}">
              ${this.renderPortrait(heroVisual, "portrait-shell--large")}
              <div class="flow-stage__hero-copy">
                <strong>${heroVisual.title}</strong>
                <small>${heroVisual.subtitle}</small>
                <div class="flow-stage__hero-stats">
                  <span>Atk <strong>${meta.runState.warrior.stats.attack}</strong></span>
                  <span>Def <strong>${meta.runState.warrior.stats.defense}</strong></span>
                  <span>Move <strong>${meta.runState.warrior.stats.movement}</strong></span>
                </div>
              </div>
            </aside>
          </div>
          <div class="flow-stage__body">
            ${this.renderFlowPanel(meta)}
          </div>
          ${
            meta.phase === "run-complete"
              ? `
                <div class="flow-stage__footer">
                  <button data-action="reset" class="flow-reset">Restart Run <span>R</span></button>
                </div>
              `
              : ""
          }
        </section>

        ${meta.showDebugTools ? this.renderDebugDrawer(meta.debugState) : ""}
      </div>
    `;
  }

  private renderTurnOrder(state: CombatState): string {
    return state.turnOrder
      .map((unitId) => state.units.find((unit) => unit.id === unitId))
      .filter((unit): unit is UnitRuntimeState => Boolean(unit && unit.alive))
      .map((unit, index) => {
        const visual = getUnitVisual(unit.definitionId);
        const turnState =
          unit.id === state.currentUnitId ? "Acting" : index === 1 ? "Next" : unit.team === "player" ? "Player" : "Enemy";

        return `
          <article class="turn-card ${unit.id === state.currentUnitId ? "is-active" : ""}" style="${getVisualStyle(visual)}">
            ${this.renderPortrait(visual, "portrait-shell--turn")}
            <div class="turn-card__meta">
              <strong>${unit.name}</strong>
              <small>${turnState}</small>
              <span>${unit.hp}/${unit.stats.hp} HP${unit.shield > 0 ? ` | Guard ${unit.shield}` : ""}</span>
            </div>
          </article>
        `;
      })
      .join("");
  }

  private renderPlayerCard(player: UnitRuntimeState | undefined, meta: HudMeta, isPlayerTurn: boolean): string {
    const warrior = player ?? meta.runState.warrior;
    const visual = getUnitVisual(warrior.definitionId);

    return `
      <div class="panel-heading">
        <div>
          <span class="eyebrow">Knight Status</span>
          <strong>${visual.title}</strong>
        </div>
        <span class="panel-count">${isPlayerTurn ? "Ready" : meta.phase}</span>
      </div>
      <div class="hero-panel__body" style="${getVisualStyle(visual)}">
        ${this.renderPortrait(visual, "portrait-shell--hero")}
        <div class="hero-panel__copy">
          <div class="hero-panel__headline">
            <div>
              <strong>${warrior.name}</strong>
              <small>${visual.subtitle}</small>
            </div>
            <span class="turn-state ${isPlayerTurn ? "is-ready" : "is-locked"}">${isPlayerTurn ? "Act now" : "Stand by"}</span>
          </div>
          ${this.renderMeter("HP", warrior.hp, warrior.stats.hp, "is-health")}
          ${this.renderMeter("Shield", warrior.shield, Math.max(8, warrior.shield || 8), "is-shield")}
          <div class="stat-grid">
            <span>Attack<strong>${warrior.stats.attack}</strong></span>
            <span>Defense<strong>${warrior.stats.defense}</strong></span>
            <span>Move<strong>${warrior.turn?.movementRemaining ?? warrior.stats.movement}</strong></span>
            <span>Gold<strong>${meta.runState.gold}</strong></span>
          </div>
        </div>
      </div>
    `;
  }

  private renderPortrait(visual: UnitVisualDefinition, modifierClass: string): string {
    return `
      <div class="portrait-shell ${modifierClass}" style="${getVisualStyle(visual)}">
        <span class="portrait-shell__frame"></span>
        <span class="portrait-shell__art" style="background-image:url('${visual.portraitUrl}')"></span>
      </div>
    `;
  }

  private renderMeter(label: string, value: number, maxValue: number, modifierClass: string): string {
    const fill = Math.max(0, Math.min(100, (value / Math.max(maxValue, 1)) * 100));
    return `
      <div class="meter-row">
        <div class="meter-row__head">
          <span>${label}</span>
          <strong>${value}/${maxValue}</strong>
        </div>
        <div class="meter ${modifierClass}">
          <span style="width:${fill.toFixed(1)}%"></span>
        </div>
      </div>
    `;
  }

  private renderActionCard(
    state: CombatState,
    player: UnitRuntimeState | undefined,
    actionId: CombatActionId,
    selectionMode: SelectionMode,
    isPlayerTurn: boolean,
  ): string {
    const visual = getActionVisual(actionId);
    const isMove = actionId === "move";
    const cooldown = isMove || !player ? 0 : player.cooldowns[actionId] ?? 0;
    const actionReady = this.isActionResourceReady(player, actionId);
    const hasTargets = this.hasActionTargets(state, player, actionId);
    const isAvailable = isMove ? hasTargets : cooldown === 0 && actionReady && hasTargets;
    const cardState = this.getActionCardState(actionId, selectionMode, isPlayerTurn, isAvailable, cooldown);
    const statusLabel = this.getActionStatusLabel(actionId, cardState, player, cooldown);

    return `
      <button
        data-action="${actionId}"
        class="action-card action-card--${cardState}"
        style="--action-accent:${visual.accent};--action-accent-soft:${visual.accentSoft};"
        data-tooltip="${visual.shortDescription}"
        title="${visual.shortDescription}"
        ${cardState === "blocked" || cardState === "cooldown" || cardState === "waiting" ? "disabled" : ""}
      >
        <div class="action-card__top">
          <span class="action-icon" style="background-image:url('${visual.iconUrl}')"></span>
          <div>
            <strong>${visual.label}</strong>
            <small>${visual.shortLabel}</small>
          </div>
        </div>
        <div class="action-card__foot">
          <span>${abilityDefinitions[actionId]?.actionCost ?? "Move"}</span>
          <strong>${statusLabel}</strong>
        </div>
      </button>
    `;
  }

  private renderEndTurnCard(isPlayerTurn: boolean): string {
    const visual = getActionVisual("end-turn");
    const cardState: ActionCardState = isPlayerTurn ? "ready" : "waiting";

    return `
      <button
        data-action="end-turn"
        class="action-card action-card--${cardState}"
        style="--action-accent:${visual.accent};--action-accent-soft:${visual.accentSoft};"
        data-tooltip="${visual.shortDescription}"
        title="${visual.shortDescription}"
        ${!isPlayerTurn ? "disabled" : ""}
      >
        <div class="action-card__top">
          <span class="action-icon" style="background-image:url('${visual.iconUrl}')"></span>
          <div>
            <strong>${visual.label}</strong>
            <small>${visual.shortLabel}</small>
          </div>
        </div>
        <div class="action-card__foot">
          <span>Utility</span>
          <strong>${isPlayerTurn ? "Ready" : "Waiting"}</strong>
        </div>
      </button>
    `;
  }

  private isActionResourceReady(player: UnitRuntimeState | undefined, actionId: CombatActionId): boolean {
    if (!player) {
      return false;
    }

    if (actionId === "move") {
      return player.turn.movementRemaining > 0;
    }

    const ability = abilityDefinitions[actionId];
    if (!ability) {
      return false;
    }

    return ability.actionCost === "main" ? player.turn.mainAvailable : player.turn.bonusAvailable;
  }

  private hasActionTargets(state: CombatState, player: UnitRuntimeState | undefined, actionId: CombatActionId): boolean {
    if (!player) {
      return false;
    }

    if (actionId === "move") {
      for (const distance of getReachableTilesForUnit(state, player.id).values()) {
        if (distance > 0) {
          return true;
        }
      }
      return false;
    }

    if (actionId === "guard") {
      return true;
    }

    return getTargetableTilesForAbility(state, actionId, player.id).length > 0;
  }

  private getActionCardState(
    actionId: CombatActionId,
    selectionMode: SelectionMode,
    isPlayerTurn: boolean,
    isAvailable: boolean,
    cooldown: number,
  ): ActionCardState {
    if (!isPlayerTurn) {
      return "waiting";
    }

    if (selectionMode === actionId) {
      return "selected";
    }

    if (cooldown > 0) {
      return "cooldown";
    }

    return isAvailable ? "ready" : "blocked";
  }

  private getActionStatusLabel(
    actionId: CombatActionId,
    cardState: ActionCardState,
    player: UnitRuntimeState | undefined,
    cooldown: number,
  ): string {
    if (cardState === "selected") {
      return "Selected";
    }

    if (cardState === "waiting") {
      return "Waiting";
    }

    if (cardState === "cooldown") {
      return `CD ${cooldown}`;
    }

    if (cardState === "blocked") {
      if (actionId === "move") {
        return "No route";
      }

      const ability = abilityDefinitions[actionId];
      const spent = ability?.actionCost === "main" ? !player?.turn.mainAvailable : !player?.turn.bonusAvailable;
      return spent ? "Spent" : "No target";
    }

    return "Ready";
  }

  private renderFlowTitle(meta: HudMeta): string {
    if (meta.phase === "reward") {
      return "Claim The Next Edge";
    }

    if (meta.phase === "event") {
      return meta.currentEvent?.title ?? "Event";
    }

    if (meta.phase === "shop") {
      return meta.currentShop?.title ?? "Shop";
    }

    if (meta.phase === "run-complete") {
      return meta.runOutcome === "victory" ? "Run Cleared" : "Run Failed";
    }

    return "Choose The Next Route";
  }

  private renderFlowPanel(meta: HudMeta): string {
    if (meta.phase === "reward") {
      return `
        <div class="choice-grid">
          ${meta.rewardChoices
            .map(
              (choice, index) => `
                <button data-reward="${choice.id}" class="flow-choice-card" style="--choice-accent:${this.getUpgradeAccent(choice.category)};">
                  <span class="flow-choice-card__eyebrow">${choice.category}</span>
                  <strong>${index + 1}. ${choice.name}</strong>
                  <small>${choice.description}</small>
                </button>
              `,
            )
            .join("")}
        </div>
      `;
    }

    if (meta.phase === "event" && meta.currentEvent) {
      return `
        <p class="flow-copy">${meta.currentEvent.description}</p>
        <div class="choice-grid">
          ${meta.currentEvent.choices
            .map(
              (choice, index) => `
                <button data-event-choice="${choice.id}" class="flow-choice-card" style="--choice-accent:#8e92d6;">
                  <span class="flow-choice-card__eyebrow">Event Choice</span>
                  <strong>${index + 1}. ${choice.label}</strong>
                  <small>${choice.description}</small>
                </button>
              `,
            )
            .join("")}
        </div>
        ${meta.eventMessage ? `<p class="muted-copy">${meta.eventMessage}</p>` : ""}
      `;
    }

    if (meta.phase === "shop" && meta.currentShop) {
      return `
        <p class="flow-copy">${meta.currentShop.description}</p>
        <div class="choice-grid">
          ${meta.currentShop.offers
            .map(
              (offer, index) => `
                <button
                  data-shop-offer="${offer.id}"
                  class="flow-choice-card"
                  style="--choice-accent:#d0b06d;"
                  ${meta.runState.gold < offer.cost ? "disabled" : ""}
                >
                  <span class="flow-choice-card__eyebrow">${offer.cost} gold</span>
                  <strong>${index + 1}. ${offer.label}</strong>
                  <small>${offer.description}</small>
                </button>
              `,
            )
            .join("")}
          <button data-shop-offer="skip" class="flow-choice-card" style="--choice-accent:#6f7f94;">
            <span class="flow-choice-card__eyebrow">Reserve Gold</span>
            <strong>Skip</strong>
            <small>Leave with your pouch intact and push the route forward.</small>
          </button>
        </div>
        ${meta.eventMessage ? `<p class="muted-copy">${meta.eventMessage}</p>` : ""}
      `;
    }

    if (meta.phase === "run-complete") {
      return `
        <p class="flow-copy">${meta.runState.outcomeReason ?? "The run has ended."}</p>
        <div class="flow-summary-grid">
          <span>Nodes</span><strong>${meta.runState.nodePath.join(" -> ")}</strong>
          <span>Upgrades</span><strong>${meta.runState.upgrades.length > 0 ? meta.runState.upgrades.map(getUpgradeLabel).join(", ") : "none"}</strong>
          <span>Gold</span><strong>${meta.runState.gold}</strong>
        </div>
      `;
    }

    return `
      <div class="flow-layout">
        <section class="flow-layout__map">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">Node Map</span>
              <strong>Route Tension</strong>
            </div>
            <span class="panel-count">${meta.availableNodes.length}</span>
          </div>
          <div class="node-map">
            ${this.renderNodeMap(meta)}
          </div>
        </section>
        <section class="flow-layout__choices">
          <div class="panel-heading">
            <div>
              <span class="eyebrow">Available Routes</span>
              <strong>Pick The Next Push</strong>
            </div>
          </div>
          <div class="choice-grid choice-grid--stacked">
            ${this.renderNodeChoices(meta.availableNodes, meta.phase)}
          </div>
          <div class="tag-list">
            ${
              meta.runState.upgrades.length > 0
                ? meta.runState.upgrades.map((upgradeId) => `<span class="tag-pill">${getUpgradeLabel(upgradeId)}</span>`).join("")
                : `<span class="tag-pill is-muted">No upgrades chosen yet</span>`
            }
          </div>
        </section>
      </div>
    `;
  }

  private renderNodeMap(meta: HudMeta): string {
    const maxColumn = Math.max(...meta.mapNodes.map((node) => node.position.column));
    const maxRow = Math.max(...meta.mapNodes.map((node) => node.position.row));
    const availableIds = new Set(meta.availableNodes.map((node) => node.id));
    const completedIds = new Set(meta.runState.completedNodeIds);

    let cells = "";
    for (let row = 0; row <= maxRow; row += 1) {
      for (let column = 0; column <= maxColumn; column += 1) {
        const node = meta.mapNodes.find((candidate) => candidate.position.column === column && candidate.position.row === row);

        if (!node) {
          cells += `<div class="node-cell is-empty"></div>`;
          continue;
        }

        const nodeVisual = getNodeVisual(node.kind);
        const classes = [
          "node-cell",
          completedIds.has(node.id) ? "is-complete" : "",
          availableIds.has(node.id) && meta.phase === "node-map" ? "is-available" : "",
          meta.currentNode?.id === node.id ? "is-current" : "",
          `kind-${node.kind}`,
        ]
          .filter(Boolean)
          .join(" ");

        cells += `
          <div class="${classes}" style="--node-accent:${nodeVisual.accent};--node-accent-soft:${nodeVisual.accentSoft};">
            <span>${nodeVisual.label}</span>
            <strong>${node.label}</strong>
          </div>
        `;
      }
    }

    return cells;
  }

  private renderNodeChoices(availableNodes: RunNodeDefinition[], phase: EncounterPhase): string {
    if (phase !== "node-map") {
      return `<p class="muted-copy">Complete the current step to unlock the next route choice.</p>`;
    }

    if (availableNodes.length === 0) {
      return `<p class="muted-copy">No route available.</p>`;
    }

    return availableNodes
      .map((node, index) => {
        const nodeVisual = getNodeVisual(node.kind);
        return `
          <button data-node="${node.id}" class="flow-choice-card" style="--choice-accent:${nodeVisual.accent};">
            <span class="flow-choice-card__eyebrow">${nodeVisual.label}</span>
            <strong>${index + 1}. ${node.label}</strong>
            <small>${nodeVisual.summary}</small>
          </button>
        `;
      })
      .join("");
  }

  private renderActionHelp(selectionMode: SelectionMode, player: UnitRuntimeState | undefined): string {
    if (!player) {
      return "Warrior unavailable.";
    }

    if (!selectionMode) {
      return `Movement ${player.turn.movementRemaining}. Passe o mouse nas habilidades para ver a descrição detalhada.`;
    }

    if (selectionMode === "move") {
      return `Movement ${player.turn.movementRemaining}. Reposicione e preserve o centro do tabuleiro livre.`;
    }

    const visual = getActionVisual(selectionMode as ActionVisualId);
    return visual.shortDescription;
  }

  private renderDebugDrawer(debugState: DebugState): string {
    return `
      <aside class="debug-drawer ${this.debugDrawerOpen ? "is-open" : ""}">
        <button type="button" data-ui-action="toggle-debug-drawer" class="debug-drawer__toggle">
          <span>DEV</span>
          <strong>${this.debugDrawerOpen ? "Hide Debug" : "Open Debug"}</strong>
        </button>
        <section class="debug-drawer__panel combat-card" ${this.debugDrawerOpen ? "" : "hidden"}>
          <div class="panel-heading">
            <div>
              <span class="eyebrow">Developer Tools</span>
              <strong>Debug Overlays</strong>
            </div>
            <span class="panel-count">${debugState.phase}</span>
          </div>
          <p class="muted-copy">Keep this collapsed during normal review. Expand only to inspect route, reach or turn scaffolding.</p>
          <div class="debug-toggle-row">
            ${this.renderDebugToggle("grid", "Grid", debugState)}
            ${this.renderDebugToggle("reach", "Reach", debugState)}
            ${this.renderDebugToggle("turn", "Turn", debugState)}
            ${this.renderDebugToggle("run", "Run", debugState)}
          </div>
        </section>
      </aside>
    `;
  }

  private renderDebugToggle(overlayId: DebugOverlayId, label: string, debugState: DebugState): string {
    const enabled = debugState.toggles[overlayId];
    return `
      <button data-debug-overlay="${overlayId}" class="debug-chip ${enabled ? "is-selected" : ""}">
        <strong>${label}</strong>
      </button>
    `;
  }

  private getCombatRibbonCopy(
    activeUnit: UnitRuntimeState | undefined,
    isPlayerTurn: boolean,
    aiBusy: boolean,
  ): string {
    if (!activeUnit) {
      return "No unit currently owns initiative.";
    }

    if (isPlayerTurn) {
      return "Board control belongs to the warrior. Spend movement first, then commit a clean action.";
    }

    if (aiBusy) {
      return `${activeUnit.name} is resolving enemy pressure. Watch the board, not the debug layer.`;
    }

    return `${activeUnit.name} is next in tempo. The ribbon should explain the handoff at a glance.`;
  }

  private getUpgradeAccent(category: UpgradeDefinition["category"]): string {
    if (category === "attribute") {
      return "#d0b06d";
    }

    if (category === "skill") {
      return "#7d8dd8";
    }

    return "#cf8269";
  }

  private getHeaderText(meta: HudMeta): string {
    if (meta.phase === "node-map") {
      return "Pick one branch, resolve it, then come back to the map with the same visual language intact.";
    }

    if (meta.phase === "event") {
      return "Events stay light and readable. The choice should be obvious without needing a new system screen.";
    }

    if (meta.phase === "shop") {
      return "Spend for stability now or hold gold for the next stop. The decision should read in seconds.";
    }

    if (meta.phase === "reward") {
      return "Each victory still grants one upgrade. The reward surface should feel connected to the combat HUD, not detached from it.";
    }

    if (meta.phase === "run-complete") {
      return "The run should end on the same visual system that carried combat, rewards and route flow.";
    }

    return "Use mouse or hotkeys: M move, 1 slash, 2 bash, 3 whirlwind, G guard, E end turn.";
  }

  private wireInteractions(): void {
    this.container.querySelectorAll<HTMLButtonElement>("button[data-ui-action]").forEach((button) => {
      button.addEventListener("click", () => {
        if (button.dataset.uiAction === "toggle-debug-drawer") {
          this.debugDrawerOpen = !this.debugDrawerOpen;
          const drawer = button.closest<HTMLElement>(".debug-drawer");
          const panel = drawer?.querySelector<HTMLElement>(".debug-drawer__panel");
          const label = button.querySelector("strong");
          drawer?.classList.toggle("is-open", this.debugDrawerOpen);
          if (panel) {
            panel.hidden = !this.debugDrawerOpen;
          }
          if (label) {
            label.textContent = this.debugDrawerOpen ? "Hide Debug" : "Open Debug";
          }
        }
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>("button[data-action]").forEach((button) => {
      button.addEventListener("click", () => {
        const action = button.dataset.action;

        if (!action) {
          return;
        }

        if (action === "end-turn") {
          this.handlers.onEndTurn();
          return;
        }

        if (action === "reset") {
          this.handlers.onReset();
          return;
        }

        if (
          action === "move" ||
          action === "slash" ||
          action === "shield-bash" ||
          action === "whirlwind" ||
          action === "guard"
        ) {
          this.handlers.onSelectMode(action);
        }
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>("button[data-reward]").forEach((button) => {
      button.addEventListener("click", () => {
        const rewardId = button.dataset.reward;
        if (rewardId) {
          this.handlers.onChooseReward(rewardId);
        }
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>("button[data-node]").forEach((button) => {
      button.addEventListener("click", () => {
        const nodeId = button.dataset.node;
        if (nodeId) {
          this.handlers.onChooseNode(nodeId);
        }
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>("button[data-event-choice]").forEach((button) => {
      button.addEventListener("click", () => {
        const choiceId = button.dataset.eventChoice;
        if (choiceId) {
          this.handlers.onChooseEvent(choiceId);
        }
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>("button[data-shop-offer]").forEach((button) => {
      button.addEventListener("click", () => {
        const offerId = button.dataset.shopOffer;
        if (offerId) {
          this.handlers.onChooseShop(offerId as string | "skip");
        }
      });
    });

    this.container.querySelectorAll<HTMLButtonElement>("button[data-debug-overlay]").forEach((button) => {
      button.addEventListener("click", () => {
        const overlayId = button.dataset.debugOverlay as DebugOverlayId | undefined;
        if (overlayId) {
          this.handlers.onToggleDebugOverlay(overlayId);
        }
      });
    });
  }
}
