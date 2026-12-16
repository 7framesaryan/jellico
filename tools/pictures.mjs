// Makes the pictures of him that are shown on PCs without a graphics card: one for every shape, plus the sums that turn
// the master colour into the other flavours. Run it again after changing a shape or a flavour:
//   npm run dev                                  (in one terminal)
//   npm i --no-save playwright-core && node tools/pictures.mjs      (in another, on a PC with a graphics card and Chrome)
import fs from 'node:fs';
import { chromium } from 'playwright-core';

const b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
try {
  const p = await b.newPage({ viewport: { width: 1000, height: 1000 } });
  await p.goto(process.env.PAGE ?? 'http://127.0.0.1:5173/tools/pictures.html'); await p.waitForFunction(() => window.kit, null, { timeout: 60000 });
  fs.rmSync('public/jelly', { recursive: true, force: true }); fs.mkdirSync('public/jelly', { recursive: true });
  const { book, names } = await p.evaluate(() => kit.learn()); let all = 0;
  for (const n of names) { const { webp, cast } = await p.evaluate((n) => kit.picture(n), n), file = Buffer.from(webp, 'base64'); all += file.length; fs.writeFileSync(`public/jelly/${n}.webp`, file); book.casts[n] = cast; }
  fs.writeFileSync('src/jelly/pictures.json', JSON.stringify(book)); console.log(names.length, 'pictures,', Math.round(all / 1024), 'KB, off by', book.off, 'of 255'); delete book.off;
  fs.writeFileSync('src/jelly/pictures.json', JSON.stringify(book));
} finally { await b.close(); }
