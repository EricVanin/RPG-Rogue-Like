import { tileKey, type GridPosition } from "../../shared/utils/grid";
import { upgradeDefinitions, type UpgradeDefinition } from "../content/upgrades";
import { unitDefinitions } from "../content/units";
import { eventDefinitions, encounterDefinitions, runNodes, shopDefinitions, type EventDefinition, type ShopDefinition } from "../run/runContent";
import { performEnemyTurn } from "../simulation/ai";
import {
  createCombatState,
  createEmptyCombatState,
  endCurrentTurn,
  getActiveUnit,
  getReachableTilesForUnit,
  getTargetableTilesForAbility,
  getUnitAtTile,
  getUnitById,
  moveActiveUnit,
  useAbility,
} from "../simulation/combat";
import type {
  CombatActionId,
  CombatState,
  RunNodeDefinition,
  RunState,
  Team,
  UnitRuntimeState,
} from "../simulation/types";

export type SelectionMode = CombatActionId | null;
export type HighlightState = "active" | "move" | "target";
export type HighlightMap = Map<string, HighlightState>;
export type EncounterPhase = "node-map" | "combat" | "reward" | "event" | "shop" | "run-complete";
export type RunOutcome = "victory" | "defeat" | null;
export type DebugOverlayId = "grid" | "reach" | "turn" | "run";

export type DebugOverlayState = Record<DebugOverlayId, boolean>;

export type DebugTurnEntry = {
  unitId: string;
  name: string;
  team: Team;
  hp: number;
  maxHp: number;
  isActive: boolean;
  statuses: string[];
};

export type DebugState = {
  toggles: DebugOverlayState;
  selectionMode: SelectionMode;
  phase: EncounterPhase;
  encounterId: string | null;
  arenaId: string | null;
  currentNodeId: string;
  currentNodeLabel: string;
  highlightCounts: Record<HighlightState, number>;
  turnOrder: DebugTurnEntry[];
  runSummary: {
    status: RunState["status"];
    gold: number;
    warriorHp: number;
    warriorMaxHp: number;
    completedNodes: number;
    pathLength: number;
    outcomeReason: string | null;
  };
};

type Listener = () => void;

type EffectBundle = {
  gold?: number;
  heal?: number;
  attack?: number;
  defense?: number;
  movement?: number;
};

const AI_STEP_DELAY_MS = 450;

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => globalThis.setTimeout(resolve, ms));
}

function createWarriorSnapshot(): UnitRuntimeState {
  const warrior = unitDefinitions.warrior;
  return {
    id: "warrior-run",
    definitionId: warrior.id,
    name: warrior.name,
    role: warrior.role,
    team: warrior.team as Team,
    tile: { x: 0, y: 0 },
    stats: { ...warrior.stats },
    hp: warrior.stats.hp,
    shield: 0,
    cooldowns: Object.fromEntries(warrior.abilities.map((abilityId) => [abilityId, 0])),
    cooldownModifiers: Object.fromEntries(warrior.abilities.map((abilityId) => [abilityId, 0])),
    abilityPower: Object.fromEntries(warrior.abilities.map((abilityId) => [abilityId, 0])),
    passives: [],
    statuses: {
      stunTurns: 0,
      slowTurns: 0,
      bleedTurns: 0,
      shieldDuration: 0,
    },
    combatFlags: {
      movedThisTurn: false,
      heavyStepArmed: false,
      lastWallTriggered: false,
    },
    turn: {
      mainAvailable: true,
      bonusAvailable: true,
      movementRemaining: warrior.stats.movement,
    },
    alive: true,
  };
}

function createInitialRunState(): RunState {
  return {
    seed: "static-mvp-seed",
    currentNodeId: "start",
    completedNodeIds: ["start"],
    warrior: createWarriorSnapshot(),
    upgrades: [],
    gold: 10,
    status: "in_progress",
    nodePath: ["start"],
    outcomeReason: null,
  };
}

function getDeterministicOffset(seed: string, modulo: number): number {
  return Math.abs(seed.split("").reduce((sum, character) => sum + character.charCodeAt(0), 0)) % Math.max(modulo, 1);
}

