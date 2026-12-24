// The Collapse, performed.
//
// The four marks of the method, drawn at full size by the same 9,216 squares:
//   Observe   three grids laid over one another at the mark's own angles, and
//             loose dust between them. A lens straightens whatever it looks at.
//   Collapse  the grids fall into step and lock into a single acid square.
//   Build     the square becomes the ground; its pieces build a working page.
//   Hold      the same choice in every format. Push it: it comes back.
//
// Nothing is lost between two states: every square of one is a square of the
// next. The page's own scroll moves time, so the visitor holds the playhead.
// Decoration only. The words live in the page; without WebGL 2, without this
// file, or under reduced motion, they read as an ordinary section.

const SIDE = 96;
const COUNT = SIDE * SIDE;
const PAGE = [128, 72];
const SPREAD = [146, 92];
const TAU = Math.PI * 2;

const INK = [27, 37, 43], BLUE = [49, 88, 223], ACID = [232, 250, 100], PAPER = [244, 246, 248], WHITE = [255, 255, 255], MUTED = [89, 102, 110];
const css = c => `rgb(${c.join(' ')})`;
const unit = c => c.map(v => v / 255);

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const span = (p, a, b) => clamp((p - a) / (b - a));
const smooth = x => x * x * x * (x * (x * 6 - 15) + 10);
const accelerate = x => x * x * x;

// Where each thing happens along the section, 0 to 1. Every state gets a rest
// long enough to read its sentence; every passage gets the room to be watched.
const CUTS = {
  first: [0.17, 0.32], second: [0.43, 0.6], third: [0.72, 0.87],
  blue: [0.235, 0.315], acid: [0.435, 0.52], ink: [0.73, 0.815],
  words: [[-1, 0.215], [0.32, 0.44], [0.545, 0.735], [0.82, 2]],
  rests: [0.06, 0.375, 0.66, 0.96]
};

/* --------------------------------------------------------------- pictures */
// Small drawings, one pixel for each square. Drawn large, then averaged down,
// so type keeps its shape at this size.
function draw([w, h], paint) {
  const scale = 6;
  const big = new OffscreenCanvas(w * scale, h * scale);
  const pen = big.getContext('2d');
  pen.scale(scale, scale);
  paint(pen);
  const small = new OffscreenCanvas(w, h);
  const out = small.getContext('2d', { willReadFrequently: true });
  out.imageSmoothingQuality = 'high';
  out.drawImage(big, 0, 0, w, h);
  return out.getImageData(0, 0, w, h).data;
}

const box = (pen, colour, x, y, w, h, r = 0) => {
  pen.fillStyle = css(colour);
  pen.beginPath();
  pen.roundRect(x, y, w, h, r);
  pen.fill();
};
const type = (pen, colour, text, x, y, size) => {
  pen.fillStyle = css(colour);
  pen.font = `800 ${size}px "Bricolage Grotesque", Arial, sans-serif`;
  pen.letterSpacing = `${-size * 0.045}px`;
  pen.textBaseline = 'alphabetic';
  pen.fillText(text, x, y);
};
// The identity everything carries: the one acid square on blue.
const chosen = (pen, x, y, w, h, r = 0, share = 0.42) => {
  box(pen, BLUE, x, y, w, h, r);
  const side = Math.round(Math.min(w, h) * share);
  box(pen, ACID, Math.round(x + (w - side) / 2), Math.round(y + (h - side) / 2), side, side);
};

const words = lang => (lang === 'fr' ? ['Le', 'voici.'] : ['Here', 'it is.']);

function thePage(lang) {
  const [one, two] = words(lang);
  return draw(PAGE, pen => {
    box(pen, WHITE, 0, 0, 128, 72, 4);
    box(pen, [225, 231, 237], 0, 0, 128, 8, [4, 4, 0, 0]);
    box(pen, BLUE, 4, 3, 2, 2); box(pen, ACID, 8, 3, 2, 2); box(pen, INK, 12, 3, 2, 2);
    type(pen, INK, one, 7, 27, 20);
    type(pen, INK, two, 7, 44, 20);
    box(pen, [176, 188, 196], 8, 50, 46, 2); box(pen, [205, 212, 217], 8, 54, 34, 2);
    box(pen, BLUE, 8, 60, 28, 7, 3.5); box(pen, WHITE, 14, 63, 16, 1);
    chosen(pen, 77, 14, 44, 52, 2);
  });
}

