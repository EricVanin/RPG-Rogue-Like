export type UpgradeDefinition = {
  id: string;
  name: string;
  description: string;
  modifiers: {
    maxHp?: number;
    heal?: number;
    attack?: number;
    defense?: number;
    movement?: number;
    abilityPower?: Record<string, number>;
  };
};

export const upgradeDefinitions: UpgradeDefinition[] = [
  {
    id: "vitality-surge",
    name: "Vitality Surge",
    description: "+4 HP max and heal 4.",
    modifiers: {
      maxHp: 4,
      heal: 4,
    },
  },
  {
    id: "heavy-blade",
    name: "Heavy Blade",
    description: "+2 Attack for all strikes.",
    modifiers: {
      attack: 2,
    },
  },
  {
    id: "iron-guard",
    name: "Iron Guard",
    description: "Guard grants +2 extra shield.",
    modifiers: {
      abilityPower: {
        guard: 2,
      },
    },
  },
  {
    id: "sweeping-edge",
    name: "Sweeping Edge",
    description: "Whirlwind deals +2 damage.",
    modifiers: {
      abilityPower: {
        whirlwind: 2,
      },
    },
  },
  {
    id: "march-discipline",
    name: "March Discipline",
    description: "+1 Movement.",
    modifiers: {
      movement: 1,
    },
  },
  {
    id: "plate-training",
    name: "Plate Training",
    description: "+1 Defense.",
    modifiers: {
      defense: 1,
    },
  },
];
