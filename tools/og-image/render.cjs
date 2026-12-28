// Renders og-image.html to frontend/public/og-image.png at 1200x630.
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('@playwright/test');

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.goto(pathToFileURL(path.join(__dirname, 'og-image.html')).href);
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(__dirname, '../../frontend/public/og-image.png') });
  await browser.close();
})();
