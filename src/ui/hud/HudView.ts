import { abilityDefinitions } from "../../game/content/abilities";
import type { UpgradeDefinition } from "../../game/content/upgrades";
import type { EncounterPhase, RunOutcome, SelectionMode } from "../../game/input/CombatController";
import type { EventDefinition, ShopDefinition } from "../../game/run/runContent";
import type { CombatState, RunNodeDefinition, RunState, UnitRuntimeState } from "../../game/simulation/types";

type HudHandlers = {
  onSelectMode: (mode: SelectionMode) => void;
  onEndTurn: () => void;
  onReset: () => void;
  onChooseReward: (upgradeId: string) => void;
  onChooseNode: (nodeId: string) => void;
  onChooseEvent: (choiceId: string) => void;
  onChooseShop: (offerId: string | "skip") => void;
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
};

function getPlayerUnit(state: CombatState): UnitRuntimeState | undefined {
  return state.units.find((unit) => unit.team === "player");
}

export class HudView {
  constructor(
    private container: HTMLElement,
    private handlers: HudHandlers,
  ) {}

  update(state: CombatState, selectionMode: SelectionMode, meta: HudMeta): void {
    const activeUnit = state.units.find((unit) => unit.id === state.currentUnitId && unit.alive);
    const player = getPlayerUnit(state);
    const enemies = state.units.filter((unit) => unit.team === "enemy");
    const isCombat = meta.phase === "combat";
    const isPlayerTurn = activeUnit?.team === "player" && state.result === "ongoing" && !meta.aiBusy && isCombat;
    const playerCooldowns = player ? player.cooldowns : {};

    this.container.innerHTML = `
      <div class="hud-root">
        <section class="hud-card hud-title">
          <span class="eyebrow">Run Loop MVP</span>
          <h1>Warrior Tower Run</h1>
          <p>${this.getHeaderText(meta)}</p>
        </section>
        <section class="hud-card hud-status">
          <span class="eyebrow">Run Status</span>
          <div class="turn-line">
            <strong>${meta.currentNode?.label ?? "Route Map"}</strong>
            <span class="pill ${meta.phase === "combat" ? "enemy" : "ally"}">${meta.phase}</span>
          </div>
          <div class="stat-grid">
            <span>Gold</span><strong>${meta.runState.gold}</strong>
            <span>HP</span><strong>${meta.runState.warrior.hp}/${meta.runState.warrior.stats.hp}</strong>
            <span>Path</span><strong>${Math.max(0, meta.runState.nodePath.length - 1)} nodes</strong>
            <span>Status</span><strong>${meta.runState.status}</strong>
          </div>
        </section>
        <section class="hud-card hud-map">
          <span class="eyebrow">Node Map</span>
          <div class="node-map">
            ${this.renderNodeMap(meta)}
          </div>
          <div class="node-actions">
            ${this.renderNodeChoices(meta.availableNodes, meta.phase)}
          </div>
        </section>
        <section class="hud-card hud-upgrades">
          <span class="eyebrow">Upgrades</span>
          <div class="upgrade-list">
            ${
              meta.runState.upgrades.length > 0
                ? meta.runState.upgrades.map((upgradeId) => `<span class="upgrade-pill">${upgradeId}</span>`).join("")
                : "<p>No upgrades chosen yet.</p>"
            }
          </div>
        </section>
        ${
          isCombat
            ? `
            <section class="hud-card hud-player">
              <span class="eyebrow">Combat</span>
              ${
                player
                  ? `
                  <div class="stat-grid">
                    <span>HP</span><strong>${player.hp}/${player.stats.hp}</strong>
                    <span>Shield</span><strong>${player.shield}</strong>
                    <span>Main</span><strong>${player.turn.mainAvailable ? "Ready" : "Spent"}</strong>
                    <span>Bonus</span><strong>${player.turn.bonusAvailable ? "Ready" : "Spent"}</strong>
                    <span>Move</span><strong>${player.turn.movementRemaining}</strong>
                  </div>
                  `
                  : "<p>Warrior unavailable.</p>"
              }
            </section>
            <section class="hud-card hud-actions">
              <span class="eyebrow">Actions</span>
              <div class="action-buttons">
                ${this.renderButton("move", "Move", "M", selectionMode, isPlayerTurn, Boolean(player && player.turn.movementRemaining > 0))}
                ${this.renderAbilityButton("slash", "1", selectionMode, isPlayerTurn, player, playerCooldowns)}
                ${this.renderAbilityButton("shield-bash", "2", selectionMode, isPlayerTurn, player, playerCooldowns)}
                ${this.renderAbilityButton("whirlwind", "3", selectionMode, isPlayerTurn, player, playerCooldowns)}
                ${this.renderAbilityButton("guard", "G", selectionMode, isPlayerTurn, player, playerCooldowns)}
                <button data-action="end-turn" ${!isPlayerTurn ? "disabled" : ""}>End Turn <span>E</span></button>
              </div>
              <div class="action-help">
                ${this.renderActionHelp(selectionMode, player)}
              </div>
            </section>
            <section class="hud-card hud-enemies">
              <span class="eyebrow">Enemies</span>
              <div class="enemy-list">
                ${enemies
                  .map(
                    (enemy) => `
                      <div class="enemy-row ${enemy.alive ? "" : "is-down"}">
                        <strong>${enemy.name}</strong>
                        <span>${enemy.alive ? `${enemy.hp}/${enemy.stats.hp} HP` : "Down"}</span>
                      </div>
                    `,
                  )
                  .join("")}
              </div>
            </section>
            <section class="hud-card hud-log">
              <span class="eyebrow">Combat Log</span>
              <div class="log-list">
                ${state.eventLog
                  .slice(-10)
                  .reverse()
                  .map((entry) => `<p class="log-${entry.emphasis ?? "info"}">${entry.text}</p>`)
                  .join("")}
              </div>
            </section>
            `
            : this.renderNonCombatPanel(meta)
        }
        ${
          meta.phase === "run-complete"
            ? `
            <section class="hud-card hud-result">
              <span class="eyebrow">Run Result</span>
              <h2>${meta.runOutcome === "victory" ? "Run Cleared" : "Run Failed"}</h2>
              <p>${meta.runState.outcomeReason ?? "The run ended."}</p>
              <div class="log-list">
                <p class="log-info">Nodes reached: ${meta.runState.nodePath.join(" -> ")}</p>
                <p class="log-info">Upgrades: ${meta.runState.upgrades.length > 0 ? meta.runState.upgrades.join(", ") : "none"}</p>
              </div>
              <button data-action="reset">Restart Run <span>R</span></button>
            </section>
            `
            : ""
        }
      </div>
    `;

    this.wireInteractions();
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

        const classes = [
          "node-cell",
          completedIds.has(node.id) ? "is-complete" : "",
          availableIds.has(node.id) && meta.phase === "node-map" ? "is-available" : "",
          meta.currentNode?.id === node.id ? "is-current" : "",
          `kind-${node.kind}`,
        ]
          .filter(Boolean)
          .join(" ");

        cells += `<div class="${classes}">${node.label}</div>`;
      }
    }

    return cells;
  }

  private renderNodeChoices(availableNodes: RunNodeDefinition[], phase: EncounterPhase): string {
    if (phase !== "node-map") {
      return "<p>Complete the current step to unlock the next route choice.</p>";
    }

    if (availableNodes.length === 0) {
      return "<p>No route available.</p>";
    }

    return availableNodes
      .map(
        (node, index) => `
          <button data-node="${node.id}">
            <strong>${index + 1}. ${node.label}</strong>
            <span>${node.kind}</span>
          </button>
        `,
      )
      .join("");
  }

  private renderNonCombatPanel(meta: HudMeta): string {
    if (meta.phase === "reward") {
      return `
        <section class="hud-card hud-reward">
          <span class="eyebrow">Reward</span>
          <h2>Choose 1 of 3</h2>
          <div class="reward-list">
            ${meta.rewardChoices
              .map(
                (choice, index) => `
                <button data-reward="${choice.id}">
                  <strong>${index + 1}. ${choice.name}</strong>
                  <span>${choice.description}</span>
                </button>
              `,
              )
              .join("")}
          </div>
        </section>
      `;
    }

    if (meta.phase === "event" && meta.currentEvent) {
      return `
        <section class="hud-card hud-event">
          <span class="eyebrow">Event</span>
          <h2>${meta.currentEvent.title}</h2>
          <p>${meta.currentEvent.description}</p>
          <div class="reward-list">
            ${meta.currentEvent.choices
              .map(
                (choice, index) => `
                <button data-event-choice="${choice.id}">
                  <strong>${index + 1}. ${choice.label}</strong>
                  <span>${choice.description}</span>
                </button>
              `,
              )
              .join("")}
          </div>
          ${meta.eventMessage ? `<p class="muted-copy">${meta.eventMessage}</p>` : ""}
        </section>
      `;
    }

    if (meta.phase === "shop" && meta.currentShop) {
      return `
        <section class="hud-card hud-shop">
          <span class="eyebrow">Shop</span>
          <h2>${meta.currentShop.title}</h2>
          <p>${meta.currentShop.description}</p>
          <div class="reward-list">
            ${meta.currentShop.offers
              .map(
                (offer, index) => `
                <button data-shop-offer="${offer.id}">
                  <strong>${index + 1}. ${offer.label} - ${offer.cost}g</strong>
                  <span>${offer.description}</span>
                </button>
              `,
              )
              .join("")}
            <button data-shop-offer="skip">
              <strong>Skip</strong>
              <span>Keep your gold for later.</span>
            </button>
          </div>
          ${meta.eventMessage ? `<p class="muted-copy">${meta.eventMessage}</p>` : ""}
        </section>
      `;
    }

    return `
      <section class="hud-card hud-map-panel">
        <span class="eyebrow">Route</span>
        <h2>Choose the next node</h2>
        <p>${meta.availableNodes.length > 0 ? "Pick one of the highlighted branches to continue the run." : "The route is currently locked."}</p>
        ${meta.eventMessage ? `<p class="muted-copy">${meta.eventMessage}</p>` : ""}
      </section>
    `;
  }

  private renderButton(
    actionId: SelectionMode,
    label: string,
    shortcut: string,
    selectionMode: SelectionMode,
    isPlayerTurn: boolean,
    isAvailable: boolean,
  ): string {
    const activeClass = selectionMode === actionId ? "is-selected" : "";
    const disabled = !isPlayerTurn || !isAvailable ? "disabled" : "";
    return `<button data-action="${actionId}" class="${activeClass}" ${disabled}>${label} <span>${shortcut}</span></button>`;
  }

  private renderAbilityButton(
    abilityId: "slash" | "shield-bash" | "whirlwind" | "guard",
    shortcut: string,
    selectionMode: SelectionMode,
    isPlayerTurn: boolean,
    player: UnitRuntimeState | undefined,
    playerCooldowns: Record<string, number>,
  ): string {
    const activeClass = selectionMode === abilityId ? "is-selected" : "";
    const ability = abilityDefinitions[abilityId];
    const cooldown = playerCooldowns[abilityId] ?? 0;
    const actionReady =
      ability.actionCost === "main" ? Boolean(player?.turn.mainAvailable) : Boolean(player?.turn.bonusAvailable);
    const disabled = !isPlayerTurn || cooldown > 0 || !actionReady ? "disabled" : "";
    const cooldownLabel = cooldown > 0 ? `CD ${cooldown}` : shortcut;
    return `<button data-action="${abilityId}" class="${activeClass}" ${disabled}>${ability.name} <span>${cooldownLabel}</span></button>`;
  }

  private renderActionHelp(selectionMode: SelectionMode, player: UnitRuntimeState | undefined): string {
    if (!player) {
      return "<p>Warrior unavailable.</p>";
    }

    if (!selectionMode || selectionMode === "move") {
      return `<p>Select a green tile to move. Current move budget: <strong>${player.turn.movementRemaining}</strong>.</p>`;
    }

    const ability = abilityDefinitions[selectionMode];
    if (!ability) {
      return "<p>Select an action.</p>";
    }

    return `<p><strong>${ability.name}</strong>: ${ability.description}</p>`;
  }

  private getHeaderText(meta: HudMeta): string {
    if (meta.phase === "node-map") {
      return "Route selection now drives the run. Choose a branch, then resolve combat, event or shop before moving on.";
    }

    if (meta.phase === "event") {
      return "Events apply immediate run changes without opening a new heavy system.";
    }

    if (meta.phase === "shop") {
      return "Gold now matters. Spend it for short-term survivability or scaling.";
    }

    if (meta.phase === "reward") {
      return "Combat wins still grant 1 of 3 upgrades before the route continues.";
    }

    if (meta.phase === "run-complete") {
      return "The run now has a beginning, branching middle and final boss resolution.";
    }

    return "Use mouse or hotkeys: M move, 1 slash, 2 bash, 3 whirlwind, G guard, E end turn.";
  }

  private wireInteractions(): void {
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
  }
}
