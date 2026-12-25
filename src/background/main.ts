import { expiredViewKeys } from '../features/memory/hotelMemory.ts';
import { buildRedirectRules, ruleIds } from '../features/saved-filters/redirectRules.ts';
import { parseSavedSearch, savedSearchKey } from '../features/saved-filters/searchUrl.ts';
import { parseSettings, settingsKey } from '../shared/settings.ts';

async function updateRedirectRules() {
  const stored = await chrome.storage.local.get([savedSearchKey, settingsKey]);
  const { keepFilters } = parseSettings(stored[settingsKey]);
  const saved = parseSavedSearch(stored[savedSearchKey]);
  await chrome.declarativeNetRequest.updateDynamicRules({
    removeRuleIds: ruleIds,
    addRules: keepFilters ? buildRedirectRules(saved) : [],
  });
}

async function forgetOldViews() {
  const stored = await chrome.storage.local.get(null);
  await chrome.storage.local.remove(expiredViewKeys(stored, Date.now()));
}

chrome.storage.onChanged.addListener((changes) => {
  if (changes[savedSearchKey] || changes[settingsKey]) void updateRedirectRules();
});
chrome.runtime.onInstalled.addListener(() => void updateRedirectRules());
chrome.runtime.onStartup.addListener(() => void forgetOldViews());
