import { parseHotelMemory, rememberView } from '../features/memory/hotelMemory.ts';
import {
  addRecentSearch,
  parseRecentSearches,
  readRecentSearch,
  recentSearchesKey,
} from '../features/memory/recentSearches.ts';
import { openHotelsInNewTabs } from '../features/new-tabs/newTabs.ts';
import {
  hideCalmPage,
  openDates,
  type PageContext,
  showCalmPage,
  updateCalmPage,
} from '../features/page/calmPage.ts';
import { isolateList } from '../features/page/isolateList.ts';
import { updateReturnButton } from '../features/page/returnButton.ts';
import { updatePill } from '../features/results/hiddenPill.ts';
import { priceFormatter } from '../features/results/prices.ts';
import { isMapOpen, updateResults, watchNearbyCards } from '../features/results/resultsPage.ts';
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
const longestWaitForList = 4000;

type Step = () => boolean;

const page = {
  settings: { ...defaultSettings },
  stored: {} as Record<string, unknown>,
  memory: parseHotelMemory({}),
  previousSearch: null as URL | null,
  preparations: [() => priceFormatter(document.documentElement.lang), ...messageFormatters],
  steps: [] as Step[],
  isStale: true,
  isUpdateScheduled: false,
  prefersOriginal: false,
  hasWaitedForList: false,
  isCalm: false,
  watchCard: watchNearbyCards(() => scheduleUpdate()),
};

const wantsCalmPage = () =>
  page.settings.calmLook && !page.prefersOriginal && isResultsPage(new URL(location.href));

function readStored() {
  page.settings = parseSettings(page.stored[settingsKey]);
  page.memory = parseHotelMemory(page.stored);
  const disabled = toggleNames.filter((name) => !page.settings[name]).join(' ');
  document.documentElement.setAttribute('data-calm-off', disabled);
}

function preferOriginal(isPreferred: boolean) {
  page.prefersOriginal = isPreferred;
  scheduleUpdate();
}

const pageContext = (): PageContext => ({
  settings: page.settings,
  memory: page.memory,
  searches: parseRecentSearches(page.stored[recentSearchesKey]),
  onSearch: openSearch,
  showOriginal: () => preferOriginal(true),
});

function updateLayout(): boolean {
  page.isCalm = wantsCalmPage() && (isolateList() || !page.hasWaitedForList);
  if (!page.isCalm) hideCalmPage();
  const canReturn = page.prefersOriginal && page.settings.calmLook && !isMapOpen();
  updateReturnButton(canReturn, () => preferOriginal(false));
  return true;
}

function updateShell(): boolean {
  if (page.isCalm) updateCalmPage(pageContext());
  return true;
}

function updateCards(): boolean {
  const deadline = performance.now() + millisecondsPerUpdate;
  const settings = { ...page.settings, calmLook: page.isCalm };
  return updateResults({ ...page, settings, openDates }, () => performance.now() < deadline);
}

function runNextStep() {
  const prepare = page.preparations.shift();
  if (prepare) {
    prepare();
    return;
  }
  if (!page.steps.length) {
    page.isStale = false;
    page.steps = [updateLayout, updateShell, updateCards];
  }
  const step = page.steps[0];
  if (step?.()) page.steps.shift();
}

function leaveResults() {
  page.steps = [];
  updatePill(0);
  hideCalmPage();
  updateReturnButton(false, () => {});
}

function update() {
  page.isUpdateScheduled = false;
  if (page.settings.closeSignInPopup) closeSignInPopup();
  if (!isResultsPage(new URL(location.href))) {
    leaveResults();
    return;
  }
  runNextStep();
  if (page.preparations.length || page.steps.length || page.isStale) requestUpdate();
}

function requestUpdate() {
  if (page.isUpdateScheduled) return;
  page.isUpdateScheduled = true;
  requestIdleCallback(update, { timeout: idleTimeout });
}

function scheduleUpdate() {
  page.isStale = true;
  requestUpdate();
}

function waitForList() {
  setTimeout(() => {
    page.hasWaitedForList = true;
    scheduleUpdate();
  }, longestWaitForList);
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

function openSearch(address: URL) {
  const saved = parseSavedSearch(page.stored[savedSearchKey]);
  const needsFilters = page.settings.keepFilters && !address.searchParams.has('nflt');
  location.assign(needsFilters ? withSavedSearch(address, saved) : address);
}

function handleAddress() {
  const url = new URL(location.href);
  const slug = hotelSlug(url);
  if (slug) void rememberView(slug);
  if (isResultsPage(url)) handleSearch(url);
  scheduleUpdate();
}

function watchPage() {
  new MutationObserver(scheduleUpdate).observe(document.body, { childList: true, subtree: true });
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
  if (wantsCalmPage()) showCalmPage(pageContext());
  handleAddress();
  watchAddress();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watchPage);
  else watchPage();
  if (document.readyState === 'complete') waitForList();
  else window.addEventListener('load', waitForList);
}

void start();
