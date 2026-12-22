import { Resvg } from '@resvg/resvg-js';
import { useRenderer } from '../targets/images.ts';

useRenderer((svg, width) => new Resvg(svg, { fitTo: { mode: 'width', value: width }, font: { loadSystemFonts: false } }).render().asPng());
