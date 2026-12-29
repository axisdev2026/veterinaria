import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

const bg = `#0f172a`;
// Huella de mascota + cruz médica, dentro de un cuadro esmeralda.
const logoInner = `
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#34d399"/>
      <stop offset="1" stop-color="#059669"/>
    </linearGradient>
  </defs>
  <rect x="132" y="132" width="760" height="760" rx="190" fill="url(#g)"/>
  <g fill="#ffffff">
    <ellipse cx="512" cy="608" rx="150" ry="122"/>
    <ellipse cx="360" cy="468" rx="68" ry="88" transform="rotate(-22 360 468)"/>
    <ellipse cx="462" cy="382" rx="66" ry="90" transform="rotate(-6 462 382)"/>
    <ellipse cx="570" cy="382" rx="66" ry="90" transform="rotate(6 570 382)"/>
    <ellipse cx="672" cy="468" rx="68" ry="88" transform="rotate(22 672 468)"/>
  </g>
  <g fill="#059669">
    <rect x="492" y="560" width="40" height="112" rx="10"/>
    <rect x="456" y="596" width="112" height="40" rx="10"/>
  </g>
`;

const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <rect width="1024" height="1024" fill="${bg}"/>
  ${logoInner}
</svg>`;

const foregroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  ${logoInner}
</svg>`;

const backgroundSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024" width="1024" height="1024">
  <defs>
    <radialGradient id="bg" cx="50%" cy="38%" r="75%">
      <stop offset="0" stop-color="#12324a"/>
      <stop offset="1" stop-color="#0f172a"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
</svg>`;

const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2732 2732" width="2732" height="2732">
  <defs>
    <radialGradient id="sp" cx="50%" cy="42%" r="70%">
      <stop offset="0" stop-color="#12324a"/>
      <stop offset="1" stop-color="#0f172a"/>
    </radialGradient>
  </defs>
  <rect width="2732" height="2732" fill="url(#sp)"/>
  <g transform="translate(1110 1050) scale(0.5)">
    ${logoInner}
  </g>
  <text x="1366" y="1720" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="130" font-weight="800" fill="#ffffff">Vet3D</text>
  <text x="1366" y="1838" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-size="64" font-weight="700" letter-spacing="14" fill="#34d399">CHOFER</text>
</svg>`;

await mkdir('assets', { recursive: true });
await sharp(Buffer.from(iconSvg)).png().toFile('assets/icon-only.png');
await sharp(Buffer.from(foregroundSvg)).png().toFile('assets/icon-foreground.png');
await sharp(Buffer.from(backgroundSvg)).png().toFile('assets/icon-background.png');
await sharp(Buffer.from(splashSvg)).png().toFile('assets/splash.png');
await sharp(Buffer.from(splashSvg)).png().toFile('assets/splash-dark.png');
console.log('Assets generados en assets/');
