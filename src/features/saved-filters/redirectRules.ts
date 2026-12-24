import { isEmptySearch, type SavedSearch } from './searchUrl.ts';

type Rule = chrome.declarativeNetRequest.Rule;

export const ruleIds = [1, 2];

const searchFromSearchBox = '^https://www\\.booking\\.com/searchresults[^?]*\\?(.*&)?sb=1(&|$)';
const alreadyFiltered = '^https://www\\.booking\\.com/searchresults[^?]*\\?(.*&)?(nflt|order)=';

export function buildRedirectRules(saved: SavedSearch): Rule[] {
  if (isEmptySearch(saved)) return [];
  const added = [
    { key: 'nflt', value: saved.filters },
    { key: 'order', value: saved.order },
  ].filter(({ value }) => value);
  return [
    {
      id: 1,
      priority: 1,
      condition: { regexFilter: searchFromSearchBox, resourceTypes: ['main_frame'] },
      action: {
        type: 'redirect',
        redirect: { transform: { queryTransform: { addOrReplaceParams: added } } },
      },
    },
    {
      id: 2,
      priority: 2,
      condition: { regexFilter: alreadyFiltered, resourceTypes: ['main_frame'] },
      action: { type: 'allow' },
    },
  ];
}
