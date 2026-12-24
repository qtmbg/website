// The desktop's behaviour. Progressive enhancement only: every page reads
// whole without this file. No navigation is intercepted, nothing plays on its
// own, and nothing is sent anywhere. Owner direction, 4 October 2026; movement
// rebuilt on 24 December 2026 around one idea: several states settle into one.
const root = document.documentElement;
const lang = root.lang === 'fr' ? 'fr' : 'en';
const locale = lang === 'fr' ? 'fr-FR' : 'en-US';
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const desk = matchMedia('(min-width: 1000px)');

/* ------------------------------------------------------------ live time */
// The menu bar, the clock and both calendars show the visitor's own time and
// change once a minute, as a desktop clock does.
const menubarClock = document.querySelector('[data-menubar-clock]');
const hourHand = document.querySelector('[data-clock] .hand-hour');
const minuteHand = document.querySelector('[data-clock] .hand-minute');
const calendar = document.querySelector('[data-calendar]');
const calendarTile = document.querySelector('.site-header .contact-link');
const format = options => new Intl.DateTimeFormat(locale, options);
const dayMonth = format({ weekday: 'short', month: 'short', day: 'numeric' });
const clockTime = format({ hour: 'numeric', minute: '2-digit' });
const weekdayLong = format({ weekday: 'long' });
const weekdayShort = format({ weekday: 'short' });
const weekdayNarrow = format({ weekday: 'narrow' });
let tick = 0;

function monthGrid(now) {
  // Weeks start on Sunday in English and on Monday in French.
  const first = lang === 'fr' ? 1 : 0;
  const cells = [];
  for (let i = 0; i < 7; i += 1) cells.push(`<span>${weekdayNarrow.format(new Date(2026, 1, 1 + ((first + i) % 7)))}</span>`);
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const offset = (start.getDay() - first + 7) % 7;
  const length = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  for (let i = 0; i < offset; i += 1) cells.push('<span></span>');
  for (let d = 1; d <= length; d += 1) cells.push(`<span${d === now.getDate() ? ' class="is-today"' : ''}>${d}</span>`);
  return cells.join('');
}

