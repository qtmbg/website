// The loudness of the two introductions, measured once from the recordings.
// The player's wave reads it while the voice plays (assets/desktop.mjs), so the
// bars follow what is being said without decoding audio in the browser.
//
//   node scripts/audio-levels.mjs      needs ffmpeg; writes src/audio-levels.json
//
// Run it again after replacing a recording. Until then the build notices that
// the file has changed and keeps the still wave (scripts/presentation.mjs).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const STEP = 0.08;
const RATE = 8000;
const out = {};
for (const lang of ['en', 'fr']) {
  const file = new URL(`../public/audio/nizzar-introduction-${lang}.mp3`, import.meta.url);
  const pcm = execFileSync('ffmpeg', ['-v', 'error', '-i', fileURLToPath(file), '-ac', '1', '-ar', String(RATE), '-f', 's16le', '-'], { maxBuffer: 1 << 28 });
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length >> 1);
  const size = Math.round(RATE * STEP);
  const loud = [];
  for (let i = 0; i < samples.length; i += size) {
    let sum = 0;
    const end = Math.min(samples.length, i + size);
    for (let j = i; j < end; j += 1) sum += samples[j] ** 2;
    loud.push(Math.sqrt(sum / (end - i)));
  }
  // Full height is the 95th percentile, so one loud word does not flatten the rest.
  const top = [...loud].sort((a, b) => a - b)[Math.floor(loud.length * 0.95)] || 1;
  const levels = loud.map(value => Math.round(Math.min(1, value / top) ** 0.7 * 35).toString(36)).join('');
  out[lang] = { sha256: createHash('sha256').update(readFileSync(file)).digest('hex'), step: STEP, levels };
  console.log(`${lang}: ${(loud.length * STEP).toFixed(1)} s, ${levels.length} levels`);
}
writeFileSync(new URL('../src/audio-levels.json', import.meta.url), `${JSON.stringify(out, null, 1)}\n`);