function theFormats(lang) {
  const [one, two] = words(lang);
  return draw(SPREAD, pen => {
    // the icon and the folder
    chosen(pen, 8, 2, 20, 20, 5, 0.44);
    box(pen, [41, 74, 188], 38, 3, 12, 7, 2); box(pen, [41, 74, 188], 38, 6, 28, 16, 2); box(pen, BLUE, 38, 9, 28, 13, 2);
    // the site
    box(pen, WHITE, 0, 30, 68, 42, 3); box(pen, [225, 231, 237], 0, 30, 68, 6, [3, 3, 0, 0]);
    box(pen, BLUE, 3, 32, 2, 2); box(pen, ACID, 6, 32, 2, 2); box(pen, INK, 9, 32, 2, 2);
    type(pen, INK, one, 5, 49, 12); type(pen, INK, two, 5, 59, 12);
    box(pen, BLUE, 5, 64, 16, 5, 2.5);
    chosen(pen, 40, 40, 24, 28, 1);
    // the banner
    box(pen, ACID, 0, 80, 68, 11); box(pen, BLUE, 3, 83, 5, 5); box(pen, INK, 12, 84, 28, 3, 1.5);
    // the poster
    box(pen, ACID, 76, 2, 36, 48);
    type(pen, INK, one, 80, 15, 12.5); type(pen, INK, two, 80, 25.5, 12.5);
    box(pen, BLUE, 80, 31, 15, 15);
    // the card
    box(pen, BLUE, 76, 58, 36, 22, 2); type(pen, WHITE, two, 80, 74, 11); box(pen, ACID, 102, 62, 6, 6);
    // the phone
    box(pen, WHITE, 120, 10, 26, 46, 5);
    chosen(pen, 123, 14, 20, 20, 2);
    type(pen, INK, two, 123.5, 44, 7.5);
    box(pen, BLUE, 123, 47, 20, 5, 2.5);
    // the post
    box(pen, WHITE, 120, 64, 26, 26); box(pen, ACID, 123, 67, 20, 20); box(pen, BLUE, 128, 72, 10, 10);
  });
}

// Cells that carry colour, column by column, so that two pictures read in the
// same order hand their squares over without crossing the whole stage.
function cells(data, [w, h]) {
  const out = [];
  for (let x = 0; x < w; x += 1) {
    for (let y = 0; y < h; y += 1) {
      const i = (y * w + x) * 4;
      if (data[i + 3] > 110) out.push([x - (w - 1) / 2, y - (h - 1) / 2, data[i], data[i + 1], data[i + 2]]);
    }
  }
  return out;
}