function paintTime() {
  const now = new Date();
  if (menubarClock) menubarClock.textContent = `${dayMonth.format(now)}  ${clockTime.format(now)}`;
  if (hourHand && minuteHand) {
    const minutes = now.getMinutes();
    hourHand.style.setProperty('--a', `${((now.getHours() % 12) + minutes / 60) * 30}deg`);
    minuteHand.style.setProperty('--a', `${minutes * 6}deg`);
    document.querySelector('[data-clock] .hand-second')?.style.setProperty('--a', `${now.getSeconds() * 6}deg`);
  }
  if (calendar) {
    calendar.querySelector('[data-cal-day]').textContent = weekdayLong.format(now);
    calendar.querySelector('[data-cal-date]').textContent = String(now.getDate());
    calendar.querySelector('[data-cal-grid]').innerHTML = monthGrid(now);
  }
  if (calendarTile) {
    calendarTile.dataset.day = weekdayShort.format(now).replace('.', '');
    calendarTile.dataset.date = String(now.getDate());
  }
}
function scheduleTime() {
  clearTimeout(tick);
  if (document.hidden) return;
  paintTime();
  const now = new Date();
  tick = setTimeout(scheduleTime, (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 30);
}

/* ------------------------------------------------------------------ dock */
// Magnification as in the reference: every tile within 100px of the pointer
// grows towards 60px on an overdamped spring, the bar grows with it, the page
// does not move. Mouse only; off when reduced motion is requested.
const dock = document.querySelector('.site-header');
const tiles = dock ? [...dock.querySelectorAll('.wordmark, #site-nav a, .language-link, .contact-link')] : [];
const REST = 40, PEAK = 60, RANGE = 100, K = 180, C = 13, M = 0.1;
const springs = tiles.map(el => ({ el, x: REST, v: 0 }));
let pointerX = Infinity;
let raf = 0;
let last = 0;

const tip = document.createElement('div');
tip.className = 'dock-tip';
tip.setAttribute('aria-hidden', 'true');
tip.hidden = true;
let tipFor = null;

function placeTip() {
  if (!tipFor) return;
  const box = tipFor.getBoundingClientRect();
  const below = box.top < innerHeight / 2;
  tip.style.left = `${box.left + box.width / 2 - tip.offsetWidth / 2}px`;
  tip.style.top = `${below ? box.bottom + 11.5 : box.top - 36}px`;
}
function showTip(el) {
  if (!el?.dataset.tip || dock.classList.contains('menu-open')) return;
  tipFor = el;
  tip.textContent = el.dataset.tip;
  tip.hidden = false;
  placeTip();
}
function hideTip(el) {
  if (el && el !== tipFor) return;
  tipFor = null;
  tip.hidden = true;
}

function magnifies() { return !reduce.matches && desk.matches; }
function step(now) {
  const dt = Math.min(0.05, (now - (last || now)) / 1000 || 1 / 60);
  last = now;
  let moving = false;
  let tallest = REST;
  for (const s of springs) {
    let goal = REST;
    if (pointerX !== Infinity) {
      const box = s.el.getBoundingClientRect();
      goal = REST + (PEAK - REST) * Math.max(0, 1 - Math.abs(pointerX - (box.left + box.width / 2)) / RANGE);
    }
    const n = Math.max(1, Math.ceil(dt / 0.004));
    for (let i = 0; i < n; i += 1) {
      const h = dt / n;
      const a = (-K * (s.x - goal) - C * s.v) / M;
      s.v += a * h;
      s.x += s.v * h;
    }
    if (Math.abs(s.x - goal) > 0.01 || Math.abs(s.v) > 0.5) moving = true;
    else { s.x = goal; s.v = 0; }
    s.el.style.width = s.el.style.height = `${s.x.toFixed(2)}px`;
    tallest = Math.max(tallest, s.x);
  }
  dock.style.setProperty('--bar-h', `${(tallest + 18).toFixed(2)}px`);
  placeTip();
  if (moving) raf = requestAnimationFrame(step);
  else {
    raf = 0;
    last = 0;
    if (pointerX === Infinity) resetTiles();
  }
}
function kick() { if (!raf) raf = requestAnimationFrame(step); }
// Something from the desk has just been put away in this tile.
function receive(el) {
  const spring = springs.find(s => s.el === el);
  if (!spring || !magnifies()) return;
  spring.v += 1500;
  kick();
}
function resetTiles() {
  cancelAnimationFrame(raf);
  raf = 0;
  last = 0;
  for (const s of springs) { s.x = REST; s.v = 0; s.el.style.removeProperty('width'); s.el.style.removeProperty('height'); }
  dock?.style.removeProperty('--bar-h');
}
if (dock) {
  document.body.append(tip);
  dock.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !magnifies()) return;
    pointerX = event.clientX;
    kick();
  });
  dock.addEventListener('pointerleave', () => {
    if (pointerX === Infinity) return;
    pointerX = Infinity;
    kick();
  });
  for (const el of tiles) {
    el.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') showTip(el); });
    el.addEventListener('pointerleave', () => hideTip(el));
    el.addEventListener('focus', () => { if (el.matches(':focus-visible')) showTip(el); });
    el.addEventListener('blur', () => hideTip(el));
  }
  addEventListener('scroll', () => placeTip(), { passive: true });
}

