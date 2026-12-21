import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const directory = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(directory, '../..');
const icon = await fs.readFile(path.join(root, 'client/public/pwa/icon-512.png'));
await sharp(icon).flatten({background: '#080d19'}).removeAlpha().png().toFile(path.join(directory, 'store-icon-512.png'));
const copy = {
  'en-US': ['Field sales,', 'in your hands.', 'Routes · Visits · Sales · QR & NFC'],
  'pt-BR': ['Vendas externas,', 'na sua mão.', 'Rotas · Visitas · Vendas · QR e NFC'],
  'es-419': ['Ventas de campo,', 'en tus manos.', 'Rutas · Visitas · Ventas · QR y NFC'],
};
for (const [locale, [line1, line2, detail]] of Object.entries(copy)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="500" viewBox="0 0 1024 500">
    <rect width="1024" height="500" fill="#080d19"/>
    <g fill="none" stroke="#233452" stroke-width="1">
      <path d="M690 0V500M800 0V500M910 0V500M610 100H1024M610 210H1024M610 320H1024M610 430H1024"/>
    </g>
    <path d="M930 110H810V245H930V385H740" fill="none" stroke="#406ef1" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="930" cy="110" r="18" fill="#406ef1" stroke="#080d19" stroke-width="7"/>
    <circle cx="810" cy="245" r="18" fill="#406ef1" stroke="#080d19" stroke-width="7"/>
    <circle cx="930" cy="385" r="18" fill="#0ab6b1" stroke="#080d19" stroke-width="7"/>
    <circle cx="740" cy="385" r="24" fill="#0ab6b1" stroke="#080d19" stroke-width="7"/>
    <path d="M731 385l6 6 13-14" stroke="#080d19" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <image x="52" y="43" width="76" height="76" href="data:image/png;base64,${icon.toString('base64')}"/>
    <text x="144" y="97" fill="#fff" font-family="Arial, sans-serif" font-size="44" font-weight="700">Xpot</text>
    <text x="64" y="221" fill="#fff" font-family="Arial, sans-serif" font-size="58" font-weight="700" letter-spacing="-2">${line1}</text>
    <text x="64" y="290" fill="#79a3ff" font-family="Arial, sans-serif" font-size="58" font-weight="700" letter-spacing="-2">${line2}</text>
    <text x="66" y="354" fill="#c2cde0" font-family="Arial, sans-serif" font-size="22">${detail.replaceAll('&', '&amp;')}</text>
    <text x="66" y="437" fill="#8192b0" font-family="Arial, sans-serif" font-size="18">xpot.place</text>
  </svg>`;
  await sharp(Buffer.from(svg)).removeAlpha().png().toFile(path.join(directory, `feature-graphic-${locale}.png`));
}
console.log('Rendered a 512px store icon and three 1024×500 feature graphics from Xpot branding.');
