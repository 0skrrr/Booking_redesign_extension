import { hotelSlug, isResultsPage, parseUrl, siteOrigin } from '../../shared/site.ts';

export function shouldOpenInNewTab(page: URL, address: string): boolean {
  const target = parseUrl(address);
  if (!target || target.origin !== siteOrigin || target.pathname === page.pathname) return false;
  if (hotelSlug(target)) return true;
  return hotelSlug(page) !== null && isResultsPage(target);
}

export function openHotelsInNewTabs(isEnabled: () => boolean) {
  document.addEventListener(
    'click',
    (event) => {
      if (event.button !== 0 || !isEnabled()) return;
      const link = event.target instanceof Element ? event.target.closest('a') : null;
      if (!link || link.target === '_blank') return;
      if (!shouldOpenInNewTab(new URL(location.href), link.href)) return;
      link.target = '_blank';
      link.relList.add('noopener');
    },
    { capture: true },
  );
}