/* ------------------------------------------------------------ the player */
// The personal audio introduction. One real recording per language, chosen at
// build time. Nothing plays on its own: play/pause, seeking and the elapsed and
// total times are added here. The language link reloads the page, so a change of
// language starts from a paused player at the right recording.
const audioWidget = document.querySelector('[data-audio]');
if (audioWidget) {
  const audio = audioWidget.querySelector('[data-audio-el]');
  const toggle = audioWidget.querySelector('[data-audio-toggle]');
  const seek = audioWidget.querySelector('[data-audio-seek]');
  const elapsed = audioWidget.querySelector('[data-audio-current]');
  const total = audioWidget.querySelector('[data-audio-duration]');
  const names = lang === 'fr'
    ? { play: 'Écouter la présentation', pause: 'Mettre la présentation en pause' }
    : { play: 'Play the introduction', pause: 'Pause the introduction' };
  const clock = value => { const s = Math.max(0, Math.floor(value || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
  const paint = () => {
    const duration = audio.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    const pct = (audio.currentTime / duration) * 100;
    seek.value = String(pct);
    seek.style.setProperty('--p', `${pct}%`);
    elapsed.textContent = clock(audio.currentTime);
  };
  audio.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(audio.duration) && audio.duration > 0) { total.textContent = clock(audio.duration); seek.disabled = false; }
  });
  audio.addEventListener('timeupdate', paint);
  audio.addEventListener('play', () => { toggle.setAttribute('aria-pressed', 'true'); toggle.setAttribute('aria-label', names.pause); });
  audio.addEventListener('pause', () => { toggle.setAttribute('aria-pressed', 'false'); toggle.setAttribute('aria-label', names.play); });
  audio.addEventListener('ended', () => { audio.currentTime = 0; paint(); });
  audio.addEventListener('error', () => { toggle.disabled = true; seek.disabled = true; });
  toggle.addEventListener('click', () => { if (audio.paused) audio.play().catch(() => {}); else audio.pause(); });

  // The wave follows the voice: the recording's own loudness, measured once
  // (scripts/audio-levels.mjs) and read at the position being played. The
  // middle bar speaks first and its neighbours follow.
  const bars = [...audioWidget.querySelectorAll('.player-wave i')];
  const levels = audioWidget.dataset.levels || '';
  const still = [0.36, 0.72, 1, 0.58, 0.28], reachOf = [0.66, 0.88, 1, 0.84, 0.6], late = [2, 1, 0, 1, 3];
  const heights = [...still];
  let waving = 0;
  let last = 0;
  function wave(now) {
    waving = 0;
    const speaking = !audio.paused && !audio.ended && !reduce.matches;
    const follow = 1 - Math.exp(-Math.min(0.05, (now - last) / 1000) * 20);
    last = now;
    let settled = true;
    bars.forEach((bar, i) => {
      const loud = parseInt(levels[Math.max(0, Math.floor(audio.currentTime / 0.08) - late[i])] || '0', 36) / 35;
      const goal = speaking ? 0.14 + 0.86 * reachOf[i] * loud : still[i];
      heights[i] += (goal - heights[i]) * follow;
      if (Math.abs(goal - heights[i]) > 0.004) settled = false;
      bar.style.scale = `1 ${(heights[i] / still[i]).toFixed(3)}`;
    });
    if (speaking || !settled) waving = requestAnimationFrame(wave);
    else bars.forEach(bar => bar.style.removeProperty('scale'));
  }
  if (levels) for (const change of ['play', 'pause', 'ended']) audio.addEventListener(change, () => { if (!waving) { last = performance.now(); waving = requestAnimationFrame(wave); } });
  seek.addEventListener('input', () => {
    const duration = audio.duration;
    if (!Number.isFinite(duration) || duration <= 0) return;
    audio.currentTime = (Number(seek.value) / 100) * duration;
    elapsed.textContent = clock(audio.currentTime);
  });
}

/* --------------------------------------------------------- the desktop */
// Widgets and folders move with a mouse or pen: a 3px threshold, the pressed
// item comes to the front, and it stays where it is put down. Thrown, it glides
// and rebounds softly on the edge of the board. A press without movement is an
// ordinary click. Positions are not kept: a new visit starts with a tidy desk.
const board = document.querySelector('.desktop');
const deskScene = board?.querySelector('.desk-scene');
const movable = [...document.querySelectorAll('.desk-scene .widget, .desk-scene .desk-icon')];
const order = [];
const offset = item => { const [x = 0, y = 0] = (item.style.translate || '0px 0px').split(' ').map(parseFloat); return { x, y }; };
const put = (item, x, y) => { item.style.translate = `${x.toFixed(1)}px ${y.toFixed(1)}px`; };

// How far an item may travel before it meets the edge of the board.
function limits(item) {
  const area = board.getBoundingClientRect();
  const { x, y } = offset(item);
  const box = { left: item.offsetLeft, top: item.offsetTop, width: item.offsetWidth, height: item.offsetHeight };
  // offsetLeft and offsetTop are free of transforms, whatever the scroll does.
  const home = { left: area.left + box.left, top: area.top + box.top };
  return { x, y, minX: area.left - home.left, maxX: area.right - box.width - home.left, minY: area.top - home.top, maxY: area.bottom - box.height - home.top };
}

