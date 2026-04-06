import type { EncounterDefinition, RunNodeDefinition } from "../simulation/types";

export type EventChoiceDefinition = {
  id: string;
  label: string;
  description: string;
  outcomeText: string;
  effect: {
    gold?: number;
    heal?: number;
    attack?: number;
    defense?: number;
    movement?: number;
  };
};

export type EventDefinition = {
  id: string;
  title: string;
  description: string;
  choices: EventChoiceDefinition[];
};

export type ShopOfferDefinition = {
  id: string;
  label: string;
  description: string;
  cost: number;
  effect: {
    heal?: number;
    attack?: number;
    defense?: number;
    movement?: number;
  };
};

export type ShopDefinition = {
  id: string;
  title: string;
  description: string;
  offers: ShopOfferDefinition[];
};

export const runNodes: RunNodeDefinition[] = [
  {
    id: "start",
    label: "Camp",
    kind: "start",
    nextNodeIds: ["combat-gate", "event-shrine"],
    position: { column: 0, row: 1 },
  },
  {
    id: "combat-gate",
    label: "Gate Clash",
    kind: "combat",
    encounterId: "gate-clash",
    nextNodeIds: ["shop-camp"],
    position: { column: 1, row: 0 },
  },
  {
    id: "event-shrine",
    label: "Blood Shrine",
    kind: "event",
    eventId: "blood-shrine",
    nextNodeIds: ["combat-crypt"],
    position: { column: 1, row: 2 },
  },
  {
    id: "shop-camp",
    label: "Quartermaster",
    kind: "shop",
    shopId: "quartermaster",
    nextNodeIds: ["combat-crypt"],
    position: { column: 2, row: 0 },
  },
  {
    id: "combat-crypt",
    label: "Crypt Crossfire",
    kind: "combat",
    encounterId: "crypt-crossfire",
    nextNodeIds: ["event-banner", "elite-bridge"],
    position: { column: 3, row: 1 },
  },
  {
    id: "event-banner",
    label: "Rally Banner",
    kind: "event",
    eventId: "rally-banner",
    nextNodeIds: ["boss-keep"],
    position: { column: 4, row: 0 },
  },
  {
    id: "elite-bridge",
    label: "Bridge Warden",
    kind: "elite",
    encounterId: "bridge-warden",
    nextNodeIds: ["boss-keep"],
    position: { column: 4, row: 2 },
  },
  {
    id: "boss-keep",
    label: "Fallen Captain",
    kind: "boss",
    encounterId: "fallen-captain-keep",
    nextNodeIds: [],
    position: { column: 5, row: 1 },
  },
];

export const encounterDefinitions: Record<string, EncounterDefinition> = {
  "gate-clash": {
    id: "gate-clash",
    arenaId: "stone-arena",
    rewardType: "upgrade",
    units: [
      { unitDefinitionId: "warrior", runtimeId: "warrior-1", tile: { x: 1, y: 4 } },
      { unitDefinitionId: "raider", runtimeId: "raider-1", tile: { x: 6, y: 3 } },
      { unitDefinitionId: "raider", runtimeId: "raider-2", tile: { x: 6, y: 5 } },
    ],
  },
  "crypt-crossfire": {
    id: "crypt-crossfire",
    arenaId: "stone-arena",
    rewardType: "upgrade",
    units: [
      { unitDefinitionId: "warrior", runtimeId: "warrior-1", tile: { x: 1, y: 4 } },
      { unitDefinitionId: "raider", runtimeId: "raider-1", tile: { x: 5, y: 4 } },
      { unitDefinitionId: "cult-archer", runtimeId: "cult-archer-1", tile: { x: 7, y: 2 } },
      { unitDefinitionId: "bone-acolyte", runtimeId: "bone-acolyte-1", tile: { x: 7, y: 6 } },
    ],
  },
  "bridge-warden": {
    id: "bridge-warden",
    arenaId: "stone-arena",
    rewardType: "upgrade",
    units: [
      { unitDefinitionId: "warrior", runtimeId: "warrior-1", tile: { x: 1, y: 4 } },
      { unitDefinitionId: "iron-warden", runtimeId: "iron-warden-1", tile: { x: 6, y: 4 } },
      { unitDefinitionId: "cult-archer", runtimeId: "cult-archer-1", tile: { x: 7, y: 2 } },
    ],
  },
  "fallen-captain-keep": {
    id: "fallen-captain-keep",
    arenaId: "stone-arena",
    rewardType: "boss",
    units: [
      { unitDefinitionId: "warrior", runtimeId: "warrior-1", tile: { x: 1, y: 4 } },
      { unitDefinitionId: "fallen-captain", runtimeId: "fallen-captain-1", tile: { x: 6, y: 4 } },
      { unitDefinitionId: "bone-acolyte", runtimeId: "bone-acolyte-1", tile: { x: 7, y: 2 } },
    ],
  },
};

export const eventDefinitions: Record<string, EventDefinition> = {
  "blood-shrine": {
    id: "blood-shrine",
    title: "Blood Shrine",
    description: "A cracked shrine offers power at a measured cost.",
    choices: [
      {
        id: "blood-oath",
        label: "Blood Oath",
        description: "Lose 5 HP and gain +2 attack for the rest of the run.",
        outcomeText: "The shrine cuts deep, but the warrior leaves stronger.",
        effect: { heal: -5, attack: 2 },
      },
      {
        id: "gather-coins",
        label: "Pillage the shrine",
        description: "Gain 20 gold and keep moving.",
        outcomeText: "Coins and fragments rattle into your pouch.",
        effect: { gold: 20 },
      },
    ],
  },
  "rally-banner": {
    id: "rally-banner",
    title: "Rally Banner",
    description: "An old war banner still carries the promise of discipline.",
    choices: [
      {
        id: "steady-march",
        label: "March under it",
        description: "Gain +1 movement and heal 4 HP.",
        outcomeText: "The warrior's pace steadies for the final push.",
        effect: { movement: 1, heal: 4 },
      },
      {
        id: "salvage-trim",
        label: "Strip the fittings",
        description: "Gain 15 gold and +1 defense.",
        outcomeText: "You carry away plates and buckles from the fallen standard.",
        effect: { gold: 15, defense: 1 },
      },
    ],
  },
};

export const shopDefinitions: Record<string, ShopDefinition> = {
  quartermaster: {
    id: "quartermaster",
    title: "Quartermaster",
    description: "A wary merchant offers a few practical supplies.",
    offers: [
      {
        id: "field-rations",
        label: "Field Rations",
        description: "Restore 8 HP.",
        cost: 15,
        effect: { heal: 8 },
      },
      {
        id: "whetstone-kit",
        label: "Whetstone Kit",
        description: "Gain +1 attack.",
        cost: 20,
        effect: { attack: 1 },
      },
      {
        id: "shield-straps",
        label: "Shield Straps",
        description: "Gain +1 defense.",
        cost: 20,
        effect: { defense: 1 },
      },
    ],
  },
};
