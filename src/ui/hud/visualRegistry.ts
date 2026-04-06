import type { CombatActionId, NodeKind } from "../../game/simulation/types";

export type ActionVisualId = CombatActionId | "end-turn";

export type UnitVisualDefinition = {
  id: string;
  title: string;
  subtitle: string;
  accent: string;
  accentSoft: string;
  frame: string;
  portraitUrl: string;
};

export type ActionVisualDefinition = {
  id: ActionVisualId;
  label: string;
  shortLabel: string;
  shortDescription: string;
  accent: string;
  accentSoft: string;
  iconUrl: string;
};

export type NodeVisualDefinition = {
  label: string;
  summary: string;
  accent: string;
  accentSoft: string;
};

function toDataUri(svg: string): string {
  return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
}

function createPortraitSvg(background: [string, string], glow: string, shapes: string[]): string {
  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 184">
      <defs>
        <linearGradient id="bg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="${background[0]}"/>
          <stop offset="100%" stop-color="${background[1]}"/>
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="28%" r="62%">
          <stop offset="0%" stop-color="${glow}" stop-opacity="0.78"/>
          <stop offset="100%" stop-color="${glow}" stop-opacity="0"/>
        </radialGradient>
      </defs>
      <rect width="160" height="184" rx="28" fill="url(#bg)"/>
      <rect x="10" y="10" width="140" height="164" rx="22" fill="rgba(0,0,0,0.16)" stroke="rgba(255,244,224,0.08)"/>
      <circle cx="80" cy="54" r="48" fill="url(#glow)"/>
      ${shapes.join("")}
    </svg>
  `);
}

function createIconSvg(background: [string, string], accent: string, body: string): string {
  return toDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 84 84">
      <defs>
        <linearGradient id="bg" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stop-color="${background[0]}"/>
          <stop offset="100%" stop-color="${background[1]}"/>
        </linearGradient>
      </defs>
      <rect width="84" height="84" rx="22" fill="url(#bg)"/>
      <rect x="6" y="6" width="72" height="72" rx="18" fill="rgba(0,0,0,0.14)" stroke="rgba(255,243,224,0.12)"/>
      <g fill="none" stroke="${accent}" stroke-linecap="round" stroke-linejoin="round" stroke-width="4">
        ${body}
      </g>
    </svg>
  `);
}

const fallbackPortrait = createPortraitSvg(
  ["#47322d", "#231716"],
  "#e5b177",
  [
    `<path d="M52 142c7-22 18-34 28-39 10 5 21 17 28 39" fill="#8f6957" opacity="0.82"/>`,
    `<circle cx="80" cy="86" r="23" fill="#dbc6b8"/>`,
    `<path d="M55 83c4-26 16-40 25-40 13 0 24 15 25 40-11-8-17-10-25-10s-14 2-25 10Z" fill="#3b2c2a"/>`,
  ],
);