for (const item of movable) {
  let start = null;
  let moved = false;
  let glide = 0;
  let trail = [];
  item.addEventListener('pointerdown', event => {
    // The player's slider keeps its own drag.
    if (!desk.matches || event.button !== 0 || event.pointerType === 'touch' || event.target.closest('input')) return;
    cancelAnimationFrame(glide);
    const { x, y } = offset(item);
    start = { px: event.clientX, py: event.clientY, x, y, id: event.pointerId, edge: limits(item) };
    trail = [];
    moved = false;
    const at = order.indexOf(item);
    if (at >= 0) order.splice(at, 1);
    order.push(item);
    order.forEach((el, i) => { el.style.zIndex = String(21 + i); });
    // Followed on the window: a quick hand leaves the item before its first move.
    addEventListener('pointermove', follow);
    addEventListener('pointerup', release);
    addEventListener('pointercancel', release);
  });
  const follow = event => {
    if (!start || event.pointerId !== start.id) return;
    const dx = event.clientX - start.px;
    const dy = event.clientY - start.py;
    if (!moved && Math.hypot(dx, dy) < 3) return;
    if (!moved) { moved = true; item.setPointerCapture(event.pointerId); item.classList.add('is-dragging'); }
    const { minX, maxX, minY, maxY } = start.edge;
    put(item, Math.min(Math.max(start.x + dx, minX), maxX), Math.min(Math.max(start.y + dy, minY), maxY));
    trail.push({ x: event.clientX, y: event.clientY, t: event.timeStamp });
    if (trail.length > 6) trail.shift();
  };
  const release = event => {
    if (!start || event.pointerId !== start.id) return;
    removeEventListener('pointermove', follow);
    removeEventListener('pointerup', release);
    removeEventListener('pointercancel', release);
    item.classList.remove('is-dragging');
    const edge = start.edge;
    start = null;
    if (!moved) return;
    aim(item);
    // Only a real throw glides: the hand must still be moving as it lets go.
    const last = trail.at(-1), first = trail.find(point => last && last.t - point.t < 110);
    if (!last || !first || first === last || event.timeStamp - last.t > 70 || reduce.matches) return;
    let vx = (last.x - first.x) / (last.t - first.t) * 1000;
    let vy = (last.y - first.y) / (last.t - first.t) * 1000;
    const speed = Math.hypot(vx, vy);
    if (speed < 420) return;
    const cap = Math.min(1, 2600 / speed);
    vx *= cap; vy *= cap;
    let { x, y } = offset(item);
    let before = performance.now();
    const move = now => {
      const dt = Math.min(0.032, (now - before) / 1000);
      before = now;
      x += vx * dt; y += vy * dt;
      if (x < edge.minX || x > edge.maxX) { x = Math.min(Math.max(x, edge.minX), edge.maxX); vx *= -0.42; }
      if (y < edge.minY || y > edge.maxY) { y = Math.min(Math.max(y, edge.minY), edge.maxY); vy *= -0.42; }
      const drag = Math.exp(-dt * 5.2);
      vx *= drag; vy *= drag;
      put(item, x, y);
      if (Math.hypot(vx, vy) > 14) glide = requestAnimationFrame(move);
      else aim(item);
    };
    glide = requestAnimationFrame(move);
  };
  // A drag that ends over a link must not follow it.
  item.addEventListener('click', event => {
    if (!moved || event.detail === 0) return;
    event.preventDefault();
    event.stopPropagation();
    moved = false;
  }, true);
}

