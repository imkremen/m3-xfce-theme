import { facet } from './facet/index.ts';
import { material } from './material/index.ts';
import { pearl } from './pearl/index.ts';
import type { Style } from './style.ts';

/** A new style is a folder next to this file and a word here. */
export const styles: Style[] = [material, facet, pearl];