export function getRewardChoices(acquiredUpgradeIds: string[], nodeId: string): UpgradeDefinition[] {
  const pool = upgradeDefinitions.filter((upgrade) => !acquiredUpgradeIds.includes(upgrade.id));

  if (pool.length <= 3) {
    return pool;
  }

  const categoryOrder = ["attribute", "skill", "passive"] as const;
  const chosenIds = new Set<string>();
  const choices: UpgradeDefinition[] = [];

  for (const category of categoryOrder) {
    const categoryPool = pool.filter((upgrade) => upgrade.category === category);

    if (categoryPool.length === 0) {
      continue;
    }

    const index = getDeterministicOffset(`${nodeId}-${category}`, categoryPool.length);
    const choice = categoryPool[index];
    if (!chosenIds.has(choice.id)) {
      chosenIds.add(choice.id);
      choices.push(choice);
    }
  }

  if (choices.length < 3) {
    const remaining = pool.filter((upgrade) => !chosenIds.has(upgrade.id));
    const offset = getDeterministicOffset(nodeId, remaining.length);
    for (const upgrade of [...remaining.slice(offset), ...remaining.slice(0, offset)]) {
      if (choices.length >= 3) {
        break;
      }
      choices.push(upgrade);
    }
  }

  return choices.slice(0, 3);
}

function createDefaultDebugOverlayState(): DebugOverlayState {
  return {
    grid: false,
    reach: false,
    turn: false,
    run: false,
  };
}

function getUnitStatusList(unit: UnitRuntimeState): string[] {
  const statuses: string[] = [];

  if (unit.shield > 0) {
    statuses.push(`shield:${unit.shield}`);
  }

  if (unit.statuses.stunTurns > 0) {
    statuses.push(`stun:${unit.statuses.stunTurns}`);
  }

  if (unit.statuses.slowTurns > 0) {
    statuses.push(`slow:${unit.statuses.slowTurns}`);
  }

  if (unit.statuses.bleedTurns > 0) {
    statuses.push(`bleed:${unit.statuses.bleedTurns}`);
  }

  return statuses;
}

export class CombatController {
  private combatState: CombatState = createEmptyCombatState();

  private listeners = new Set<Listener>();

  private selectionMode: SelectionMode = null;

  private aiBusy = false;

  private phase: EncounterPhase = "node-map";

  private rewardChoices: UpgradeDefinition[] = [];

  private runState: RunState = createInitialRunState();

  private runOutcome: RunOutcome = null;

  private currentNodeId: string = "start";

  private eventMessage: string | null = null;

  private debugOverlays: DebugOverlayState = createDefaultDebugOverlayState();

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  getState(): CombatState {
    return this.combatState;
  }

  getRunState(): RunState {
    return this.runState;
  }

  getSelectionMode(): SelectionMode {
    return this.selectionMode;
  }

  isAiBusy(): boolean {
    return this.aiBusy;
  }

  getPhase(): EncounterPhase {
    return this.phase;
  }

  getRewardChoices(): UpgradeDefinition[] {
    return this.rewardChoices;
  }

  getRunOutcome(): RunOutcome {
    return this.runOutcome;
  }

  getCurrentNode(): RunNodeDefinition | undefined {
    return runNodes.find((node) => node.id === this.currentNodeId);
  }

  getMapNodes(): RunNodeDefinition[] {
    return runNodes;
  }

  getAvailableNodes(): RunNodeDefinition[] {
    const currentNode = this.getCurrentNode();
    if (!currentNode) {
      return [];
    }

    return currentNode.nextNodeIds
      .filter((nodeId) => !this.runState.completedNodeIds.includes(nodeId))
      .map((nodeId) => runNodes.find((node) => node.id === nodeId))
      .filter((node): node is RunNodeDefinition => Boolean(node));
  }

  getCurrentEvent(): EventDefinition | undefined {
    const eventId = this.getCurrentNode()?.eventId;
    return eventId ? eventDefinitions[eventId] : undefined;
  }

  getCurrentShop(): ShopDefinition | undefined {
    const shopId = this.getCurrentNode()?.shopId;
    return shopId ? shopDefinitions[shopId] : undefined;
  }

  getEventMessage(): string | null {
    return this.eventMessage;
  }