// Every object on the desk belongs to a tile of the dock: projects to Work, the
// method to Practice, the calendar to the conversation. Leaving the page puts
// each one away where it can be found again (keyframes `tidy`, desktop.css).
const tileFor = item => {
  const href = item.getAttribute('href') || '';
  if (item.matches('.widget-clock')) return dock.querySelector('.contact-link');
  if (item.matches('.widget-player')) return dock.querySelector('#site-nav a:last-child');
  if (item.matches('.widget-apps')) return dock.querySelector('.wordmark');
  const links = [...dock.querySelectorAll('#site-nav a, .contact-link')];
  return links.find(link => { const base = link.getAttribute('href'); return href === base || href.startsWith(`${base}/`); }) || dock.querySelector('.wordmark');
};
const putAway = [];
function aim(item) {
  const tile = tileFor(item);
  const { x, y } = offset(item);
  const from = { x: item.offsetLeft + item.offsetWidth / 2 + x, y: item.offsetTop + item.offsetHeight / 2 + y };
  // Both sit on the same page: the board starts at the top, the dock rests on it.
  const to = { x: tile.offsetLeft + dock.offsetLeft + tile.offsetWidth / 2, y: dockRest + 9 + REST / 2 };
  item.style.setProperty('--dx', `${(to.x - from.x).toFixed(1)}px`);
  item.style.setProperty('--dy', `${(to.y - from.y).toFixed(1)}px`);
}
let dockRest = 0;
function place() {
  if (!board || !dock || !desk.matches) { deskScene?.classList.remove('is-placed'); return; }
  dockRest = board.offsetHeight - 128;
  putAway.length = 0;
  // Nearest to the dock leaves first, so nothing crosses what is still there.
  const visible = movable.filter(item => item.offsetWidth);
  const ranked = visible.map(item => ({ item, y: item.offsetTop + item.offsetHeight })).sort((a, b) => b.y - a.y);
  const height = innerHeight;
  ranked.forEach(({ item }, i) => {
    const from = height * (0.05 + 0.24 * (i / Math.max(1, ranked.length - 1)));
    const to = from + height * 0.3;
    item.style.setProperty('--from', `${from.toFixed(0)}px`);
    item.style.setProperty('--to', `${to.toFixed(0)}px`);
    aim(item);
    putAway.push({ tile: tileFor(item), at: to - height * 0.02, done: scrollY > to });
  });
  deskScene.classList.add('is-placed');
}
if (board && CSS.supports('animation-timeline: scroll()')) {
  addEventListener('scroll', () => {
    if (!desk.matches || reduce.matches) return;
    board.classList.toggle('is-leaving', scrollY > 8);
    for (const entry of putAway) {
      const now = scrollY > entry.at;
      if (now && !entry.done) receive(entry.tile);
      entry.done = now;
    }
  }, { passive: true });
}

