import type { Ramp, Season } from "@scene/types";

interface SeasonPalette {
  leaf: Ramp | null;
  grass: Ramp;
  rock: Ramp;
  hill: Ramp;
  sea: Ramp;
  /** Depth of the snow on the mountain tops, in art pixels. */
  snowLine: number;
}

export const SEASON_PALETTE: Record<Season, SeasonPalette> = {
  winter: {
    leaf: null,
    grass: ["#8fa6cc", "#bccde6", "#dfe9f6", "#ffffff"],
    rock: ["#3b4a78", "#56689a", "#7d90bb", "#aebcd9"],
    hill: ["#6f87b3", "#93a9cd", "#bccbe3", "#e4ecf7"],
    sea: ["#3f68a0", "#5683b8", "#79a4cf", "#b9d3ea"],
    snowLine: 60,
  },
  spring: {
    leaf: ["#8a4a78", "#b8648f", "#dd8db0", "#f3b7cd", "#fde3ea"],
    grass: ["#2f6a44", "#4b8f4a", "#74b354", "#a9d46c"],
    rock: ["#4b5784", "#6a78a3", "#929fc2", "#c0c9de"],
    hill: ["#3f7a63", "#5c9a6c", "#86b97a", "#b4d592"],
    sea: ["#2f74a8", "#4592c0", "#6fb4d6", "#b5e0ec"],
    snowLine: 22,
  },
  summer: {
    leaf: ["#1d4a38", "#2c6a41", "#46893f", "#71a847", "#a9cc5c"],
    grass: ["#2a5f3c", "#3f8244", "#62a24a", "#94c45a"],
    rock: ["#48558a", "#6474a8", "#8b9ac6", "#b8c4df"],
    hill: ["#2b6455", "#3f805a", "#5f9d5d", "#8cb968"],
    sea: ["#1f6aa8", "#2f8ac4", "#55b0da", "#a9e0ee"],
    snowLine: 9,
  },
  autumn: {
    leaf: ["#6b2a26", "#a13f22", "#cf6324", "#e99532", "#f7cb5a"],
    grass: ["#6a4a2a", "#8f6a30", "#b58f3c", "#d6b75a"],
    rock: ["#4a4478", "#695f94", "#8f82ae", "#bba9c6"],
    hill: ["#6a4550", "#8f5f4c", "#b8814b", "#d9a95c"],
    sea: ["#3a5488", "#51709e", "#7f93b5", "#d9b8a8"],
    snowLine: 14,
  },
};

export const PINE: Ramp = [
  "#16333c",
  "#1f4a49",
  "#2f6551",
  "#4c8159",
  "#76a066",
];
export const WOOD: Ramp = ["#3a2430", "#5b3a36", "#7d5440", "#a5764f"];
export const SOIL: Ramp = ["#33222e", "#4b3138", "#66463d", "#83604a"];

/** Sky ramps run from the top of the sky down to the horizon. */
export const DAY_SKY: Record<Season, Ramp> = {
  winter: ["#4f7cc0", "#7ea3d8", "#aec7e6", "#d6e1ef", "#f0eeee"],
  spring: ["#4f9bd9", "#7fbfe8", "#b0dcf0", "#dcefee", "#fbeedd"],
  summer: ["#2f7fd0", "#55a5e6", "#8bcbf2", "#c2e7f5", "#eef7ea"],
  autumn: ["#3f7cc0", "#6fa4d6", "#a4c9e4", "#d9dfdf", "#f8e7c6"],
};
export const NIGHT_SKY: Ramp = [
  "#0a0f2c",
  "#121a44",
  "#1e2b62",
  "#2f4080",
  "#465a9a",
];
export const DUSK_SKY: Ramp = [
  "#2c3876",
  "#6a4c90",
  "#c25f86",
  "#f08f66",
  "#ffcf86",
];
export const DAWN_SKY: Ramp = [
  "#41589e",
  "#8579b8",
  "#da93b0",
  "#f7bd9e",
  "#ffe6ba",
];

/**
 * Lit window and lamp colours, each with its daytime glass.
 *
 * Any pixel of the main layer in exactly one of these colours goes out by day
 * and lights up at dusk, so do not use them for anything else.
 */
export const WARM: Record<string, string> = {
  "#ffcf70": "#7f9fc6",
  "#ffe9a8": "#b4cde4",
  "#ffdf96": "#8fb0d2",
  "#f7bd5e": "#6686b2",
  "#ffd98a": "#8fb0d2",
  "#ffdf8c": "#8fb0d2",
  "#ffc861": "#7f9fc6",
  "#fff8dc": "#dfe8f2",
};
