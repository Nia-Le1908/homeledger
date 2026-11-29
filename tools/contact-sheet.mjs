// Dev-only: builds a judge-style contact sheet (cover on top, others in a row)
// at tools/contact-sheet.jpg for a thumbnail legibility check.
import sharp from 'sharp';

const cover = await sharp('../screenshots/1-dashboard.jpg').resize(768, 480, { fit: 'inside' }).toBuffer();
const small = [];
for (const f of ['2-transactions.jpg', '3-reports.jpg', '4-budgets.jpg']) {
  small.push(await sharp(`../screenshots/${f}`).resize(240, 150, { fit: 'inside' }).toBuffer());
}
const coverMeta = await sharp(cover).metadata();
const smallMeta = await sharp(small[0]).metadata();
const W = 768;
const topH = coverMeta.height;
const rowH = smallMeta.height;
await sharp({ create: { width: W, height: topH + 8 + rowH, channels: 3, background: '#f7f2e9' } })
  .composite([
    { input: cover, left: Math.round((W - coverMeta.width) / 2), top: 0 },
    { input: small[0], left: 0, top: topH + 8 },
    { input: small[1], left: 264, top: topH + 8 },
    { input: small[2], left: 528, top: topH + 8 },
  ])
  .jpeg({ quality: 82 })
  .toFile('./contact-sheet.jpg');
console.log(`sheet ${W}x${topH + 8 + rowH}`);