// A press on the empty board draws a selection, and folders answer to it.
if (board) {
  const marquee = document.createElement('div');
  marquee.className = 'marquee';
  marquee.hidden = true;
  marquee.setAttribute('aria-hidden', 'true');
  board.append(marquee);
  const icons = movable.filter(item => item.matches('.desk-icon'));
  let origin = null;
  board.addEventListener('pointerdown', event => {
    icons.forEach(icon => icon.classList.remove('is-selected'));
    if (!desk.matches || event.pointerType !== 'mouse' || event.button !== 0) return;
    if (event.target !== board && !event.target.matches('.hero, .desk-scene')) return;
    const area = board.getBoundingClientRect();
    origin = { x: event.clientX - area.left, y: event.clientY - area.top, id: event.pointerId };
    board.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  board.addEventListener('pointermove', event => {
    if (!origin || event.pointerId !== origin.id) return;
    const area = board.getBoundingClientRect();
    const x = Math.min(Math.max(event.clientX - area.left, 0), area.width), y = Math.min(Math.max(event.clientY - area.top, 0), area.height);
    const box = { left: Math.min(x, origin.x), top: Math.min(y, origin.y), right: Math.max(x, origin.x), bottom: Math.max(y, origin.y) };
    marquee.hidden = false;
    marquee.style.translate = `${box.left}px ${box.top}px`;
    marquee.style.width = `${box.right - box.left}px`;
    marquee.style.height = `${box.bottom - box.top}px`;
    for (const icon of icons) {
      const r = icon.getBoundingClientRect();
      const inside = r.left - area.left < box.right && r.right - area.left > box.left && r.top - area.top < box.bottom && r.bottom - area.top > box.top;
      icon.classList.toggle('is-selected', inside);
    }
  });
  const drop = event => { if (origin && event.pointerId === origin.id) { origin = null; marquee.hidden = true; } };
  board.addEventListener('pointerup', drop);
  board.addEventListener('pointercancel', drop);
}
desk.addEventListener('change', () => { movable.forEach(item => { item.style.removeProperty('translate'); item.style.removeProperty('z-index'); }); place(); });
document.querySelectorAll('.desk-scene :is(.widget,.desk-icon)').forEach((el, i) => el.style.setProperty('--n', i));
place();
let settling = 0;
addEventListener('resize', () => { clearTimeout(settling); settling = setTimeout(place, 120); });

/* ------------------------------------------------------ prints and notes */
// A pile that opens into a wall: each print starts from the middle of its own
// wall, slightly turned, and the scroll lays it down (keyframes `unpile`).
const piles = [...document.querySelectorAll('.featured-work, .home-testimonials')];
function pile() {
  for (const wall of piles) {
    const box = { width: wall.offsetWidth, height: wall.offsetHeight };
    const prints = [...wall.children];
    const dealt = wall.matches('.home-testimonials');
    prints.forEach((print, i) => {
      const x = box.width / 2 - (print.offsetLeft - wall.offsetLeft + print.offsetWidth / 2);
      const y = Math.min(box.height * 0.3, print.offsetHeight * 1.1) - (print.offsetTop - wall.offsetTop + print.offsetHeight / 2);
      const turn = ((i * 47) % 17) - 8;
      print.style.setProperty('--px', `${(x * (dealt ? 0.94 : 0.9)).toFixed(0)}px`);
      print.style.setProperty('--py', dealt ? '0px' : `${(y * 0.9).toFixed(0)}px`);
      print.style.setProperty('--pr', `${dealt ? (i - 1) * 5 : turn}deg`);
      print.style.setProperty('--ps', dealt ? '.94' : '.9');
      print.style.zIndex = String(prints.length - i);
    });
    wall.classList.add('is-piled');
  }
}

/* --------------------------------------------------- one selection, moving */
// Lists carry a single highlight that travels from row to row, for the mouse
// and for the keyboard alike.
for (const list of document.querySelectorAll('.essay-list, .service-list')) {
  const cursor = document.createElement('span');
  cursor.className = 'row-cursor';
  cursor.setAttribute('aria-hidden', 'true');
  list.append(cursor);
  const rows = [...list.children].filter(child => child.matches('a'));
  const choose = row => {
    rows.forEach(other => other.classList.toggle('is-on', other === row));
    cursor.classList.toggle('is-on', Boolean(row));
    if (!row) return;
    // The first choice appears in place; the next ones travel.
    if (!cursor.dataset.live) { cursor.style.transition = 'opacity .2s'; requestAnimationFrame(() => requestAnimationFrame(() => cursor.style.removeProperty('transition'))); }
    cursor.dataset.live = 'true';
    cursor.style.setProperty('--y', `${row.offsetTop}px`);
    cursor.style.setProperty('--h', `${row.offsetHeight}px`);
  };
  const clear = () => { choose(null); delete cursor.dataset.live; };
  // A row still arriving under the pointer has no words to highlight yet: it is
  // chosen as soon as they are there.
  const settled = row => !(root.classList.contains('motion-ready') && row.matches('[data-row]:not(.is-revealed)')) && !row.firstElementChild?.getAnimations().some(animation => animation.playState === 'running');
  rows.forEach(row => {
    const point = event => { if (event.pointerType === 'mouse' && !row.classList.contains('is-on') && settled(row)) choose(row); };
    row.addEventListener('pointerenter', point);
    row.addEventListener('pointermove', point);
    row.addEventListener('animationend', () => { if (row.matches(':hover') && matchMedia('(hover: hover)').matches && settled(row)) choose(row); });
    row.addEventListener('focus', () => { if (row.matches(':focus-visible')) choose(row); });
    row.addEventListener('blur', () => { if (!list.matches(':hover')) clear(); });
  });
  list.addEventListener('pointerleave', clear);
}
// The choice at the foot of the page fills from the point of entry.
for (const option of document.querySelectorAll('.fork-option')) {
  option.addEventListener('pointerenter', event => {
    const box = option.getBoundingClientRect();
    option.style.setProperty('--fx', `${event.clientX - box.left}px`);
    option.style.setProperty('--fy', `${event.clientY - box.top}px`);
  });
}

/* --------------------------------------------------------- the statement */
// Words are wrapped only to be lit one after the other; the sentence, its
// spaces and its reading order stay the same.
const statement = document.querySelector('body[data-page="home"] .window .prose > p:first-child');
if (statement && CSS.supports('animation-timeline: view()')) {
  const parts = statement.textContent.split(/(\s+)/);
  const count = parts.filter(part => part.trim()).length;
  let i = 0;
  statement.replaceChildren(...parts.map(part => {
    if (!part.trim()) return document.createTextNode(part);
    const word = document.createElement('span');
    word.textContent = part;
    word.style.setProperty('--i', (i++ / count).toFixed(3));
    return word;
  }));
  statement.classList.add('is-read');
}

// A link to a folded account opens it.
function unfold() {
  const target = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  const folded = target && (target.matches('details') ? target : target.querySelector('details.profile-full'));
  if (folded) folded.open = true;
}
addEventListener('hashchange', unfold);
unfold();

/* ----------------------------------------------------------- the collapse */
// Loaded as it comes near, so the first screen never waits for it.
const collapse = document.querySelector('[data-scene]');
let mounted = false;
function stageCollapse() {
  if (!collapse || mounted || reduce.matches) return;
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || mounted) return;
    near.disconnect();
    mounted = true;
    import('/assets/collapse.mjs').then(scene => scene.mount(collapse, { reduce, lang })).catch(() => collapse.classList.add('is-still'));
  }, { rootMargin: '150% 0px' });
  near.observe(collapse);
}

