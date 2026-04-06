import "./style.css";
import { CombatController } from "./game/input/CombatController";
import { createCombatRenderState } from "./render/adapters/combatToRenderState";
import { ThreeArenaView } from "./render/app/ThreeArenaView";
import { DebugOverlayView } from "./ui/debug/DebugOverlayView";
import { HudView } from "./ui/hud/HudView";
import { TacticalOverlayView } from "./ui/hud/TacticalOverlayView";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("App root not found");
}

app.innerHTML = `
  <main class="app-shell">
    <section class="viewport-panel">
      <div class="viewport-canvas"></div>
      <div class="viewport-tactical"></div>
      <div class="viewport-debug"></div>
      <aside class="hud-panel"></aside>
    </section>
  </main>
`;

const canvasContainer = app.querySelector<HTMLElement>(".viewport-canvas");
const tacticalContainer = app.querySelector<HTMLElement>(".viewport-tactical");
const debugContainer = app.querySelector<HTMLElement>(".viewport-debug");
const hudContainer = app.querySelector<HTMLElement>(".hud-panel");

if (!canvasContainer || !tacticalContainer || !debugContainer || !hudContainer) {
  throw new Error("App containers not found");
}

const controller = new CombatController();
const arenaView = new ThreeArenaView(canvasContainer, (position) => controller.handleTileSelection(position));
const tacticalView = new TacticalOverlayView(tacticalContainer, (position, worldY) =>
  arenaView.projectGridPosition(position, worldY),
);
const debugView = new DebugOverlayView(debugContainer, (position, worldY) => arenaView.projectGridPosition(position, worldY));
const hudView = new HudView(hudContainer, {
  onSelectMode: (mode) => controller.setSelectionMode(mode),
  onEndTurn: () => controller.endTurn(),
  onReset: () => controller.resetCombat(),
  onChooseReward: (upgradeId) => controller.chooseReward(upgradeId),
  onChooseNode: (nodeId) => controller.chooseNode(nodeId),
  onChooseEvent: (choiceId) => controller.chooseEventOption(choiceId),
  onChooseShop: (offerId) => controller.chooseShopOffer(offerId),
  onToggleDebugOverlay: (overlayId) => controller.toggleDebugOverlay(overlayId),
});

function render(): void {
  const state = controller.getState();
  const selectionMode = controller.getSelectionMode();
  const renderState = createCombatRenderState(state, controller.getHighlightedTiles());
  const debugState = controller.getDebugState();

  arenaView.update(renderState);
  tacticalView.update(renderState);
  debugView.update(renderState, debugState);
  hudView.update(state, selectionMode, {
    aiBusy: controller.isAiBusy(),
    phase: controller.getPhase(),
    rewardChoices: controller.getRewardChoices(),
    runOutcome: controller.getRunOutcome(),
    runState: controller.getRunState(),
    mapNodes: controller.getMapNodes(),
    availableNodes: controller.getAvailableNodes(),
    currentNode: controller.getCurrentNode(),
    currentEvent: controller.getCurrentEvent(),
    currentShop: controller.getCurrentShop(),
    eventMessage: controller.getEventMessage(),
    debugState,
    showDebugTools: import.meta.env.DEV,
  });
}

controller.subscribe(render);
window.addEventListener("keydown", (event) => controller.handleKeyDown(event));
window.addEventListener("beforeunload", () => arenaView.dispose());

render();
