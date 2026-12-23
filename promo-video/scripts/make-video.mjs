/* Codifica o MP4 final (H.264/AAC), confere os parâmetros e copia SÓ o vídeo
 * para ~/Downloads/arroboidivulgação.mp4. */
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';

const NAME = 'arroboidivulgação.mp4';
const OUT_DIR = resolve('out');
const OUT = resolve(OUT_DIR, NAME);
const FRAMES_DIR = resolve('frames/_render');
const CHECK_ONLY = process.argv.includes('--check');
mkdirSync(OUT_DIR, { recursive: true });

const frames = readdirSync(FRAMES_DIR).filter((f) => /^\d{5}\.jpg$/.test(f)).sort();
if (!frames.length) throw new Error('nenhum frame em frames/_render');
console.log(`frames: ${frames.length}`);

const run = (args, opts = {}) => execFileSync('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'], ...opts });

if (!CHECK_ONLY) {
  run([
    '-y', '-v', 'error',
    '-framerate', '30',
    '-i', resolve(FRAMES_DIR, '%05d.jpg'),
    '-i', resolve('audio/mix.wav'),
    '-vf', 'eq=saturation=1.06:contrast=1.04:gamma=1.05,colorbalance=rm=0.02:bm=-0.02,vignette=PI/4.6,noise=alls=4:allf=t+u,scale=in_range=full:out_range=tv,format=yuv420p',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '19',
    '-pix_fmt', 'yuv420p', '-color_range', 'tv',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-profile:v', 'high', '-level', '4.2', '-r', '30',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000',
    '-shortest', '-movflags', '+faststart',
    OUT
  ]);
}

const probe = String(
  (() => {
    try {
      return execFileSync('ffmpeg', ['-hide_banner', '-i', OUT], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (error) {
      return error.stderr ?? '';
    }
  })()
);
const dur = (() => {
  const m = probe.match(/Duration: (\d+):(\d+):(\d+\.\d+)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : 0;
})();
const video = probe.match(/(\d{3,4}x\d{3,4}).*?,\s*([\d.]+) fps/);
const audio = probe.match(/Audio: aac[^,]*/);

// volume médio (garante que não ficou mudo)
const vol = spawnSync('ffmpeg', ['-hide_banner', '-i', OUT, '-af', 'volumedetect', '-f', 'null', '-'],
  { encoding: 'utf8' });
const stats = `${vol.stderr || ''}${vol.stdout || ''}`;
const mean = stats.match(/mean_volume: (-?[\d.]+) dB/);
const maxv = stats.match(/max_volume: (-?[\d.]+) dB/);

console.log(`vídeo: ${video ? video[1] + ' @ ' + video[2] + ' fps' : '?'}`);
console.log(`áudio: ${audio ? audio[0] : '?'} • médio ${mean ? mean[1] : '?'} dB • pico ${maxv ? maxv[1] : '?'} dB`);
console.log(`duração: ${dur.toFixed(2)}s • ${(statSync(OUT).size / 1048576).toFixed(1)} MB`);

if (!dur || dur < 55 || dur > 68) throw new Error(`duração fora da faixa: ${dur}`);
if (video && video[1] !== '1080x1920') throw new Error(`resolução inesperada: ${video[1]}`);
if (!audio) throw new Error('sem faixa de áudio');
if (mean && Number(mean[1]) < -38) throw new Error(`áudio baixo demais: ${mean[1]} dB`);

// stills de documentação (3 quadros do render final)
for (const [i, t] of [0.06, 0.32, 0.9].entries()) {
  const n = Math.min(frames.length, Math.max(1, Math.round(t * frames.length)));
  copyFileSync(resolve(FRAMES_DIR, frames[n - 1]), resolve(`captures/render-${i + 1}.jpg`));
}
writeFileSync(resolve('out/probe.txt'), probe);

const target = resolve(homedir(), 'Downloads', NAME);
if (!existsSync(resolve(homedir(), 'Downloads'))) throw new Error('~/Downloads não existe');
copyFileSync(OUT, target);
console.log(`copiado: ${target}`);
