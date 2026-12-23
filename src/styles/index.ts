import { facet } from './facet/index.ts';
import { material, material2026 } from './material/index.ts';
import { pearl } from './pearl/index.ts';
import type { Style } from './style.ts';

/** A new style is a folder next to this file and a word here; the two of Material share a folder, because only their colours differ. */
export const styles: Style[] = [material, material2026, facet, pearl];
