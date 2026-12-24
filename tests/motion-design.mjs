// The motion of 24 December 2026, checked in Chrome against a running server
// (BASE_URL): MOTION-DESIGN-2026-12-24.md describes what each part should do.
import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';

const base = (process.env.BASE_URL || 'http://localhost:3017').replace(/\/$/, '');
const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function open(options = {}, prepare) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  if (prepare) await page.addInitScript(prepare);
  return { page, errors, close: async name => { assert.deepEqual(errors, [], name); await context.close(); } };
}
const jump = (page, y) => page.evaluate(top => scrollTo({ top, behavior: 'instant' }), y);
const inScene = (page, share) => page.evaluate(f => {
  const scene = document.querySelector('[data-scene]');
  const top = scene.getBoundingClientRect().top + scrollY;
  scrollTo({ top: top + (scene.offsetHeight - scene.querySelector('.scene-stage').offsetHeight) * f, behavior: 'instant' });
}, share);
// One pixel of what is on screen, so that a frozen canvas cannot pass.
const colourAt = async (page, x, y) => {
  const shot = await page.screenshot({ clip: { x: Math.round(x), y: Math.round(y), width: 8, height: 8 } });
  return page.evaluate(async data => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob());
    const pen = new OffscreenCanvas(image.width, image.height).getContext('2d');
    pen.drawImage(image, 0, 0);
    return [...pen.getImageData(image.width >> 1, image.height >> 1, 1, 1).data.slice(0, 3)].join(',');
  }, shot.toString('base64'));
};

