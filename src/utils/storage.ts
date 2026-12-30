import {
  getDefaultRestaurants,
  isValidHistoryRecord,
  isValidRestaurantRecord,
  STORAGE_KEY_HISTORY,
  STORAGE_KEY_RESTAURANTS,
  STORAGE_KEY_SOUND_MUTED,
  type HistoryRecord,
  type Restaurant,
} from '../types/restaurant';

export interface LoadResult<T> {
  data: T;
  corrupted: boolean;
}

export function loadRestaurants(): LoadResult<Restaurant[]> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_RESTAURANTS);
    if (raw === null) {
      const defaults = getDefaultRestaurants();
      saveRestaurants(defaults);
      return { data: defaults, corrupted: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      const defaults = getDefaultRestaurants();
      saveRestaurants(defaults);
      return { data: defaults, corrupted: true };
    }

    // Validate every item so malformed data resets cleanly
    const allValid = parsed.every(isValidRestaurantRecord);
    if (!allValid) {
      const defaults = getDefaultRestaurants();
      saveRestaurants(defaults);
      return { data: defaults, corrupted: true };
    }

    return { data: parsed, corrupted: false };
  } catch {
    const defaults = getDefaultRestaurants();
    saveRestaurants(defaults);
    return { data: defaults, corrupted: true };
  }
}

export function saveRestaurants(restaurants: Restaurant[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY_RESTAURANTS, JSON.stringify(restaurants));
    return true;
  } catch {
    return false;
  }
}

export function loadHistory(): LoadResult<HistoryRecord[]> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_HISTORY);
    if (raw === null) {
      saveHistory([]);
      return { data: [], corrupted: false };
    }

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      saveHistory([]);
      return { data: [], corrupted: true };
    }

    const allValid = parsed.every(isValidHistoryRecord);
    if (!allValid) {
      saveHistory([]);
      return { data: [], corrupted: true };
    }

    const sorted = [...parsed].sort(
      (a, b) => new Date(b.selectedAt).getTime() - new Date(a.selectedAt).getTime()
    );
    return { data: sorted, corrupted: false };
  } catch {
    saveHistory([]);
    return { data: [], corrupted: true };
  }
}

export function saveHistory(history: HistoryRecord[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(history));
    return true;
  } catch {
    return false;
  }
}

export function loadSoundMuted(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY_SOUND_MUTED) === 'true';
  } catch {
    return false;
  }
}

export function saveSoundMuted(muted: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_SOUND_MUTED, muted ? 'true' : 'false');
  } catch {
    // Ignore storage write errors
  }
}
