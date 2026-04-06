import "./style.css";
import { CombatController } from "./game/input/CombatController";
import { createCombatRenderState } from "./render/adapters/combatToRenderState";
import { ThreeArenaView } from "./render/app/ThreeArenaView";
import { HudView } from "./ui/hud/HudView";

const app = document.querySelector<HTMLDivElement>("#app");

if (!app) {
  throw new Error("App root not found");
}

app.innerHTML = `
  <main class="app-shell">
    <section class="viewport-panel">
      <div class="viewport-canvas"></div>
    </section>
    <aside class="hud-panel"></aside>
  </main>
`;

const canvasContainer = app.querySelector<HTMLElement>(".viewport-canvas");
const hudContainer = app.querySelector<HTMLElement>(".hud-panel");

if (!canvasContainer || !hudContainer) {
  throw new Error("App containers not found");
}

const controller = new CombatController();
const arenaView = new ThreeArenaView(canvasContainer, (position) => controller.handleTileSelection(position));
const hudView = new HudView(hudContainer, {
  onSelectMode: (mode) => controller.setSelectionMode(mode),
  onEndTurn: () => controller.endTurn(),
  onReset: () => controller.resetCombat(),
  onChooseReward: (upgradeId) => controller.chooseReward(upgradeId),
  onChooseNode: (nodeId) => controller.chooseNode(nodeId),
  onChooseEvent: (choiceId) => controller.chooseEventOption(choiceId),
  onChooseShop: (offerId) => controller.chooseShopOffer(offerId),
});

function render(): void {
  const state = controller.getState();
  const selectionMode = controller.getSelectionMode();
  arenaView.update(createCombatRenderState(state, controller.getHighlightedTiles()));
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
  });
}

controller.subscribe(render);
window.addEventListener("keydown", (event) => controller.handleKeyDown(event));
window.addEventListener("beforeunload", () => arenaView.dispose());

render();
