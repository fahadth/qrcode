const { chromium } = require('playwright');
const jsQR = require('jsqr');
const { PNG } = require('pngjs');

const decode = url => {
  const png = PNG.sync.read(Buffer.from(url.split(',')[1], 'base64'));
  const r = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  return r ? r.data : null;
};

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('requestfailed', r => errors.push('FAILED ' + r.url()));
  await page.goto(process.env.SITE_URL || 'https://qrcode.mizugo.xyz/', { waitUntil: 'networkidle' });

  const grab = async () => {
    await page.waitForTimeout(300);
    return page.evaluate(() => ({ url: state.dataUrl, data: state.data, dl: !document.getElementById('download').disabled }));
  };
  const check = async (name, expected) => {
    const s = await grab();
    const got = s.url ? decode(s.url) : null;
    console.log((got === expected && s.dl ? 'PASS' : 'FAIL') + ` ${name}\n   expected: ${expected}\n   decoded:  ${got}`);
  };

  await check('link (default)', 'https://mizugo.xyz');

  await page.click('[data-type=text]');
  await page.fill('#textContent', 'Hello, مرحبا 👋');
  await check('text (unicode)', 'Hello, مرحبا 👋');

  await page.click('[data-type=email]');
  await page.fill('#emailAddress', 'hello@example.com');
  await page.fill('#emailSubject', 'Hi there & welcome');
  await page.fill('#emailBody', 'Line one');
  await check('email', 'mailto:hello@example.com?subject=Hi%20there%20%26%20welcome&body=Line%20one');

  await page.click('[data-type=wifi]');
  await page.fill('#wifiName', 'Cafe;Guest,5G');
  await page.fill('#wifiPassword', 'p:a"ss\\1');
  await check('wifi WPA (special chars)', 'WIFI:T:WPA;S:Cafe\\;Guest\\,5G;P:p\\:a\\"ss\\\\1;;');
  await page.selectOption('#wifiSecurity', 'nopass');
  await check('wifi open', 'WIFI:T:nopass;S:Cafe\\;Guest\\,5G;;');

  // contrast warning
  await page.evaluate(() => { const el = document.getElementById('darkColor'); el.value = '#eeeeee'; el.dispatchEvent(new Event('input')); });
  console.log('contrast warning shown:', await page.isVisible('#contrastWarn'));
  await page.evaluate(() => { const el = document.getElementById('darkColor'); el.value = '#16231f'; el.dispatchEvent(new Event('input')); });
  console.log('contrast warning hidden after fix:', !(await page.isVisible('#contrastWarn')));

  // too-long content
  await page.click('[data-type=text]');
  await page.fill('#textContent', 'x'.repeat(5000));
  await page.waitForTimeout(300);
  console.log('too-long message:', await page.textContent('#qrCard'), '| download disabled:', await page.isDisabled('#download'));

  // download
  await page.fill('#textContent', 'download test');
  await page.waitForTimeout(300);
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#download')]);
  console.log('download filename:', dl.suggestedFilename());

  await page.screenshot({ path: require('os').tmpdir() + '/qr-studio-mobile.png', fullPage: true });
  console.log('page errors:', errors.length ? errors : 'none');
  await browser.close();
})();
