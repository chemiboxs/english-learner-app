/**
 * localStorage wrapper. Every key is prefixed, because all GitHub Pages projects of one account share an origin.
 * If the browser refuses storage (blocked or full), values live in memory until the page is closed.
 */
// The first name of the app. It must stay, or everything learned would be lost
const PREFIX = 'english-learner-app:';
const memory = new Map<string, string>();

export const readStorage = (key: string): string | null => {
  const unsaved = memory.get(key);
  if (unsaved !== undefined) return unsaved;
  try {
    return localStorage.getItem(PREFIX + key);
  } catch {
    return null;
  }
};

export const writeStorage = (key: string, value: string): void => {
  try {
    localStorage.setItem(PREFIX + key, value);
    memory.delete(key);
  } catch {
    memory.set(key, value);
  }
};

export const removeStorage = (key: string): void => {
  memory.delete(key);
  try {
    localStorage.removeItem(PREFIX + key);
  } catch {
    // storage is unavailable, so there is nothing to remove
  }
};

/** Calls `listener` when another tab changes `key`. Returns the unsubscribe function. */
export const onStorageChange = (key: string, listener: () => void): (() => void) => {
  const handle = (event: StorageEvent) => {
    // event.key is null when the whole storage was cleared
    if (event.key === null || event.key === PREFIX + key) listener();
  };
  window.addEventListener('storage', handle);
  return () => window.removeEventListener('storage', handle);
};