export const unitVisuals: Record<string, UnitVisualDefinition> = {
  warrior: {
    id: "warrior",
    title: "Vanguard Knight",
    subtitle: "Player Frontline",
    accent: "#d6a25f",
    accentSoft: "#6f4b2d",
    frame: "#f2d6aa",
    portraitUrl: createPortraitSvg(
      ["#5c4638", "#241917"],
      "#e8b777",
      [
        `<path d="M42 148c8-27 23-42 38-48 15 6 30 21 38 48" fill="#6a4330"/>`,
        `<path d="M60 72c1-22 9-36 20-43 11 7 19 21 20 43l-9 14H69Z" fill="#c6c5ca"/>`,
        `<path d="M70 77h20v20H70Z" fill="#4e4e54"/>`,
        `<path d="M78 27h4v18h-4Z" fill="#d55343"/>`,
        `<path d="M67 23h26l-8 11H75Z" fill="#d55343"/>`,
        `<path d="M47 108l18-12 9 26-22 17Z" fill="#d39a52"/>`,
        `<path d="M102 100l9 8-14 30-8-7Z" fill="#8d7060"/>`,
      ],
    ),
  },
  raider: {
    id: "raider",
    title: "Ruin Raider",
    subtitle: "Melee Pressure",
    accent: "#d26d64",
    accentSoft: "#5b2528",
    frame: "#efc2bb",
    portraitUrl: createPortraitSvg(
      ["#5f2d2f", "#241215"],
      "#d57b70",
      [
        `<path d="M46 149c9-28 21-42 34-47 13 5 26 19 34 47" fill="#7e353b"/>`,
        `<circle cx="80" cy="90" r="20" fill="#b98572"/>`,
        `<path d="M52 91c4-37 18-54 28-54s24 17 28 54c-11-7-19-10-28-10s-17 3-28 10Z" fill="#4a1f24"/>`,
        `<path d="M109 103l11 10-19 27-8-7Z" fill="#867066"/>`,
        `<path d="M102 100l15 3-3 12-15-3Z" fill="#d2a574"/>`,
      ],
    ),
  },
  "cult-archer": {
    id: "cult-archer",
    title: "Cult Archer",
    subtitle: "Ranged Pressure",
    accent: "#79b08e",
    accentSoft: "#274333",
    frame: "#d1ebd7",
    portraitUrl: createPortraitSvg(
      ["#345641", "#18261f"],
      "#7fc19a",
      [
        `<path d="M45 149c9-27 22-42 35-46 13 4 26 19 35 46" fill="#244232"/>`,
        `<circle cx="80" cy="88" r="20" fill="#d9bf9b"/>`,
        `<path d="M52 90c5-38 18-54 28-54s23 16 28 54c-12-7-19-10-28-10s-16 3-28 10Z" fill="#1c3427"/>`,
        `<path d="M112 90c7 9 9 19 9 31" stroke="#b48a5d" stroke-width="4" fill="none"/>`,
        `<path d="M112 90c-7 9-9 19-9 31" stroke="#b48a5d" stroke-width="4" fill="none"/>`,
        `<path d="M105 104h21" stroke="#e0d9cb" stroke-width="3" fill="none"/>`,
      ],
    ),
  },
  "bone-acolyte": {
    id: "bone-acolyte",
    title: "Bone Acolyte",
    subtitle: "Hex Caster",
    accent: "#7d8dd8",
    accentSoft: "#2e315a",
    frame: "#d8defd",
    portraitUrl: createPortraitSvg(
      ["#433b61", "#1b1728"],
      "#97a7ff",
      [
        `<path d="M43 149c9-31 23-44 37-48 14 4 28 17 37 48" fill="#4f456e"/>`,
        `<path d="M65 75c4-11 10-17 15-17s11 6 15 17v20H65Z" fill="#d8d4e6"/>`,
        `<path d="M60 82c3-24 12-38 20-38s17 14 20 38c-8-6-14-8-20-8s-12 2-20 8Z" fill="#2c2544"/>`,
        `<circle cx="114" cy="105" r="9" fill="#7eabff"/>`,
        `<circle cx="114" cy="105" r="14" fill="rgba(126,171,255,0.22)"/>`,
      ],
    ),
  },
  "iron-warden": {
    id: "iron-warden",
    title: "Iron Warden",
    subtitle: "Elite Bulwark",
    accent: "#d9bc88",
    accentSoft: "#4d4032",
    frame: "#f4dfb4",
    portraitUrl: createPortraitSvg(
      ["#5a5a63", "#212127"],
      "#c7a467",
      [
        `<path d="M35 150c8-31 24-46 45-50 21 4 37 19 45 50" fill="#696874"/>`,
        `<rect x="58" y="63" width="44" height="42" rx="8" fill="#a2a1a8"/>`,
        `<path d="M55 79c3-27 13-43 25-43s22 16 25 43c-8-7-16-10-25-10s-17 3-25 10Z" fill="#8d8c93"/>`,
        `<path d="M39 96h18v44H39Z" fill="#bd7d47"/>`,
        `<path d="M107 98l10 6-15 32-9-5Z" fill="#6a5851"/>`,
      ],
    ),
  },
  "fallen-captain": {
    id: "fallen-captain",
    title: "Fallen Captain",
    subtitle: "Boss Duelist",
    accent: "#d26e7d",
    accentSoft: "#4e2330",
    frame: "#f0d0d7",
    portraitUrl: createPortraitSvg(
      ["#5b3a47", "#22131b"],
      "#da8191",
      [
        `<path d="M37 150c8-31 23-46 43-50 20 4 35 19 43 50" fill="#7c3344"/>`,
        `<rect x="58" y="64" width="44" height="39" rx="8" fill="#9797a0"/>`,
        `<path d="M56 79c4-28 13-43 24-43s20 15 24 43c-7-6-15-9-24-9s-17 3-24 9Z" fill="#7f7e88"/>`,
        `<path d="M78 26h4v18h-4Z" fill="#b4344f"/>`,
        `<path d="M67 21h26l-8 11H75Z" fill="#b4344f"/>`,
        `<path d="M110 94l11 8-18 36-9-7Z" fill="#705a54"/>`,
        `<path d="M44 88l15 1v53H44Z" fill="#a7394c"/>`,
      ],
    ),
  },
};