  getDebugState(): DebugState {
    const currentNode = this.getCurrentNode();
    const highlights = this.getHighlightedTiles();
    const highlightCounts: Record<HighlightState, number> = {
      active: 0,
      move: 0,
      target: 0,
    };

    for (const state of highlights.values()) {
      highlightCounts[state] += 1;
    }

    return {
      toggles: { ...this.debugOverlays },
      selectionMode: this.selectionMode,
      phase: this.phase,
      encounterId: this.combatState.combatId === "empty" ? null : this.combatState.combatId,
      arenaId: this.combatState.combatId === "empty" ? null : this.combatState.arenaId,
      currentNodeId: this.currentNodeId,
      currentNodeLabel: currentNode?.label ?? "Camp",
      highlightCounts,
      turnOrder: this.combatState.turnOrder
        .map((unitId) => getUnitById(this.combatState, unitId))
        .filter((unit): unit is UnitRuntimeState => Boolean(unit && unit.alive))
        .map((unit) => ({
          unitId: unit.id,
          name: unit.name,
          team: unit.team,
          hp: unit.hp,
          maxHp: unit.stats.hp,
          isActive: unit.id === this.combatState.currentUnitId,
          statuses: getUnitStatusList(unit),
        })),
      runSummary: {
        status: this.runState.status,
        gold: this.runState.gold,
        warriorHp: this.runState.warrior.hp,
        warriorMaxHp: this.runState.warrior.stats.hp,
        completedNodes: this.runState.completedNodeIds.length,
        pathLength: this.runState.nodePath.length,
        outcomeReason: this.runState.outcomeReason,
      },
    };
  }

  toggleDebugOverlay(overlayId: DebugOverlayId): void {
    this.debugOverlays[overlayId] = !this.debugOverlays[overlayId];
    this.emit();
  }

  getHighlightedTiles(): HighlightMap {
    const highlights: HighlightMap = new Map();
    const activeUnit = getActiveUnit(this.combatState);

    if (!activeUnit) {
      return highlights;
    }

    highlights.set(tileKey(activeUnit.tile), "active");

    if (this.phase !== "combat" || this.combatState.result !== "ongoing" || activeUnit.team !== "player" || this.aiBusy) {
      return highlights;
    }

    if (this.selectionMode === "move") {
      for (const [positionKey, distance] of getReachableTilesForUnit(this.combatState, activeUnit.id)) {
        if (distance > 0) {
          highlights.set(positionKey, "move");
        }
      }
    }

    if (this.selectionMode === "slash" || this.selectionMode === "shield-bash") {
      for (const position of getTargetableTilesForAbility(this.combatState, this.selectionMode)) {
        highlights.set(tileKey(position), "target");
      }
    }

    return highlights;
  }

  setSelectionMode(mode: SelectionMode): void {
    if (!this.isPlayerTurn()) {
      return;
    }

    const activeUnit = getActiveUnit(this.combatState);
    if (!activeUnit) {
      return;
    }

    if (mode === "guard" || mode === "whirlwind") {
      this.activateSelfAbility(mode);
      return;
    }

    if (mode === "move" && activeUnit.turn.movementRemaining <= 0) {
      return;
    }

    if (mode === "slash" || mode === "shield-bash") {
      if (!activeUnit.turn.mainAvailable || activeUnit.cooldowns[mode] > 0) {
        return;
      }

      if (getTargetableTilesForAbility(this.combatState, mode).length === 0) {
        return;
      }
    }

    this.selectionMode = mode;
    this.emit();
  }

  handleTileSelection(position: GridPosition): void {
    if (!this.isPlayerTurn()) {
      return;
    }

    let changed = false;

    if (this.selectionMode === "move") {
      changed = moveActiveUnit(this.combatState, position);
    } else if (this.selectionMode === "slash" || this.selectionMode === "shield-bash") {
      changed = useAbility(this.combatState, this.selectionMode, position);
    } else {
      const clickedUnit = getUnitAtTile(this.combatState, position);
      if (clickedUnit?.id === this.combatState.currentUnitId) {
        this.selectionMode = "move";
        this.emit();
      }
      return;
    }

    if (!changed) {
      return;
    }

    this.ensureDefaultSelection();
    this.emit();
    void this.progressTurnLoop();
  }

  endTurn(): void {
    if (!this.isPlayerTurn()) {
      return;
    }

    endCurrentTurn(this.combatState);
    this.selectionMode = null;
    this.emit();
    void this.progressTurnLoop();
  }

  chooseReward(upgradeId: string): void {
    if (this.phase !== "reward") {
      return;
    }

    const upgrade = this.rewardChoices.find((choice) => choice.id === upgradeId);
    if (!upgrade) {
      return;
    }

    this.applyUpgrade(upgrade);
    this.rewardChoices = [];
    this.finalizeCurrentNode();
    this.phase = "node-map";
    this.emit();
  }