/* ----------------------------------------------------------------- shaders */
const SQUARES = `#version 300 es
precision highp float;
layout(location=0) in vec2 corner;
layout(location=1) in vec4 grid;    // observe: column, row, which grid
layout(location=2) in vec4 firm;    // collapse x,y  ·  page x,y
layout(location=3) in vec4 kept;    // formats x,y  ·  shown there  ·  shown in the page
layout(location=4) in vec4 inPage;
layout(location=5) in vec4 inFormat;
layout(location=6) in vec4 chance;
uniform vec2 view, middle;
uniform vec3 passage;               // the three passages, 0 to 1
uniform vec4 cell;                  // size of a square in each state; [3] is the spacing of the grids
uniform vec4 turn;                  // the angle of each grid; [3] opens the dust
uniform vec4 lens, hand;            // x, y, radius, strength
uniform float time, spin;
uniform vec4 clear;                 // the words: right edge, or lower and upper limits; [2] says which
uniform vec3 ink, blue, muted, acid, paper;
out vec3 colour;
const float PI = 3.14159265;
float ease(float x){ x = clamp(x, 0., 1.); return x*x*x*(x*(x*6.-15.)+10.); }
// one share of a passage for each square: some leave early, all arrive
float share(float p, float early, float width){ return ease((p - early*(1.-width))/width); }
vec2 rotate(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c*v.x - s*v.y, s*v.x + c*v.y); }
void main(){
  float spacing = cell.w;

  // Observe
  vec2 local = (grid.xy - 23.5)*spacing;
  float angle = grid.z < .5 ? turn.x : grid.z < 1.5 ? turn.y : turn.z;
  vec2 seen = middle + rotate(local, angle);
  float size0 = spacing*(grid.z < 1.5 ? .3 : .34);
  vec3 tint0 = grid.z < .5 ? ink : grid.z < 1.5 ? mix(ink, paper, .38) : blue;
  if (grid.z > 2.5) {
    vec2 drift = vec2(sin(time*.21 + chance.x*40.), cos(time*.17 + chance.y*40.))*spacing*1.6;
    vec2 loose = middle + (chance.xy - .5)*vec2(2.1, 1.62)*spacing*48. + drift;
    seen = mix(middle + local, loose, turn.w);
    size0 = spacing*mix(.16, .42, chance.z*chance.z);
    tint0 = mix(muted, paper, .15 + .55*chance.w);
    // the words keep a clear space around them
    size0 *= clear.z > .5 ? smoothstep(clear.x - spacing*2., clear.x + spacing*9., seen.x) : (1. - smoothstep(clear.y - spacing*6., clear.y, seen.y))*smoothstep(clear.w, clear.w + spacing*6., seen.y);
    angle = (chance.w - .5)*6. + time*.12*(chance.z - .5);
  }
  float look = lens.w*smoothstep(lens.z, lens.z*.78, distance(seen, lens.xy));
  vec2 straight = lens.xy + (floor((seen - lens.xy)/spacing) + .5)*spacing;
  seen = mix(seen, straight, look);
  size0 = mix(size0, spacing*.5, look);
  tint0 = mix(tint0, blue, look);
  angle *= 1. - look;

  // the three passages, each square in its own time
  float a = share(passage.x, chance.x*.55 + .45*clamp(distance(seen, middle)/(spacing*40.), 0., 1.), .5);
  float b = share(passage.y, chance.y*.6 + .4*clamp(length(firm.zw)/70., 0., 1.), .46);
  float c = share(passage.z, chance.z*.7 + .3*clamp(length(firm.zw)/70., 0., 1.), .46);

  // Collapse: they turn as they fall
  vec2 one = firm.xy*cell.x;
  vec2 fall = mix(seen - middle, rotate(one, spin), a);
  fall = rotate(fall, sin(PI*a)*(.7 + .7*chance.w));

  // Build: out, then into place
  vec2 place = firm.zw*cell.y;
  vec2 rise = mix(fall, place, b);
  float up = sin(PI*b);
  rise += normalize(place + (chance.xy - .5)*60. + .001)*up*cell.y*(9. + 34.*chance.z*chance.z);
  rise = rotate(rise, up*(chance.w - .5)*.5);

  // Hold: the same choice, everywhere
  vec2 home = kept.xy*cell.z;
  vec2 at = mix(rise, home, c);
  float over = sin(PI*c);
  at += (chance.xy - .5)*over*cell.z*30.;
  at.y -= over*cell.z*(4. + 16.*chance.z);

  float size = mix(size0, cell.x*1.0, a);
  size = mix(size, cell.y*kept.w, b);
  size = mix(size, cell.z*kept.z, c);
  size *= 1. - .42*sin(PI*a) - .5*up - .5*over;
  float roll = angle*(1. - a) + spin*a*(1. - b) + sin(PI*a)*(chance.y - .5)*2.4 + up*(chance.x - .5)*3. + over*(chance.y - .5)*3.;

  // A push is felt once there is something to push
  vec2 world = middle + at;
  vec2 away = world - hand.xy;
  float reach = length(away);
  float push = hand.w*max(b*.55, c)*exp(-reach*reach/(hand.z*hand.z));
  world += away/max(reach, 1.)*push*hand.z*(.42 + .3*chance.x);
  size *= 1. - .34*push;
  roll += push*(chance.y - .5)*2.6;

  colour = mix(mix(mix(tint0, acid, smoothstep(.45, .95, a)), inPage.rgb, smoothstep(.12, .6, b)), inFormat.rgb, smoothstep(.3, .8, c));
  vec2 point = world + rotate(corner*size, roll);
  gl_Position = vec4(point.x/view.x*2. - 1., 1. - point.y/view.y*2., 0., 1.);
}`;
const TINT = `#version 300 es
precision mediump float;
in vec3 colour; out vec4 pixel;
void main(){ pixel = vec4(colour, 1.); }`;
const SHEET = `#version 300 es
layout(location=0) in vec2 corner;
void main(){ gl_Position = vec4(corner*4., 0., 1.); }`;
// The ground: one colour, a second one growing over it as a square, the lens,
// and the directions that were let go.
const GROUND = `#version 300 es
precision highp float;
uniform vec2 view, middle;
uniform vec3 under, over, blue;
uniform vec2 square;                // half-size, angle
uniform vec4 lens;
uniform vec3 released;              // half-size, angle, strength
out vec4 pixel;
vec2 rotate(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c*v.x - s*v.y, s*v.x + c*v.y); }
float edge(vec2 v){ return max(abs(v.x), abs(v.y)); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, view.y - gl_FragCoord.y);
  vec2 v = p - middle;
  vec3 c = mix(under, over, clamp(square.x - edge(rotate(v, -square.y)) + .5, 0., 1.));
  if (released.z > .001) {
    float l = min(abs(edge(rotate(v, -released.y)) - released.x), abs(edge(rotate(v, released.y*.62)) - released.x*1.22));
    c = mix(c, vec3(1.), clamp(1.4 - l, 0., 1.)*released.z);
  }
  if (lens.w > .001) c = mix(c, blue, clamp(1.35 - abs(distance(p, lens.xy) - lens.z), 0., 1.)*lens.w*.75);
  pixel = vec4(c, 1.);
}`;

