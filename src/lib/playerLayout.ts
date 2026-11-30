export type PlayerLayout = "slides" | "video" | "dual";

export const LAYOUT_KEY = "ic:v1:player-layout";
export const DRAWER_KEY = "ic:v1:player-drawer";
export const SPLIT_KEY = "ic:v1:player-split";
export const HIGHLIGHTS_KEY = "ic:v1:player-highlights";

const SPLIT_MIN = 0.25;
const SPLIT_MAX = 0.75;

export const DRAWER_TABS = [
  "chapters",
  "transcript",
  "questions",
  "tutor",
  "notes",
  "info",
  "recap",
] as const;

export type DrawerTab = (typeof DRAWER_TABS)[number];
export type DrawerPreference = DrawerTab | "closed";

export function parseLayout(value: string | null): PlayerLayout {
  if (value === "slides" || value === "video" || value === "dual") return value;
  return "slides";
}

export function parseDrawer(value: string | null): DrawerPreference | null {
  if (value === null) return null;
  if (value === "closed") return "closed";
  if ((DRAWER_TABS as readonly string[]).includes(value)) return value as DrawerTab;
  return null;
}

export function parseSplit(value: string | null): number {
  if (value === null) return 0.5;
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) return 0.5;
  return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, parsed));
}

/** Missing or unknown values stay on, which is how the player draws regions today. */
export function parseHighlights(value: string | null): boolean {
  return value !== "off";
}

export function clampSplit(value: number): number {
  if (!Number.isFinite(value)) return 0.5;
  return Math.min(SPLIT_MAX, Math.max(SPLIT_MIN, value));
}

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage can be full or blocked. The choice still holds for this visit.
  }
}

export function readStoredLayout(): PlayerLayout {
  return parseLayout(read(LAYOUT_KEY));
}

export function writeStoredLayout(layout: PlayerLayout): void {
  write(LAYOUT_KEY, layout);
}

export function readStoredDrawer(): DrawerPreference | null {
  return parseDrawer(read(DRAWER_KEY));
}

export function writeStoredDrawer(value: DrawerPreference): void {
  write(DRAWER_KEY, value);
}

export function readStoredSplit(): number {
  return parseSplit(read(SPLIT_KEY));
}

export function writeStoredSplit(split: number): void {
  write(SPLIT_KEY, String(clampSplit(split)));
}

export function readStoredHighlights(): boolean {
  return parseHighlights(read(HIGHLIGHTS_KEY));
}

export function writeStoredHighlights(on: boolean): void {
  write(HIGHLIGHTS_KEY, on ? "on" : "off");
}
