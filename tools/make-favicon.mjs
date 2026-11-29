// Build-time only: renders a 32x32 PNG favicon (green square, white H) and
// prints the data: URI to paste into index.html. The SVG lives only in this
// script, never in app/.
import sharp from 'sharp';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32" rx="7" fill="#2e6b3c"/><text x="16" y="23" font-size="19" font-family="Arial" font-weight="bold" text-anchor="middle" fill="white">H</text></svg>`;
const png = await sharp(Buffer.from(svg)).png().toBuffer();
console.log('data:image/png;base64,' + png.toString('base64'));
console.log('BYTES ' + png.length);