function program(gl, vertex, fragment) {
  const made = gl.createProgram();
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]]) {
    const shader = gl.createShader(kind);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  if (!gl.getProgramParameter(made, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(made) || 'The Collapse: shaders did not link');
  const at = {};
  const total = gl.getProgramParameter(made, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < total; i += 1) { const { name } = gl.getActiveUniform(made, i); at[name] = gl.getUniformLocation(made, name); }
  return { made, at };
}

/* ------------------------------------------------------------------- squares */
// A fixed sequence, so the same visit always draws the same dust.
function chances() {
  let seed = 20261224;
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function squares(lang) {
  const page = cells(thePage(lang), PAGE);
  // Must stay under COUNT, or the last picture would miss a few squares.
  const formats = cells(theFormats(lang), SPREAD);
  const random = chances();
  const stride = 72;
  const buffer = new ArrayBuffer(COUNT * stride);
  const f = new Float32Array(buffer);
  const b = new Uint8Array(buffer);
  for (let i = 0; i < COUNT; i += 1) {
    const cx = Math.floor(i / SIDE), cy = i % SIDE;
    // Four interleaved lattices lock into one: three directions, and the dust.
    const lattice = (cx % 2) + (cy % 2) * 2;
    const p = page[Math.floor((i * page.length) / COUNT)];
    const q = formats[Math.floor((i * formats.length) / COUNT)];
    const o = i * (stride / 4);
    f.set([cx >> 1, cy >> 1, lattice, 0], o);
    f.set([cx - (SIDE - 1) / 2, cy - (SIDE - 1) / 2, p[0], p[1]], o + 4);
    f.set([q[0], q[1], 1, 1], o + 8);
    b.set([p[2], p[3], p[4], 255, q[2], q[3], q[4], 255], (o + 12) * 4);
    f.set([random(), random(), random(), random()], o + 14);
  }
  return { buffer, stride };
}

/* --------------------------------------------------------------------- mount */
export async function mount(section, { reduce, lang }) {
  const stage = section.querySelector('.scene-stage');
  const copy = section.querySelector('.scene-copy');
  const entries = [...section.querySelectorAll('.method-grid article')];
  const canvas = document.createElement('canvas');
  canvas.className = 'scene-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: true, powerPreference: 'high-performance' });
  if (!gl || typeof OffscreenCanvas === 'undefined') throw new Error('The Collapse: WebGL 2 is not available');

  // The pictures contain type: wait for the typeface, never longer than this.
  await Promise.race([document.fonts.load('800 24px "Bricolage Grotesque"', words(lang).join(' ')), new Promise(done => setTimeout(done, 1500))]);

  const ground = program(gl, SHEET, GROUND);
  const field = program(gl, SQUARES, TINT);
  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-0.5, -0.5, 0.5, -0.5, -0.5, 0.5, 0.5, 0.5]), gl.STATIC_DRAW);
  const { buffer, stride } = squares(lang);
  const data = gl.createBuffer();
  const layout = gl.createVertexArray();
  gl.bindVertexArray(layout);
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.bindBuffer(gl.ARRAY_BUFFER, data);
  gl.bufferData(gl.ARRAY_BUFFER, buffer, gl.STATIC_DRAW);
  [[1, 4, gl.FLOAT, false, 0], [2, 4, gl.FLOAT, false, 16], [3, 4, gl.FLOAT, false, 32], [4, 4, gl.UNSIGNED_BYTE, true, 48], [5, 4, gl.UNSIGNED_BYTE, true, 52], [6, 4, gl.FLOAT, false, 56]].forEach(([slot, size, kind, unitised, offset]) => {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, size, kind, unitised, stride, offset);
    gl.vertexAttribDivisor(slot, 1);
  });

  gl.useProgram(ground.made);
  gl.uniform3fv(ground.at.blue, unit(BLUE));
  gl.useProgram(field.made);
  for (const [name, value] of Object.entries({ ink: INK, blue: BLUE, muted: MUTED, acid: ACID, paper: PAPER })) gl.uniform3fv(field.at[name], unit(value));
  stage.prepend(canvas);

  /* the playhead: four named rests, one click each */
  const steps = document.createElement('div');
  steps.className = 'scene-steps';
  steps.setAttribute('role', 'group');
  steps.setAttribute('aria-label', lang === 'fr' ? 'Les étapes de la méthode' : 'The steps of the method');
  const travel = () => section.offsetHeight - stage.offsetHeight;
  const buttons = entries.map((entry, i) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = entry.querySelector('h3').firstChild.textContent.trim();
    button.addEventListener('click', () => {
      scrollTo({ top: section.getBoundingClientRect().top + scrollY + travel() * CUTS.rests[i], behavior: reduce.matches ? 'auto' : 'smooth' });
    });
    steps.append(button);
    return button;
  });
  copy.querySelector('.method-grid').after(steps);

  /* geometry, in device pixels */
  let W = 0, H = 0, ratio = 1, middle = [0, 0], reach = 0, sizes = [2, 5, 4, 11], lensRadius = 90, clear = [0, 0, 1, 0];
  function measure() {
    const width = stage.clientWidth, height = stage.clientHeight;
    ratio = Math.min(devicePixelRatio || 1, 2);
    W = canvas.width = Math.round(width * ratio);
    H = canvas.height = Math.round(height * ratio);
    // Beside the words; or, on a tall narrow screen, in the space they leave.
    const wide = width >= 900 || width / height > 1.2;
    const top = copy.querySelector('.scene-intro').getBoundingClientRect(), base = stage.getBoundingClientRect().top;
    const from = top.bottom - base, to = Math.min(...entries.map(entry => entry.getBoundingClientRect().top)) - base;
    const room = wide ? [width * 0.56, height * 0.74] : [width * 0.94, Math.max(120, to - from) * 0.98];
    middle = wide ? [width * 0.685, height * 0.52] : [width * 0.5, (from + to) / 2];
    clear = wide ? [width * 0.42 * ratio, 0, 1, 0] : [0, to * ratio, 0, from * ratio];
    middle = middle.map(v => Math.round(v * ratio));
    const fit = ([w, h], [a, b]) => Math.max(1, Math.floor(Math.min(w / a, h / b) * ratio));
    const spacing = Math.min(room[0] / 62, room[1] / (wide ? 58 : 66)) * ratio;
    sizes = [Math.max(1, Math.round(Math.min(room[0], room[1]) * 0.46 / SIDE * ratio)), fit(room, PAGE), fit([room[0] * 1.04, room[1]], SPREAD), spacing];
    reach = Math.max(middle[0], W - middle[0], middle[1], H - middle[1]) * 1.5;
    lensRadius = Math.round(Math.min(room[0], room[1]) * (wide ? 0.19 : 0.24) * ratio);
    gl.viewport(0, 0, W, H);
    stale = true;
  }

  /* state */
  let stale = true, running = false, frame = 0, then = 0, time = 0, shown = null, step = -1, tone = -1;
  const pointer = { x: 0, y: 0, on: false, at: -1e9 };
  const eye = { x: 0, y: 0 }, touch = { x: 0, y: 0, force: 0 };
  let opened = false;

  function where() {
    const box = section.getBoundingClientRect();
    return { p: clamp(-box.top / Math.max(1, travel())), enter: clamp(1 - box.top / innerHeight) };
  }

  function say(p) {
    const now = CUTS.words.findIndex(([from, to]) => p >= from && p <= to);
    if (now !== step) {
      step = now;
      section.dataset.step = String(now);
      entries.forEach((entry, i) => entry.classList.toggle('is-on', i === now));
    }
    const colour = p < CUTS.blue[1] - 0.018 ? 0 : p < CUTS.acid[0] + 0.052 ? 1 : p < CUTS.ink[0] + 0.05 ? 2 : 3;
    if (colour !== tone) { tone = colour; section.dataset.ground = String(colour); }
    const marks = [0, (CUTS.first[0] + CUTS.first[1]) / 2, (CUTS.second[0] + CUTS.second[1]) / 2, (CUTS.third[0] + CUTS.third[1]) / 2, 1];
    buttons.forEach((button, i) => {
      button.style.setProperty('--f', span(p, marks[i], marks[i + 1]).toFixed(4));
      if (p >= marks[i] && (p < marks[i + 1] || i === 3)) button.setAttribute('aria-current', 'step');
      else button.removeAttribute('aria-current');
    });
  }

  function paint(now) {
    frame = 0;
    if (!running) return;
    const dt = Math.min(0.05, (now - then) / 1000 || 1 / 60);
    then = now;
    const { p: goal, enter } = where();
    const before = shown;
    if (shown === null || Math.abs(goal - shown) > 0.35) shown = goal;
    shown += (goal - shown) * (1 - Math.exp(-dt * 11));
    if (Math.abs(goal - shown) < 0.00004) shown = goal;
    const p = shown;
    time += dt;

    const first = span(p, ...CUTS.first), second = span(p, ...CUTS.second), third = span(p, ...CUTS.third);
    const idle = now - pointer.at > 2600 || !pointer.on;
    const side = sizes[3] * 48;

    // The lens follows the hand; left alone, it keeps looking around.
    const roam = [middle[0] + Math.cos(time * 0.42) * side * 0.34, middle[1] + Math.sin(time * 0.67) * side * 0.26];
    const look = idle ? roam : [pointer.x, pointer.y];
    if (!opened) { eye.x = roam[0]; eye.y = roam[1]; opened = true; }
    const follow = 1 - Math.exp(-dt * (idle ? 2.4 : 13));
    eye.x += (look[0] - eye.x) * follow;
    eye.y += (look[1] - eye.y) * follow;
    const watching = smooth(clamp(enter * 1.5 - 0.5)) * (1 - smooth(span(p, CUTS.first[0] - 0.05, CUTS.first[0] + 0.02)));

    // A push from the hand; left alone, one slow pass, to show that it holds.
    const pass = [middle[0] + Math.sin(time * 0.5) * sizes[2] * SPREAD[0] * 0.5, middle[1] + Math.sin(time * 0.83) * sizes[2] * SPREAD[1] * 0.32];
    const press = idle ? pass : [pointer.x, pointer.y];
    const held = 1 - Math.exp(-dt * (idle ? 3 : 15));
    touch.x += (press[0] - touch.x) * held;
    touch.y += (press[1] - touch.y) * held;
    const force = second < 0.6 ? 0 : idle ? (third >= 1 ? 0.24 : 0) : 1;
    touch.force += (force - touch.force) * (1 - Math.exp(-dt * (force > touch.force ? 5 : 7)));
    if (touch.force < 0.002) touch.force = 0;

    const moving = stale || before !== shown || (first < 1 && enter > 0) || touch.force > 0;
    if (moving) {
      stale = false;
      const open = smooth(clamp(enter * 1.15 - 0.15));
      const breathe = (rate, phase) => Math.sin(time * rate + phase) * 0.03;
      const fallen = 1 - smooth(first);
      const degrees = Math.PI / 180;
      const near = 1 - 0.35 * span(p, 0, CUTS.first[0]);
      const angles = [(-12 * degrees + breathe(0.23, 0)) * open * near * fallen, (16 * degrees + breathe(0.19, 2)) * open * near * fallen, (36 * degrees + breathe(0.15, 4)) * open * near * fallen, open * (1 - 0.3 * span(p, 0, CUTS.first[0]))];

      let under = PAPER, over = PAPER, square = [0, 0], released = [0, 0, 0];
      const half = sizes[0] * SIDE / 2;
      if (p < CUTS.acid[0]) {
        const g = span(p, ...CUTS.blue);
        over = BLUE;
        square = [accelerate(g) * reach, (1 - smooth(g)) * 36 * degrees];
        const r = span(p, CUTS.blue[1] - 0.045, CUTS.blue[1] + 0.012);
        released = [half * (1.1 + 1.9 * (1 - (1 - r) ** 2)), 0.22 + r * 0.5, r > 0 && r < 1 ? (1 - r) ** 1.8 * 0.7 : 0];
      } else if (p < CUTS.ink[0]) {
        const g = span(p, ...CUTS.acid);
        under = BLUE; over = ACID;
        square = [half + accelerate(g) * reach, smooth(g) * (1 - smooth(g)) * -0.6];
      } else {
        const g = span(p, ...CUTS.ink);
        under = INK; over = ACID;
        square = [(1 - g) ** 3 * reach, smooth(g) * 0.5];
      }

      gl.disable(gl.BLEND);
      gl.useProgram(ground.made);
      gl.bindVertexArray(layout);
      gl.uniform2f(ground.at.view, W, H);
      gl.uniform2f(ground.at.middle, middle[0], middle[1]);
      gl.uniform3fv(ground.at.under, unit(under));
      gl.uniform3fv(ground.at.over, unit(over));
      gl.uniform2f(ground.at.square, square[0], square[1]);
      gl.uniform4f(ground.at.lens, eye.x, eye.y, lensRadius, watching);
      gl.uniform3f(ground.at.released, released[0], released[1], released[2]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      gl.useProgram(field.made);
      gl.uniform2f(field.at.view, W, H);
      gl.uniform2f(field.at.middle, middle[0], middle[1]);
      gl.uniform3f(field.at.passage, first, second, third);
      gl.uniform4f(field.at.cell, sizes[0], sizes[1], sizes[2], sizes[3]);
      gl.uniform4f(field.at.turn, angles[0], angles[1], angles[2], angles[3]);
      gl.uniform4f(field.at.lens, eye.x, eye.y, lensRadius, watching);
      gl.uniform4f(field.at.hand, touch.x, touch.y, Math.min(W, H) * 0.13, touch.force);
      gl.uniform1f(field.at.time, time);
      gl.uniform1f(field.at.spin, 0);
      gl.uniform4f(field.at.clear, clear[0], clear[1], clear[2], clear[3]);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, COUNT);
    }
    say(p);
    frame = requestAnimationFrame(paint);
  }

  function wake() { if (running && !frame) { then = performance.now(); frame = requestAnimationFrame(paint); } }
  const inView = new IntersectionObserver(([entry]) => {
    running = entry.isIntersecting && !reduce.matches && !section.classList.contains('is-still');
    if (running) { stale = true; wake(); }
    else { cancelAnimationFrame(frame); frame = 0; }
  });
  const resized = new ResizeObserver(() => { measure(); if (running) wake(); });

  stage.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    const box = canvas.getBoundingClientRect();
    pointer.x = (event.clientX - box.left) * ratio;
    pointer.y = (event.clientY - box.top) * ratio;
    pointer.on = true;
    pointer.at = performance.now();
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { pointer.on = false; });
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    section.classList.add('is-still');
    running = false;
  });

  measure();
  say(where().p);
  resized.observe(stage);
  inView.observe(section);
  reduce.addEventListener('change', () => {
    section.classList.toggle('is-still', false);
    inView.unobserve(section);
    inView.observe(section);
  });
}
