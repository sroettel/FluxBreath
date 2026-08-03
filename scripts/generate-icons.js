const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const SIZES = [16, 32, 64, 128, 180, 192, 256, 512];
const SRC = path.join(__dirname, '..', 'icons', 'icon-512.svg');
const OUT = path.join(__dirname, '..', 'icons');

async function generate() {
  const svg = fs.readFileSync(SRC);

  for (const size of SIZES) {
    await sharp(svg)
      .resize(size, size)
      .png()
      .toFile(path.join(OUT, `icon-${size}.png`));
    console.log(`  ✓ icon-${size}.png`);
  }

  // Also generate a maskable version (with extra padding for safe zone)
  // Maskable icons need content within the inner 80% circle
  const maskSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffb088"/>
      <stop offset="100%" stop-color="#5c2d82"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffcfb0" stop-opacity="0.6"/>
      <stop offset="100%" stop-color="#ffcfb0" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" fill="url(#bg)"/>
  <circle cx="256" cy="256" r="120" fill="url(#glow)"/>
  <circle cx="256" cy="256" r="90" fill="rgba(255,200,170,0.18)" stroke="rgba(255,215,185,0.5)" stroke-width="3"/>
</svg>`;

  await sharp(Buffer.from(maskSvg))
    .resize(512, 512)
    .png()
    .toFile(path.join(OUT, 'icon-maskable-512.png'));
  console.log('  ✓ icon-maskable-512.png');

  await sharp(Buffer.from(maskSvg))
    .resize(192, 192)
    .png()
    .toFile(path.join(OUT, 'icon-maskable-192.png'));
  console.log('  ✓ icon-maskable-192.png');

  console.log('\nDone! All icons generated.');
}

generate().catch(console.error);