  chooseNode(nodeId: string): void {
    if (this.phase !== "node-map") {
      return;
    }

    const node = this.getAvailableNodes().find((candidate) => candidate.id === nodeId);
    if (!node) {
      return;
    }

    this.currentNodeId = node.id;
    this.runState.currentNodeId = node.id;
    this.runState.nodePath.push(node.id);
    this.eventMessage = null;

    if (node.kind === "combat" || node.kind === "elite" || node.kind === "boss") {
      this.phase = "combat";
      this.combatState = this.createEncounterState(node.encounterId ?? "");
      this.ensureDefaultSelection();
      this.emit();
      void this.progressTurnLoop();
      return;
    }

    if (node.kind === "event") {
      this.phase = "event";
      this.emit();
      return;
    }

    if (node.kind === "shop") {
      this.phase = "shop";
      this.emit();
    }
  }

  chooseEventOption(choiceId: string): void {
    if (this.phase !== "event") {
      return;
    }

    const event = this.getCurrentEvent();
    const choice = event?.choices.find((candidate) => candidate.id === choiceId);

    if (!choice) {
      return;
    }

    this.applyBundle(choice.effect);
    this.eventMessage = choice.outcomeText;
    this.finalizeCurrentNode();
    this.phase = "node-map";
    this.emit();
  }

  chooseShopOffer(offerId: string | "skip"): void {
    if (this.phase !== "shop") {
      return;
    }

    if (offerId !== "skip") {
      const offer = this.getCurrentShop()?.offers.find((candidate) => candidate.id === offerId);
      if (!offer || this.runState.gold < offer.cost) {
        return;
      }

      this.runState.gold -= offer.cost;
      this.applyBundle(offer.effect);
      this.eventMessage = `The quartermaster secures ${offer.label.toLowerCase()} for the next leg of the run.`;
    } else {
      this.eventMessage = "The warrior saves coin and keeps moving.";
    }

    this.finalizeCurrentNode();
    this.phase = "node-map";
    this.emit();
  }

  resetCombat(): void {
    this.runState = createInitialRunState();
    this.combatState = createEmptyCombatState();
    this.selectionMode = null;
    this.aiBusy = false;
    this.phase = "node-map";
    this.rewardChoices = [];
    this.runOutcome = null;
    this.currentNodeId = "start";
    this.eventMessage = null;
    this.debugOverlays = createDefaultDebugOverlayState();
    this.emit();
  }

  handleKeyDown(event: KeyboardEvent): void {
    if (event.repeat || this.aiBusy) {
      return;
    }

    const key = event.key.toLowerCase();

    if (this.phase === "reward") {
      if (key === "1" || key === "2" || key === "3") {
        const choice = this.rewardChoices[Number(key) - 1];
        if (choice) {
          this.chooseReward(choice.id);
        }
      }
      return;
    }

    if (this.phase === "event") {
      if (key === "1" || key === "2") {
        const choice = this.getCurrentEvent()?.choices[Number(key) - 1];
        if (choice) {
          this.chooseEventOption(choice.id);
        }
      }
      return;
    }

    if (this.phase === "shop") {
      if (key === "1" || key === "2" || key === "3") {
        const offer = this.getCurrentShop()?.offers[Number(key) - 1];
        if (offer) {
          this.chooseShopOffer(offer.id);
        }
      } else if (key === "s") {
        this.chooseShopOffer("skip");
      }
      return;
    }

    if (this.phase === "node-map") {
      if (key === "1" || key === "2") {
        const node = this.getAvailableNodes()[Number(key) - 1];
        if (node) {
          this.chooseNode(node.id);
        }
      }
      return;
    }

    if (key === "m") {
      this.setSelectionMode("move");
    } else if (key === "1") {
      this.setSelectionMode("slash");
    } else if (key === "2") {
      this.setSelectionMode("shield-bash");
    } else if (key === "3") {
      this.setSelectionMode("whirlwind");
    } else if (key === "4" || key === "g") {
      this.setSelectionMode("guard");
    } else if (key === "e" || key === " ") {
      event.preventDefault();
      this.endTurn();
    } else if (key === "r" && this.phase === "run-complete") {
      this.resetCombat();
    }
  }

