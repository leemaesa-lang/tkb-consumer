export type AppVariant = 'internal' | 'staging' | 'production' | string;

export function getAppVariant(): AppVariant {
  const viteVariant = import.meta.env?.VITE_APP_VARIANT;
  if (typeof viteVariant === 'string' && viteVariant) return viteVariant;
  return typeof process !== 'undefined' ? process.env.VITE_APP_VARIANT ?? '' : '';
}

export const appVariant = getAppVariant();

export function isInternalVariant(): boolean {
  return getAppVariant() === 'internal';
}

export function isStagingVariant(): boolean {
  return getAppVariant() === 'staging';
}

/** Internal builds deliberately permit guest-scoped actions without a consumer token. */
export function guestActionsAvailable(variant: AppVariant, authenticated: boolean): boolean {
  return variant === 'internal' || variant === 'staging' || authenticated;
}

export function shouldPromptForLogin(variant: AppVariant, authenticated: boolean): boolean {
  return variant !== 'internal' && variant !== 'staging' && !authenticated;
}
