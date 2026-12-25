export const languageKey = 'language';
export const settingsKey = 'settings';

export const usualMinimumReviews = 20;

export const defaultSettings = {
  calmLook: true,
  keepFilters: true,
  openInNewTab: true,
  hideAds: true,
  hidePressure: true,
  closeSignInPopup: true,
  minimumReviews: usualMinimumReviews,
};

export type Settings = typeof defaultSettings;
export type ToggleName = Exclude<keyof Settings, 'minimumReviews'>;

export const toggleNames = [
  'calmLook',
  'keepFilters',
  'openInNewTab',
  'hideAds',
  'hidePressure',
  'closeSignInPopup',
] as const satisfies readonly ToggleName[];

export function parseSettings(stored: unknown): Settings {
  const settings = { ...defaultSettings };
  if (typeof stored !== 'object' || stored === null) return settings;
  const candidate = stored as Record<string, unknown>;
  for (const name of toggleNames) {
    if (typeof candidate[name] === 'boolean') settings[name] = candidate[name];
  }
  const { minimumReviews } = candidate;
  if (Number.isSafeInteger(minimumReviews) && Number(minimumReviews) >= 0) {
    settings.minimumReviews = Number(minimumReviews);
  }
  return settings;
}