  private createEncounterState(encounterId: string): CombatState {
    const encounter = encounterDefinitions[encounterId];
    if (!encounter) {
      throw new Error(`Encounter not found: ${encounterId}`);
    }

    const state = createCombatState(encounter);
    const warrior = getUnitById(state, "warrior-1");

    if (!warrior) {
      throw new Error("Warrior runtime missing from encounter");
    }

    this.applyRunWarriorToCombat(warrior);
    state.eventLog.push({
      id: state.nextEventId,
      text: `${this.getCurrentNode()?.label ?? encounter.id} begins.`,
      emphasis: "info",
    });
    state.nextEventId += 1;

    return state;
  }

  private applyRunWarriorToCombat(warrior: UnitRuntimeState): void {
    warrior.stats.hp = this.runState.warrior.stats.hp;
    warrior.stats.attack = this.runState.warrior.stats.attack;
    warrior.stats.defense = this.runState.warrior.stats.defense;
    warrior.stats.movement = this.runState.warrior.stats.movement;
    warrior.stats.initiative = this.runState.warrior.stats.initiative;
    warrior.hp = Math.min(this.runState.warrior.hp, warrior.stats.hp);
    warrior.abilityPower = {
      ...warrior.abilityPower,
      ...this.runState.warrior.abilityPower,
    };
    warrior.cooldownModifiers = {
      ...warrior.cooldownModifiers,
      ...this.runState.warrior.cooldownModifiers,
    };
    warrior.passives = [...this.runState.warrior.passives];
    warrior.combatFlags.movedThisTurn = false;
    warrior.combatFlags.heavyStepArmed = false;
    warrior.combatFlags.lastWallTriggered = false;
    warrior.turn.movementRemaining = warrior.stats.movement;
  }

  private syncRunWarriorFromCombat(): void {
    const warrior = getUnitById(this.combatState, "warrior-1");

    if (!warrior) {
      return;
    }

    this.runState.warrior.stats = { ...warrior.stats };
    this.runState.warrior.hp = warrior.hp;
    this.runState.warrior.abilityPower = { ...warrior.abilityPower };
    this.runState.warrior.cooldownModifiers = { ...warrior.cooldownModifiers };
    this.runState.warrior.passives = [...warrior.passives];
    this.runState.warrior.alive = warrior.alive;
  }

  private applyUpgrade(upgrade: UpgradeDefinition): void {
    const { modifiers } = upgrade;
    this.runState.upgrades.push(upgrade.id);

    if (modifiers.maxHp) {
      this.runState.warrior.stats.hp += modifiers.maxHp;
      this.runState.warrior.hp += modifiers.maxHp;
    }

    if (modifiers.attack) {
      this.runState.warrior.stats.attack += modifiers.attack;
    }

    if (modifiers.defense) {
      this.runState.warrior.stats.defense += modifiers.defense;
    }

    if (modifiers.movement) {
      this.runState.warrior.stats.movement += modifiers.movement;
    }

    if (modifiers.abilityPower) {
      for (const [abilityId, value] of Object.entries(modifiers.abilityPower)) {
        this.runState.warrior.abilityPower[abilityId] = (this.runState.warrior.abilityPower[abilityId] ?? 0) + value;
      }
    }

    if (modifiers.cooldownReduction) {
      for (const [abilityId, value] of Object.entries(modifiers.cooldownReduction)) {
        this.runState.warrior.cooldownModifiers[abilityId] =
          (this.runState.warrior.cooldownModifiers[abilityId] ?? 0) + value;
      }
    }

    if (modifiers.passiveIds) {
      for (const passiveId of modifiers.passiveIds) {
        if (!this.runState.warrior.passives.includes(passiveId)) {
          this.runState.warrior.passives.push(passiveId);
        }
      }
    }

    if (modifiers.heal) {
      this.runState.warrior.hp = Math.min(this.runState.warrior.stats.hp, this.runState.warrior.hp + modifiers.heal);
    }
  }

  private applyBundle(bundle: EffectBundle): void {
    if (bundle.gold) {
      this.runState.gold = Math.max(0, this.runState.gold + bundle.gold);
    }

    if (bundle.heal) {
      this.runState.warrior.hp = Math.max(
        1,
        Math.min(this.runState.warrior.stats.hp, this.runState.warrior.hp + bundle.heal),
      );
    }

    if (bundle.attack) {
      this.runState.warrior.stats.attack += bundle.attack;
    }

    if (bundle.defense) {
      this.runState.warrior.stats.defense += bundle.defense;
    }

    if (bundle.movement) {
      this.runState.warrior.stats.movement += bundle.movement;
    }
  }

