/*
 * Locução PT-BR (edge-tts local) + montagem da linha do tempo.
 * Gera: audio/vo/*.wav, audio/vo.json, audio/timeline.json e script.build.json
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const script = JSON.parse(readFileSync(resolve('script.json'), 'utf8'));
const VO_DIR = resolve('audio/vo');
mkdirSync(VO_DIR, { recursive: true });
const FORCE = process.argv.includes('--force');

const run = (cmd, args) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'] });

function duration(file) {
  // WAV PCM 16-bit mono @48k: lê o cabeçalho RIFF e calcula pela área de dados
  const buf = readFileSync(file);
  let offset = 12;
  let byteRate = 96000;
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    if (id === 'fmt ') byteRate = buf.readUInt32LE(offset + 16);
    if (id === 'data') return size / byteRate;
    offset += 8 + size + (size % 2);
  }
  return buf.length / byteRate;
}

const lines = [];
for (const shot of script.shots) {
  for (const line of shot.lines || []) {
    lines.push({ ...line, shot: shot.id });
  }
}
console.log(`${lines.length} falas para gerar`);

const vo = [];
for (const line of lines) {
  const cfg = script.voice[line.who] || script.voice.nivaldo;
  const mp3 = resolve(VO_DIR, `${line.id}.mp3`);
  const wav = resolve(VO_DIR, `${line.id}.wav`);
  if (FORCE || !existsSync(wav)) {
    if (FORCE || !existsSync(mp3)) {
      run('python3', [
        '-m', 'edge_tts',
        '--voice', cfg.voice,
        `--rate=${cfg.rate || '+0%'}`,
        `--pitch=${cfg.pitch || '+0Hz'}`,
        '--text', line.text,
        '--write-media', mp3
      ]);
    }
    const filters = ['aresample=48000', 'highpass=f=95', cfg.eq || 'anull',
      'acompressor=threshold=-20dB:ratio=2.6:attack=6:release=140',
      'silenceremove=start_periods=1:start_silence=0.06:start_threshold=-42dB',
      'areverse',
      'silenceremove=start_periods=1:start_silence=0.12:start_threshold=-42dB',
      'areverse',
      'alimiter=limit=0.95'];
    run('ffmpeg', ['-y', '-v', 'error', '-i', mp3, '-af', filters.join(','),
      '-ar', '48000', '-ac', '1', wav]);
  }
  const dur = duration(wav);
  vo.push({ id: line.id, who: line.who, shot: line.shot, text: line.text, file: wav, dur: +dur.toFixed(3) });
  console.log(`  ${line.id} ${line.who.padEnd(8)} ${dur.toFixed(2)}s  ${line.text.slice(0, 44)}…`);
}

writeFileSync(resolve('audio/vo.json'), JSON.stringify({ voices: script.voice, lines: vo }, null, 2));

/* ---------------- linha do tempo ---------------- */
const byId = new Map(vo.map((v) => [v.id, v]));
const TAIL = 0.4;
const MAX_TOTAL = 67;
const shots = [];
let t = 0;
for (const shot of script.shots) {
  let need = shot.min ?? 3;
  for (const line of shot.lines || []) {
    const v = byId.get(line.id);
    const end = (line.at ?? 0.35) + v.dur;
    need = Math.max(need, end + TAIL);
  }
  const dur = Math.round(need * 30) / 30;
  shots.push({ ...shot, dur, start: 0 });
  t += dur;
}

// se passar do teto, enxuga só planos sem fala e sem proteção (piso de 1,9 s)
if (t > MAX_TOTAL) {
  let excess = t - MAX_TOTAL;
  const slack = shots
    .map((s, i) => ({ i, free: (s.lines || []).length || s.protect ? 0 : Math.max(0, s.dur - 1.9) }))
    .filter((s) => s.free > 0)
    .sort((a, b) => b.free - a.free);
  for (const s of slack) {
    if (excess <= 0) break;
    const cut = Math.min(excess, s.free);
    shots[s.i].dur = Math.round((shots[s.i].dur - cut) * 30) / 30;
    excess -= cut;
  }
  t = shots.reduce((sum, s) => sum + s.dur, 0);
}

let cursor = 0;
for (const shot of shots) {
  shot.start = +cursor.toFixed(3);
  cursor += shot.dur;
}
t = cursor;

const timeline = { total: +t.toFixed(3), shots: [], lines: [] };
for (const shot of shots) {
  timeline.shots.push({ id: shot.id, mode: shot.mode, start: shot.start, dur: shot.dur });
  for (const line of shot.lines || []) {
    const v = byId.get(line.id);
    timeline.lines.push({
      id: line.id, who: line.who, text: line.text, file: v.file,
      start: +(shot.start + (line.at ?? 0.35)).toFixed(3),
      dur: v.dur,
      end: +(shot.start + (line.at ?? 0.35) + v.dur).toFixed(3)
    });
  }
}

writeFileSync(resolve('audio/timeline.json'), JSON.stringify(timeline, null, 2));
writeFileSync(resolve('script.build.json'), JSON.stringify({ fps: script.fps, shots, total: timeline.total }, null, 2));
console.log(`\nduração total: ${timeline.total.toFixed(2)}s • ${shots.length} planos`);
