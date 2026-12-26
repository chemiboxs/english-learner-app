import { readStorage, writeStorage } from '../utils/storage';

/**
 * Keeps a child from clearing the weekly summary. It is chosen on the device, because everything in the code of the
 * app is public. This is no real protection: whoever can open the developer tools can remove it.
 */
const KEY = 'parentPin';

const hash = async (pin: string): Promise<string> => {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`english-learner-app:${pin}`));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
};

export const hasPin = (): boolean => readStorage(KEY) !== null;

export const savePin = async (pin: string): Promise<void> => writeStorage(KEY, await hash(pin));

export const isRightPin = async (pin: string): Promise<boolean> => readStorage(KEY) === (await hash(pin));