  private activateSelfAbility(abilityId: "guard" | "whirlwind"): void {
    if (!this.isPlayerTurn()) {
      return;
    }

    const activeUnit = getActiveUnit(this.combatState);

    if (!activeUnit) {
      return;
    }

    const actionReady =
      abilityId === "guard"
        ? activeUnit.turn.bonusAvailable && activeUnit.cooldowns.guard === 0
        : activeUnit.turn.mainAvailable && activeUnit.cooldowns.whirlwind === 0;

    if (!actionReady) {
      return;
    }

    if (!useAbility(this.combatState, abilityId, activeUnit.tile)) {
      return;
    }

    this.ensureDefaultSelection();
    this.emit();
    void this.progressTurnLoop();
  }

  private isPlayerTurn(): boolean {
    const activeUnit = getActiveUnit(this.combatState);
    return Boolean(
      this.phase === "combat" &&
        activeUnit &&
        activeUnit.team === "player" &&
        this.combatState.result === "ongoing" &&
        !this.aiBusy,
    );
  }

  private ensureDefaultSelection(): void {
    const activeUnit = getActiveUnit(this.combatState);

    if (!activeUnit || activeUnit.team !== "player" || this.phase !== "combat" || this.combatState.result !== "ongoing") {
      this.selectionMode = null;
      return;
    }

    if (this.selectionMode === "slash" || this.selectionMode === "shield-bash") {
      if (getTargetableTilesForAbility(this.combatState, this.selectionMode).length > 0) {
        return;
      }
    }

    if (this.selectionMode === "move" && activeUnit.turn.movementRemaining > 0) {
      return;
    }

    if (activeUnit.turn.movementRemaining > 0) {
      this.selectionMode = "move";
      return;
    }

    this.selectionMode = null;
  }

  private awardGoldForCurrentNode(): void {
    const node = this.getCurrentNode();

    if (!node) {
      return;
    }

    if (node.kind === "combat") {
      this.runState.gold += 16;
    } else if (node.kind === "elite") {
      this.runState.gold += 24;
    }
  }

  private finalizeCurrentNode(): void {
    if (!this.runState.completedNodeIds.includes(this.currentNodeId)) {
      this.runState.completedNodeIds.push(this.currentNodeId);
    }
  }

  private transitionFromCombatOutcome(): boolean {
    if (this.phase !== "combat" || this.combatState.result === "ongoing") {
      return false;
    }

    this.syncRunWarriorFromCombat();
    this.finalizeCurrentNode();

    if (this.combatState.result === "defeat") {
      this.runOutcome = "defeat";
      this.runState.status = "defeat";
      this.runState.outcomeReason = `Defeated at ${this.getCurrentNode()?.label ?? "unknown node"}.`;
      this.phase = "run-complete";
      this.selectionMode = null;
      this.emit();
      return true;
    }

    this.awardGoldForCurrentNode();
    const currentNode = this.getCurrentNode();

    if (currentNode?.kind === "boss") {
      this.runOutcome = "victory";
      this.runState.status = "victory";
      this.runState.outcomeReason = `Victory over ${currentNode.label}.`;
      this.phase = "run-complete";
      this.selectionMode = null;
      this.emit();
      return true;
    }

    this.rewardChoices = getRewardChoices(this.runState.upgrades, this.currentNodeId);
    this.phase = "reward";
    this.selectionMode = null;
    this.emit();
    return true;
  }

  private async progressTurnLoop(): Promise<void> {
    if (this.transitionFromCombatOutcome()) {
      return;
    }

    let activeUnit = getActiveUnit(this.combatState);

    if (!activeUnit || activeUnit.team === "player") {
      return;
    }

    this.aiBusy = true;
    this.emit();

    while (this.combatState.result === "ongoing" && this.phase === "combat") {
      activeUnit = getActiveUnit(this.combatState);

      if (!activeUnit || activeUnit.team !== "enemy") {
        break;
      }

      await delay(AI_STEP_DELAY_MS);
      performEnemyTurn(this.combatState);
      this.emit();

      if (this.transitionFromCombatOutcome()) {
        this.aiBusy = false;
        return;
      }
    }

    this.aiBusy = false;
    this.ensureDefaultSelection();
    this.emit();
  }

  private emit(): void {
    for (const listener of this.listeners) {
      listener();
    }
  }
}
