import { selectors } from '../../shared/site.ts';

export type ColourRole = 'brand' | 'accent' | null;

const probeHeights = [5, 60, 110, 150];
const probeDistance = 4;

export function colourRole(backgroundColour: string): ColourRole {
  const channels = backgroundColour.match(/[\d.]+/g)?.map(Number) ?? [];
  const [red = 0, green = 0, blue = 0, opacity = 1] = channels;
  if (opacity === 0) return null;
  if (blue > 100 && blue - red > 60 && blue - green > 40) return 'brand';
  return red > 220 && green > 140 && blue < 90 ? 'accent' : null;
}

function backgroundsBehindHeader(): Element[] {
  if (window.scrollY > 0) return [];
  return probeHeights.flatMap((height) => document.elementsFromPoint(probeDistance, height));
}

export function markSiteColours() {
  const candidates = [
    ...backgroundsBehindHeader(),
    ...document.querySelectorAll(selectors.colouredParts),
  ];
  const roles = candidates.map((candidate) => ({
    candidate,
    role: colourRole(getComputedStyle(candidate).backgroundColor),
  }));
  for (const { candidate, role } of roles) {
    if (role) candidate.setAttribute('data-calm-colour', role);
  }
}
