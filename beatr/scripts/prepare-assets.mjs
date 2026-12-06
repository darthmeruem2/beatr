import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

await mkdir('public/images', { recursive: true });
await mkdir('public/fonts', { recursive: true });
// Coordinates refer to a 1000 px-wide inspection copy. Originals are never modified.
const crops = [
  ['ultra', 'Evento.png', 169, 59, 661, 356],
  ['artist-cover', 'Perfil.png', 102, 58, 797, 214],
  ['artist-cover-clean', 'Perfil.png', 365, 58, 533, 214],
  ['kendrick', 'Perfil.png', 169, 165, 190, 271],
  ['venue-cover', 'Web 1366 – 3.png', 102, 270, 795, 212],
  ['tokyo-logo', 'Web 1366 – 3.png', 464, 89, 72, 73],
  ['party', 'Home.png', 500, 546, 391, 361],
  ['artist-stage', 'Home.png', 109, 1516, 391, 362],
  ['venue-editorial', 'Home.png', 500, 2489, 391, 361],
  ['promoter', 'Home.png', 108, 3456, 390, 361],
  ['maya', 'Home.png', 387, 1033, 227, 127],
  ['colors', 'Home.png', 670, 1033, 228, 127],
  ['tomorrowland', 'Home.png', 102, 1260, 228, 127],
  ['edc', 'Home.png', 387, 1260, 227, 127],
  ['carnage-festival', 'Home.png', 670, 1260, 228, 127],
  ['snake', 'Home.png', 332, 2000, 140, 158],
  ['carnage', 'Home.png', 528, 2000, 140, 158],
  ['travis', 'Home.png', 724, 2000, 140, 158],
  ['diplo', 'Home.png', 135, 2224, 140, 158],
  ['skrillex', 'Home.png', 332, 2224, 140, 158],
  ['martin', 'Home.png', 528, 2224, 140, 158],
  ['aoki', 'Home.png', 724, 2224, 140, 158],
  ['moezinho', 'Home.png', 102, 2973, 230, 134],
  ['gilberts', 'Home.png', 387, 2973, 230, 134],
  ['xipin', 'Home.png', 671, 2973, 228, 134],
  ['luciardo', 'Home.png', 102, 3197, 230, 134],
  ['pub', 'Home.png', 387, 3197, 230, 134],
  ['klipper', 'Home.png', 671, 3197, 228, 134],
  ['lil-pump', 'Home.png', 102, 3942, 230, 134],
  ['travis-show', 'Home.png', 387, 3942, 230, 134],
  ['migos', 'Home.png', 671, 3942, 228, 134],
  ['city', 'wer.png', 108, 985, 390, 419],
  ['artist-promo', 'Web 1366 – 1.png', 506, 620, 391, 450],
  ['community', 'Web 1366 – 1.png', 104, 2587, 390, 450],
];
for (const [name, source, x, y, w, h] of crops) {
  const file = 'design original/' + source;
  const { width } = await sharp(file).metadata();
  const k = width / 1000;
  await sharp(file).extract({ left: Math.round(x*k), top: Math.round(y*k), width: Math.round(w*k), height: Math.round(h*k) }).resize({ width: name.includes('cover') || name === 'ultra' ? 1800 : 900, withoutEnlargement: true }).webp({ quality: 88 }).toFile('public/images/' + name + '.webp');
}
console.log(`Prepared ${crops.length} photographs. Complete Circular Std webfonts are stored in public/fonts.`);
