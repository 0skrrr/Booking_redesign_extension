import { markSiteColours } from '../features/calm-look/siteColours.ts';
import { parseHotelMemory, rememberView } from '../features/memory/hotelMemory.ts';
import {
  addRecentSearch,
  parseRecentSearches,
  readRecentSearch,
  recentSearchesKey,
} from '../features/memory/recentSearches.ts';
import { openHotelsInNewTabs } from '../features/new-tabs/newTabs.ts';
import { updateQuickFilters } from '../features/quick-filters/quickFilters.ts';
import { updatePill } from '../features/results/hiddenPill.ts';
import { priceFormatter } from '../features/results/prices.ts';
import { updateResults, watchNearbyCards } from '../features/results/resultsPage.ts';
import {
  nextSearchStep,
  parseSavedSearch,
  readSavedSearch,
  savedSearchKey,
  withSavedSearch,
} from '../features/saved-filters/searchUrl.ts';
import { closeSignInPopup } from '../features/sign-in-popup/closeSignInPopup.ts';
import { messageFormatters, toLanguage, useLanguage } from '../shared/messages.ts';
import {
  defaultSettings,
  languageKey,
  parseSettings,
  settingsKey,
  toggleNames,
} from '../shared/settings.ts';
import { hotelSlug, isResultsPage } from '../shared/site.ts';

const idleTimeout = 500;
const millisecondsPerUpdate = 5;
const page = {
  settings: { ...defaultSettings },
  stored: {} as Record<string, unknown>,
  memory: parseHotelMemory({}),
  previousSearch: null as URL | null,
  preparations: [() => priceFormatter(document.documentElement.lang), ...messageFormatters],
  areColoursMarked: false,
  isUpdateScheduled: false,
  watchCard: watchNearbyCards(() => scheduleUpdate()),
};

function readStored() {
  page.settings = parseSettings(page.stored[settingsKey]);
  page.memory = parseHotelMemory(page.stored);
  const disabled = toggleNames.filter((name) => !page.settings[name]).join(' ');
  document.documentElement.setAttribute('data-calm-off', disabled);
}

function nextPreparation(): (() => unknown) | undefined {
  if (page.areColoursMarked) return page.preparations.shift();
  page.areColoursMarked = true;
  return markSiteColours;
}

function updateResultsPage() {
  const prepare = nextPreparation();
  if (prepare) {
    prepare();
    scheduleUpdate();
    return;
  }
  updateQuickFilters(page.settings);
  const deadline = performance.now() + millisecondsPerUpdate;
  if (!updateResults(page, () => performance.now() < deadline)) scheduleUpdate();
}

function update() {
  page.isUpdateScheduled = false;
  if (page.settings.closeSignInPopup) closeSignInPopup();
  if (isResultsPage(new URL(location.href))) updateResultsPage();
  else updatePill(0);
}

function scheduleUpdate() {
  if (page.isUpdateScheduled) return;
  page.isUpdateScheduled = true;
  requestIdleCallback(update, { timeout: idleTimeout });
}

function rememberSearch(url: URL) {
  const recent = readRecentSearch(url);
  const searches = parseRecentSearches(page.stored[recentSearchesKey]);
  if (!recent) return;
  void chrome.storage.local.set({ [recentSearchesKey]: addRecentSearch(searches, recent) });
}

function handleSearch(url: URL) {
  const saved = parseSavedSearch(page.stored[savedSearchKey]);
  const step = nextSearchStep(page.previousSearch, url, saved);
  if (page.settings.keepFilters && step === 'reapply') {
    location.replace(withSavedSearch(url, saved));
    return;
  }
  if (step === 'remember') {
    void chrome.storage.local.set({ [savedSearchKey]: readSavedSearch(url) });
  }
  page.previousSearch = url;
  rememberSearch(url);
}

function handleAddress() {
  const url = new URL(location.href);
  const slug = hotelSlug(url);
  if (slug) void rememberView(slug);
  if (isResultsPage(url)) handleSearch(url);
  refreshColours();
}

function watchPage() {
  new MutationObserver(scheduleUpdate).observe(document.body, { childList: true, subtree: true });
  scheduleUpdate();
}

function refreshColours() {
  page.areColoursMarked = false;
  scheduleUpdate();
}

function watchStorage() {
  chrome.storage.local.onChanged.addListener((changes) => {
    for (const [key, { newValue }] of Object.entries(changes)) {
      if (newValue === undefined) delete page.stored[key];
      else page.stored[key] = newValue;
    }
    readStored();
    scheduleUpdate();
  });
}

function watchAddress() {
  let address = location.href;
  navigation.addEventListener('currententrychange', () => {
    if (location.href === address) return;
    address = location.href;
    handleAddress();
  });
}

function followPageLanguage() {
  const language = toLanguage(document.documentElement.lang);
  useLanguage(language);
  if (page.stored[languageKey] === language) return;
  void chrome.storage.local.set({ [languageKey]: language });
}

async function start() {
  openHotelsInNewTabs(() => page.settings.openInNewTab);
  page.stored = await chrome.storage.local.get(null);
  followPageLanguage();
  readStored();
  watchStorage();
  handleAddress();
  watchAddress();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchPage);
  else watchPage();
  window.addEventListener('load', refreshColours);
}

void start();