const checks = {
  // The method, performed: words, ground and drawing agree at each step, in
  // order and after a jump across the whole scene.
  async scene() {
    for (const [options, name] of [[{}, 'desktop'], [{ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, 'phone']]) {
      const { page, close } = await open(options);
      await page.goto(`${base}/fr`);
      await inScene(page, 0.05);
      await page.waitForSelector('.scene-steps button', { state: 'attached' });
      const grounds = ['244,246,248', '49,88,223', '232,250,100', '27,37,43'];
      for (const [share, step] of [[0.05, 0], [0.375, 1], [0.66, 2], [0.96, 3], [0.05, 0], [0.66, 2]]) {
        await inScene(page, share);
        await page.waitForTimeout(900);
        const state = await page.evaluate(() => ({
          step: document.querySelector('[data-scene]').dataset.step,
          shown: [...document.querySelectorAll('.collapse-scene .method-grid article')].map(a => getComputedStyle(a).opacity > 0.9),
          current: [...document.querySelectorAll('.scene-steps button')].findIndex(b => b.getAttribute('aria-current'))
        }));
        assert.equal(state.step, String(step), `${name} at ${share}: step`);
        assert.deepEqual(state.shown, [0, 1, 2, 3].map(i => i === step), `${name} at ${share}: one entry is shown`);
        assert.equal(state.current, step, `${name} at ${share}: current button`);
        const { width, height } = page.viewportSize();
        assert.equal(await colourAt(page, 4, height * 0.62), grounds[step], `${name} at ${share}: the canvas follows the words`);
        if (step === 1) assert.equal(await colourAt(page, width * (name === 'desktop' ? 0.685 : 0.5), height * (name === 'desktop' ? 0.52 : 0.44)), '232,250,100', `${name}: the one acid square`);
      }
      if (name === 'desktop') {
        await page.locator('.scene-steps button').nth(3).press('Enter');
        await page.waitForFunction(() => document.querySelector('[data-scene]').dataset.step === '3', null, { timeout: 6000 });
      }
      await close(`scene ${name}`);
    }
  },
  // Without WebGL 2 the method is four plain entries, all readable.
  async still() {
    const { page, close } = await open({}, () => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function context(type, ...rest) { return /webgl/.test(type) ? null : real.call(this, type, ...rest); };
    });
    await page.goto(`${base}/`);
    await jump(page, 900);
    await page.waitForSelector('.collapse-scene.is-still');
    const state = await page.evaluate(() => ({ height: document.querySelector('[data-scene]').offsetHeight, shown: [...document.querySelectorAll('.collapse-scene article')].every(a => getComputedStyle(a).opacity === '1'), canvas: document.querySelectorAll('.scene-canvas').length }));
    assert.ok(state.height < 1200 && state.shown && !state.canvas, JSON.stringify(state));
    await close('no WebGL');
  },
  // The desk: nothing seen is hidden again, everything returns to its tile, a
  // throw stays on the board, an empty drag selects.
  async desk() {
    const { page, close } = await open();
    await page.goto(`${base}/`);
    await page.waitForTimeout(2300);
    assert.ok(await page.$$eval('.desk-scene .widget,.desk-scene .desk-icon', items => items.filter(i => i.offsetWidth).every(i => getComputedStyle(i).visibility === 'visible' && getComputedStyle(i).opacity === '1')), 'the desk is laid out');
    await page.mouse.move(1150, 60); await page.mouse.down(); await page.mouse.move(1420, 330, { steps: 6 });
    assert.ok(await page.locator('.desk-icon.is-selected').count() >= 4, 'a drag on the empty board selects folders');
    await page.mouse.up();
    assert.equal(await page.locator('.marquee').isVisible(), false);
    const folder = page.locator('.desk-icon').nth(5);
    // The hand must still be moving as it lets go; a busy machine may miss that once.
    let glided = 0, rested;
    for (let attempt = 0; attempt < 4 && glided < 12; attempt += 1) {
      const from = await folder.boundingBox();
      const side = from.x > 720 ? -1 : 1;
      await page.mouse.move(from.x + 30, from.y + 25); await page.mouse.down();
      for (let i = 1; i <= 8; i += 1) { await page.mouse.move(from.x + 30 + side * i * 40, from.y + 25 + i * 6); await page.waitForTimeout(10); }
      await page.mouse.up();
      const released = await folder.boundingBox();
      await page.waitForTimeout(1200);
      rested = await folder.boundingBox();
      glided = Math.hypot(rested.x - released.x, rested.y - released.y);
    }
    assert.ok(glided >= 12, 'a thrown folder glides');
    assert.ok(rested.x >= 0 && rested.y >= 0 && rested.x + rested.width <= 1440 && rested.y + rested.height <= 900, 'and stays on the board');
    assert.equal(new URL(page.url()).pathname, '/', 'a throw is not a click');
    await jump(page, 760);
    await page.waitForTimeout(400);
    const away = await page.evaluate(() => {
      const dock = document.querySelector('.site-header').getBoundingClientRect();
      return [...document.querySelectorAll('.desk-scene .widget,.desk-scene .desk-icon')].filter(i => i.offsetWidth).map(i => { const r = i.getBoundingClientRect(); const x = r.left + r.width / 2; return getComputedStyle(i).opacity === '0' && x >= dock.left - 2 && x <= dock.right + 2; });
    });
    assert.ok(away.every(Boolean), `every item ends in the dock: ${away}`);
    await jump(page, 0);
    await page.waitForTimeout(300);
    assert.ok(await page.$$eval('.desk-scene .desk-icon', items => items.every(i => getComputedStyle(i).opacity === '1')), 'and comes back');
    await close('desk');
  },
  // The words of the first screen are never covered, on fourteen windows.
  async clearance() {
    const { page, close } = await open({ reducedMotion: 'reduce' });
    for (const path of ['/', '/fr']) {
      await page.goto(base + path);
      for (const [width, height] of [[1000, 600], [1024, 768], [1280, 600], [1280, 660], [1280, 720], [1366, 650], [1366, 768], [1440, 600], [1440, 720], [1440, 780], [1440, 900], [1728, 960], [1920, 1080], [2560, 1300]]) {
        await page.setViewportSize({ width, height });
        await page.evaluate(() => document.fonts.ready);
        const gap = await page.evaluate(() => {
          const range = document.createRange();
          const box = element => element.getBoundingClientRect();
          const words = element => { range.selectNodeContents(element); return range.getBoundingClientRect(); };
          const texts = [...[...document.querySelectorAll('.hero .verb, .hero-description')].map(words), box(document.querySelector('.hero>.button'))];
          const others = [...document.querySelectorAll('.desk-scene .widget,.desk-scene .desk-icon,.site-header')].map(box).filter(r => r.width);
          return Math.min(...others.flatMap(o => texts.map(t => Math.max(o.left - t.right, t.left - o.right, o.top - t.bottom, t.top - o.bottom))));
        });
        assert.ok(gap >= 8, `${path} ${width}×${height}: ${Math.round(gap)}px between the words and the desk`);
      }
    }
    await close('clearance');
  },
  // One picture travels between a list and its case; impatient navigation, which
  // skips transitions, stays silent (removed once for that reason, 14 September).
  async pages() {
    const { page, errors, close } = await open({}, () => addEventListener('pagereveal', event => {
      if (!event.viewTransition) return;
      setTimeout(() => { sessionStorage.travel = `${sessionStorage.travel || ''}${location.pathname}:${[...document.querySelectorAll('img')].filter(i => i.style.viewTransitionName === 'work-image').length} `; });
    }));
    await page.goto(`${base}/`);
    await page.locator('.featured-work').scrollIntoViewIfNeeded();
    await page.evaluate(() => document.querySelector('.featured-work').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(500);
    await page.locator('.wall-item').nth(1).click();
    await page.waitForURL('**/work/verne-jewels');
    await page.waitForTimeout(900);
    assert.match(await page.evaluate(() => sessionStorage.travel || ''), /verne-jewels:1/, 'the picture is shared');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('img')].filter(i => i.style.viewTransitionName).length), 0, 'and released afterwards');
    for (let round = 0; round < 2; round += 1) {
      for (let i = 0; i < 5; i += 1) {
        await page.locator('#site-nav a').nth(i).click({ noWaitAfter: true }).catch(() => {});
        await page.waitForTimeout(40 + 35 * i);
      }
      await page.goBack({ waitUntil: 'commit' }).catch(() => {});
      await page.goForward({ waitUntil: 'commit' }).catch(() => {});
    }
    await page.waitForLoadState('load');
    await page.waitForTimeout(600);
    assert.deepEqual(errors, [], 'rapid navigation');
    await close('pages');
  },
  // One selection moves through a list, for the mouse and for the keyboard.
  async rows() {
    const { page, close } = await open();
    await page.goto(`${base}/practice`);
    const list = page.locator('.service-list');
    await page.evaluate(() => document.querySelector('.service-list').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(900);
    const matches = index => page.evaluate(i => {
      const rows = [...document.querySelectorAll('.service-list>a')], cursor = document.querySelector('.service-list>.row-cursor');
      const a = rows[i].getBoundingClientRect(), b = cursor.getBoundingClientRect();
      return rows.findIndex(r => r.classList.contains('is-on')) === i && Math.abs(a.top - b.top) < 1.5 && Math.abs(a.height - b.height) < 1.5 && getComputedStyle(cursor).opacity === '1';
    }, index);
    await list.locator('>a').nth(2).hover(); await page.waitForTimeout(700);
    assert.ok(await matches(2), 'hover');
    await page.mouse.move(5, 5); await page.waitForTimeout(300);
    assert.equal(await list.locator('>a.is-on').count(), 0);
    // A pointer at rest while the list arrives: the highlight waits for the words.
    await page.goto(`${base}/fr/practice`);
    await page.mouse.move(600, 450);
    const bare = await page.evaluate(async () => {
      const box = document.querySelector('.service-list'), cursor = box.querySelector('.row-cursor');
      box.scrollIntoView({ block: 'center', behavior: 'instant' });
      let empty = 0;
      for (const end = performance.now() + 2200; performance.now() < end;) {
        await new Promise(requestAnimationFrame);
        const on = box.querySelector(':scope>a.is-on');
        if (getComputedStyle(cursor).opacity > 0.4 && (!on || getComputedStyle(on.firstElementChild).opacity < 0.95)) empty += 1;
      }
      return empty;
    });
    assert.ok(bare < 4, `the highlight never covers an empty row (${bare} frames)`);
    await page.mouse.move(604, 452); await page.waitForTimeout(500);
    assert.equal(await page.locator('.service-list>a.is-on').count(), 1, 'and comes once they are there');
    await page.goto(`${base}/practice`);
    await page.evaluate(() => document.querySelector('.service-list').scrollIntoView({ block: 'center', behavior: 'instant' }));
    await page.waitForTimeout(900);
    await page.evaluate(() => document.querySelectorAll('.service-list>a')[0].focus({ preventScroll: true }));
    await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.waitForTimeout(700);
    assert.ok(await matches(2), 'keyboard');
    await close('rows');
  },
  // The wave of the player follows the recording, and only while it plays.
  async voice() {
    const { page, close } = await open();
    await page.goto(`${base}/fr`);
    await page.waitForTimeout(1500);
    const bars = () => page.$$eval('.player-wave i', all => all.map(bar => bar.style.scale));
    assert.deepEqual(await bars(), ['', '', '', '', ''], 'still before playing');
    assert.match(await page.getAttribute('[data-audio]', 'data-levels'), /^[0-9a-z]{600,}$/);
    await page.locator('[data-audio-toggle]').click();
    await page.waitForFunction(() => document.querySelector('[data-audio-el]').currentTime > 0.6, null, { timeout: 8000 });
    const heard = new Set();
    for (let i = 0; i < 8; i += 1) { heard.add((await bars()).join()); await page.waitForTimeout(90); }
    assert.ok(heard.size > 5, 'the bars move with the voice');
    await page.locator('[data-audio-toggle]').click();
    await page.waitForTimeout(900);
    assert.deepEqual(await bars(), ['', '', '', '', ''], 'still again when paused');
    await close('voice');
  },
  // An essay keeps its question in view beside the answer, French punctuation
  // never opens a line, and a link to a folded account opens it.
  async reading() {
    const { page, close } = await open();
    await page.goto(`${base}/fr/thinking/holding-a-decision`);
    const first = page.locator('.article-body>section').first();
    await first.evaluate(part => scrollTo({ top: part.getBoundingClientRect().top + scrollY - 20, behavior: 'instant' }));
    await page.waitForTimeout(400);
    const held = await first.evaluate(part => ({ title: part.querySelector('h2').getBoundingClientRect().top, answer: part.querySelector('p').getBoundingClientRect().top }));
    assert.ok(held.title > 100 && held.answer < 40, `the question stays while the answer passes: ${JSON.stringify(held)}`);
    assert.equal(await page.locator('main').evaluate(main => (main.innerText.match(/ [:;?!»]|« /g) || []).length), 0, 'French spaces do not break');
    await page.goto(`${base}/fr/people`);
    const id = await page.locator('.perspective:has(details)').last().getAttribute('id');
    await page.goto(`${base}/fr/people#${id}`);
    await page.reload();
    await page.waitForFunction(target => document.getElementById(target).querySelector('details').open, id, { timeout: 4000 });
    await close('reading');
  },
  // Every word is on the page without a script, and on paper.
  async plain() {
    const { page, close } = await open({ javaScriptEnabled: false });
    for (const path of ['/', '/fr', '/fr/work/selvaggi', '/practice/brand-audit-consultant', '/fr/about', '/start']) {
      const response = await page.goto(base + path);
      assert.equal(response.status(), 200, path);
      const hidden = await page.locator('main :is(h1,h2,h3,p,blockquote,li)').evaluateAll(all => all.filter(e => e.getClientRects().length && !e.closest('[aria-hidden="true"]')).filter(e => { for (let n = e; n; n = n.parentElement) if (getComputedStyle(n).opacity !== '1' && !n.closest('.fork-option,.scene-intro')) return true; return false; }).length);
      assert.equal(hidden, 0, `${path}: every text is visible without a script`);
    }
    await close('plain');
    const paper = await open();
    await paper.page.goto(`${base}/`);
    await paper.page.waitForTimeout(400);
    await paper.page.emulateMedia({ media: 'print' });
    const printed = await paper.page.evaluate(() => ({ scene: document.querySelector('[data-scene]').offsetHeight, faded: [...document.querySelectorAll('main :is(h1,h2,h3,p)')].filter(e => e.getClientRects().length && getComputedStyle(e).opacity === '0').length }));
    assert.ok(printed.scene < 700 && printed.faded === 0, JSON.stringify(printed));
    await paper.close('print');
  }
};

const only = process.argv.slice(2);
const names = Object.keys(checks).filter(name => !only.length || only.includes(name));
const failures = [];
try {
  await Promise.all(names.map(async name => {
    try { await checks[name](); console.log(`ok   ${name}`); }
    catch (error) { failures.push(name); console.log(`FAIL ${name}: ${error.message.split('\n').slice(0, 12).join('\n')}`); }
  }));
} finally { await browser.close(); }
if (failures.length) process.exit(1);
console.log('PASS: scene, fallback, desk, clearance, page transitions, rows, voice, reading, no script and print.');
