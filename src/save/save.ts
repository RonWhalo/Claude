import type { SaveData } from '../types';

const KEY = 'colorgarden.save.v1';

function fresh(): SaveData {
  return { version: 1, completedLevels: [], settings: { muted: false } };
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fresh();
    const data = JSON.parse(raw) as SaveData;
    if (
      data.version !== 1 ||
      !Array.isArray(data.completedLevels) ||
      typeof data.settings?.muted !== 'boolean' ||
      (data.inProgress && (typeof data.inProgress.levelId !== 'string' || !Array.isArray(data.inProgress.painted)))
    ) {
      return fresh();
    }
    return data;
  } catch {
    return fresh();
  }
}

export function writeSave(data: SaveData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // storage unavailable (private mode etc.) — play without persistence
  }
}

export function clearSave(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
