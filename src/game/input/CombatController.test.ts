import { describe, expect, it } from "vitest";
import { CombatController } from "./CombatController";

describe("run controller", () => {
  it("starts on the node map with two route options", () => {
    const controller = new CombatController();

    expect(controller.getPhase()).toBe("node-map");
    expect(controller.getAvailableNodes().map((node) => node.id)).toEqual(["combat-gate", "event-shrine"]);
  });

  it("resolves an event node and returns to the map", () => {
    const controller = new CombatController();

    controller.chooseNode("event-shrine");
    expect(controller.getPhase()).toBe("event");

    controller.chooseEventOption("blood-oath");

    expect(controller.getPhase()).toBe("node-map");
    expect(controller.getRunState().completedNodeIds).toContain("event-shrine");
    expect(controller.getRunState().warrior.stats.attack).toBeGreaterThan(8);
  });

  it("opens the shop after the gate path and allows buying an offer", () => {
    const controller = new CombatController();
    const internals = controller as unknown as {
      currentNodeId: string;
      phase: string;
      runState: { currentNodeId: string; completedNodeIds: string[]; gold: number };
    };

    internals.currentNodeId = "combat-gate";
    internals.phase = "node-map";
    internals.runState.currentNodeId = "combat-gate";
    internals.runState.completedNodeIds.push("combat-gate");
    controller.chooseNode("shop-camp");

    expect(controller.getPhase()).toBe("shop");

    controller.chooseShopOffer("field-rations");

    expect(controller.getPhase()).toBe("node-map");
    expect(controller.getRunState().gold).toBeLessThan(25);
  });
});