/* --------------------------------------------------------------- reveals */
// Each kind of thing arrives in its own way, once: titles resolve, windows
// open, rows are ruled, tiles are stamped (desktop.css, "motion").
const kinds = {
  resolve: '.section-heading h2, .section>h2, .split>h2, .founder-visual-column>h2, .scene-intro h2, .related h2',
  window: '.window',
  row: '.essay-list>a, .service-list>a, .history-list>article:not(.visual-territory), .career-list>li, .faq-item',
  tile: '.desk-scene .widget, .desk-scene .desk-icon, .visual-territory, .format-list>article, .method-grid>article, .lab-card, .quote-grid>figure, .contact-line'
};
const revealSelector = Object.values(kinds).join(',');
let observer;
// What was painted before this script ran stays as it is: nothing already seen
// is hidden again to be revealed.
let first = true;
const late = performance.now() > 2300;
function configure() {
  observer?.disconnect();
  const motion = !reduce.matches && 'IntersectionObserver' in window;
  root.classList.toggle('motion-ready', motion);
  if (!motion) resetTiles();
  // On a wide board the desk has its own arrival (desktop.css, `arrive`).
  const skip = `body[data-page="practice-method"] .method-grid, .motion-ready .collapse-scene:not(.is-still)${desk.matches ? ', .desk-scene' : ''}`;
  const targets = [...document.querySelectorAll(revealSelector)].filter(el => !el.closest(skip));
  if (!motion) {
    targets.forEach(el => { el.classList.add('is-revealed'); for (const kind of Object.keys(kinds)) el.removeAttribute(`data-${kind}`); });
    return;
  }
  observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!isIntersecting && boundingClientRect.top > 0) continue;
      target.classList.add('is-revealed');
      observer.unobserve(target);
    }
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });
  const seen = new Set(first ? targets.filter(el => { const { top, bottom } = el.getBoundingClientRect(); return top < innerHeight && bottom > 0 && (late || !el.closest('.desk-scene')); }) : []);
  first = false;
  for (const el of targets) {
    if (seen.has(el)) el.classList.add('is-revealed');
    if (el.classList.contains('is-revealed')) continue;
    const kind = Object.keys(kinds).find(name => el.matches(kinds[name]));
    const siblings = [...el.parentElement.children].filter(child => child.matches(kinds[kind]));
    el.style.setProperty('--delay', `${Math.min(Math.max(siblings.indexOf(el), 0), 6) * 70}ms`);
    el.setAttribute(`data-${kind}`, '');
    observer.observe(el);
  }
}

/* ------------------------------------------------------------ the brief */
document.querySelectorAll('.brief-form textarea,.brief-form input').forEach(field => {
  field.addEventListener('input', () => { field.dataset.filled = String(Boolean(field.value.trim())); });
});

/* ---------------------------------------------------------------- wiring */
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearTimeout(tick);
  else scheduleTime();
});
reduce.addEventListener('change', configure);
desk.addEventListener('change', resetTiles);
addEventListener('pageshow', scheduleTime);
configure();
deskScene?.classList.toggle('is-late', late);
deskScene?.classList.add('is-ready');
pile();
addEventListener('load', pile, { once: true });
addEventListener('resize', () => { clearTimeout(pile.wait); pile.wait = setTimeout(pile, 150); });
stageCollapse();
reduce.addEventListener('change', stageCollapse);
scheduleTime();