export const actionVisuals: Record<ActionVisualId, ActionVisualDefinition> = {
  move: {
    id: "move",
    label: "Move",
    shortLabel: "Step",
    shortDescription: "Spend movement to claim space or line up the next strike.",
    accent: "#73c58f",
    accentSoft: "#244535",
    iconUrl: createIconSvg(
      ["#264734", "#13241c"],
      "#9be0b0",
      `<path d="M20 54 37 37"/><path d="M37 37h22"/><path d="M59 37 48 26"/><path d="M59 37 48 48"/><path d="M25 60c6-4 12-6 18-6"/>`,
    ),
  },
  slash: {
    id: "slash",
    label: "Slash",
    shortLabel: "Strike",
    shortDescription: "Fast melee hit for reliable damage against a nearby target.",
    accent: "#d58a6f",
    accentSoft: "#532925",
    iconUrl: createIconSvg(
      ["#4e2925", "#1f1211"],
      "#f0b094",
      `<path d="M22 60 56 24"/><path d="M48 24h12v12"/><path d="M27 55 38 66"/><path d="M18 66h18"/>`,
    ),
  },
  "shield-bash": {
    id: "shield-bash",
    label: "Shield Bash",
    shortLabel: "Bash",
    shortDescription: "Short-range control hit that trades damage for a clean stun window.",
    accent: "#c99a62",
    accentSoft: "#4d3420",
    iconUrl: createIconSvg(
      ["#463321", "#1d1510"],
      "#efc489",
      `<path d="M28 24h22l8 9v16c0 11-11 18-19 21-8-3-19-10-19-21V33Z"/><path d="M24 42h16"/><path d="M19 42h0"/>`,
    ),
  },
  whirlwind: {
    id: "whirlwind",
    label: "Whirlwind",
    shortLabel: "Sweep",
    shortDescription: "Spin through the cross around you and clip every adjacent enemy.",
    accent: "#7ca5de",
    accentSoft: "#273655",
    iconUrl: createIconSvg(
      ["#2d3d62", "#121826"],
      "#aec8ff",
      `<path d="M42 19c11 0 20 9 20 20"/><path d="M62 39c0 11-9 20-20 20"/><path d="M42 59c-11 0-20-9-20-20"/><path d="M22 39c0-11 9-20 20-20"/><path d="M42 14v14"/><path d="M70 39H56"/><path d="M42 70V56"/><path d="M14 39h14"/>`,
    ),
  },
  guard: {
    id: "guard",
    label: "Guard",
    shortLabel: "Brace",
    shortDescription: "Gain temporary shield so the next exchange lands on armor first.",
    accent: "#76b6d7",
    accentSoft: "#1f4254",
    iconUrl: createIconSvg(
      ["#244658", "#102029"],
      "#a8e1ff",
      `<path d="M42 18 57 23v16c0 15-10 24-15 27-5-3-15-12-15-27V23Z"/><path d="M42 26v28"/><path d="M31 38h22"/>`,
    ),
  },
  "end-turn": {
    id: "end-turn",
    label: "End Turn",
    shortLabel: "Pass",
    shortDescription: "Bank your position and hand initiative to the next unit in the ribbon.",
    accent: "#d7b374",
    accentSoft: "#493923",
    iconUrl: createIconSvg(
      ["#43361f", "#1a140c"],
      "#f4d59a",
      `<path d="M22 42h28"/><path d="M42 30l12 12-12 12"/><path d="M18 54c4 6 11 10 18 10"/>`,
    ),
  },
};

export const nodeVisuals: Record<NodeKind, NodeVisualDefinition> = {
  start: {
    label: "Camp",
    summary: "Reset the route and step back into the tower.",
    accent: "#7cb89e",
    accentSoft: "#263f36",
  },
  combat: {
    label: "Battle",
    summary: "Win the arena and convert momentum into upgrades.",
    accent: "#cf8269",
    accentSoft: "#4b2822",
  },
  event: {
    label: "Event",
    summary: "Take a measured risk for tempo, gold or stats.",
    accent: "#8e92d6",
    accentSoft: "#2f3158",
  },
  shop: {
    label: "Shop",
    summary: "Trade run gold for stability before the next fight.",
    accent: "#d0b06d",
    accentSoft: "#473823",
  },
  elite: {
    label: "Elite",
    summary: "A heavier duel that taxes positioning and timing.",
    accent: "#d69a62",
    accentSoft: "#523421",
  },
  boss: {
    label: "Boss",
    summary: "Final duel. Read the board and close the run cleanly.",
    accent: "#d17086",
    accentSoft: "#532534",
  },
};

export function getUnitVisual(definitionId: string): UnitVisualDefinition {
  return (
    unitVisuals[definitionId] ?? {
      id: definitionId,
      title: definitionId,
      subtitle: "Unknown Threat",
      accent: "#c59a70",
      accentSoft: "#4c3424",
      frame: "#f0d5b1",
      portraitUrl: fallbackPortrait,
    }
  );
}

export function getActionVisual(actionId: ActionVisualId): ActionVisualDefinition {
  return actionVisuals[actionId];
}

export function getNodeVisual(kind: NodeKind): NodeVisualDefinition {
  return nodeVisuals[kind];
}
