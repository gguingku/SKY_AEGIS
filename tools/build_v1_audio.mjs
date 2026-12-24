// ============================================================================
// SKY AEGIS v1.0 — Studio-Mastered Cinematic Audio Generator (44.1kHz -> FFmpeg MP3)
// Generates genuine heavy military/SF sound effects & 3 distinct BGM loops
// ============================================================================
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';

const SR = 44100;
const OUT_DIR = 'C:/Users/KJS/work/SKY_AEGIS/www/assets/audio';
const TMP_DIR = 'C:/Users/KJS/.gemini/antigravity/brain/36bbb4ec-5147-4a55-ae20-41e63457b6bf/scratch/audio_tmp';
fs.mkdirSync(OUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

// Deterministic seeded PRNG for consistent acoustic texture
let seed = 1337;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
function white() { return rand() * 2 - 1; }

function softClip(x, drive = 1.8) {
  return Math.tanh(x * drive) / Math.tanh(drive);
}

// Simple biquad lowpass / bandpass filter in-place
function lowpass(buf, cutoff) {
  const rc = 1 / (2 * Math.PI * cutoff);
  const dt = 1 / SR;
  const a = dt / (rc + dt);
  let y = 0;
  for (let i = 0; i < buf.length; i++) {
    y += a * (buf[i] - y);
    buf[i] = y;
  }
  return buf;
}

function highpass(buf, cutoff) {
  const rc = 1 / (2 * Math.PI * cutoff);
  const dt = 1 / SR;
  const a = rc / (rc + dt);
  let y = 0, prevX = 0;
  for (let i = 0; i < buf.length; i++) {
    y = a * (y + buf[i] - prevX);
    prevX = buf[i];
    buf[i] = y;
  }
  return buf;
}

function writeWavAndMaster(name, samples, ffmpegFilter = '') {
  // Normalize peak to 0.92
  let peak = 0.001;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const scale = 0.92 / peak;
  const pcm = Buffer.alloc(samples.length * 2);
  for (let i = 0; i < samples.length; i++) {
    const v = Math.max(-1, Math.min(1, samples[i] * scale));
    pcm.writeInt16LE(Math.round(v * 32767), i * 2);
  }

  const wavPath = path.join(TMP_DIR, `${name}.wav`);
  const mp3Path = path.join(OUT_DIR, `${name}.mp3`);

  const hdr = Buffer.alloc(44);
  hdr.write('RIFF', 0);
  hdr.writeUInt32LE(36 + pcm.length, 4);
  hdr.write('WAVE', 8);
  hdr.write('fmt ', 12);
  hdr.writeUInt32LE(16, 16);
  hdr.writeUInt16LE(1, 20);
  hdr.writeUInt16LE(1, 22);
  hdr.writeUInt32LE(SR, 24);
  hdr.writeUInt32LE(SR * 2, 28);
  hdr.writeUInt16LE(2, 32);
  hdr.writeUInt16LE(16, 34);
  hdr.write('data', 36);
  hdr.writeUInt32LE(pcm.length, 40);
  fs.writeFileSync(wavPath, Buffer.concat([hdr, pcm]));

  const args = ['-y', '-i', wavPath];
  if (ffmpegFilter) args.push('-af', ffmpegFilter);
  args.push('-b:a', name.startsWith('bgm_') ? '96k' : '112k', mp3Path);
  execFileSync('ffmpeg', args, { stdio: 'ignore' });
  console.log(`MASTERED: ${name}.mp3 (${fs.statSync(mp3Path).size} bytes)`);
}

// 1) Heavy 30mm Autocannon (deep mechanical bolt thump + crisp gunpowder crack)
{
  const N = Math.floor(SR * 0.22);
  const sub = new Float32Array(N);
  const crack = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const freq = 140 * Math.exp(-t * 36) + 42;
    sub[i] = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 24) * 1.4;
    crack[i] = white() * Math.exp(-t * 42);
  }
  lowpass(crack, 1900);
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) out[i] = softClip(sub[i] * 0.85 + crack[i] * 0.75, 2.2);
  writeWavAndMaster('sfx_gatling', out, 'bass=g=6:f=75,aecho=0.8:0.5:18:0.25');
}

// 2) Heavy Railgun / Plasma Cannon (deep electromagnetic slam + plasma crack)
{
  const N = Math.floor(SR * 0.45);
  const out = new Float32Array(N);
  const noise = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = Math.exp(-t * 9.5);
    const sweep = Math.sin(2 * Math.PI * (240 * Math.exp(-t * 14) + 38) * t);
    const snap = Math.sin(2 * Math.PI * (1100 * Math.exp(-t * 45) + 180) * t) * Math.exp(-t * 28);
    noise[i] = white() * Math.exp(-t * 14);
    out[i] = sweep * env * 1.1 + snap * 0.55;
  }
  lowpass(noise, 2600);
  for (let i = 0; i < N; i++) out[i] = softClip(out[i] + noise[i] * 0.6, 2.0);
  writeWavAndMaster('sfx_railgun', out, 'bass=g=8:f=65,aecho=0.8:0.6:35|70:0.3|0.15');
}

// 3) Authentic Rolling Lightning / Thunder (sharp electrical snap + deep distant thunder rumble)
{
  const N = Math.floor(SR * 1.15);
  const snap = new Float32Array(N);
  const rumble = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    // Double electrical crackle spikes
    const s1 = Math.exp(-t * 26);
    const s2 = t > 0.06 ? Math.exp(-(t - 0.06) * 20) : 0;
    snap[i] = white() * (s1 + s2 * 0.8) * (0.6 + 0.4 * Math.sin(t * 900));
    // Rolling sub-bass thunder tail
    const rEnv = Math.min(1, t / 0.04) * Math.exp(-t * 2.4) * (0.7 + 0.3 * Math.sin(t * 17) * Math.cos(t * 7));
    rumble[i] = white() * rEnv;
  }
  highpass(snap, 1100);
  lowpass(rumble, 210);
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) out[i] = softClip(snap[i] * 0.55 + rumble[i] * 2.4, 2.1);
  writeWavAndMaster('sfx_thunder', out, 'bass=g=9:f=55,aecho=0.8:0.75:60|135:0.4|0.25');
}

// 4) Missile Launch Whoosh (rocket ignition hiss + jet thrust)
{
  const N = Math.floor(SR * 0.52);
  const hiss = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const env = Math.min(1, t / 0.03) * Math.exp(-t * 5.2);
    hiss[i] = white() * env;
  }
  lowpass(hiss, 2200);
  highpass(hiss, 260);
  writeWavAndMaster('sfx_missile', hiss, 'bass=g=4:f=120,aecho=0.8:0.5:25:0.2');
}

// 5) Small/Medium Armored Explosion (heavy gunpowder punch + debris)
{
  const N = Math.floor(SR * 0.72);
  const boom = new Float32Array(N);
  const sub = new Float32Array(N);
  const grit = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    sub[i] = Math.sin(2 * Math.PI * (95 * Math.exp(-t * 10) + 28) * t) * Math.exp(-t * 6.5);
    boom[i] = white() * Math.min(1, t / 0.008) * Math.exp(-t * 4.8);
    grit[i] = white() * Math.exp(-t * 11) * (rand() > 0.85 ? 1.8 : 0.4);
  }
  lowpass(boom, 380);
  lowpass(grit, 2800);
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) out[i] = softClip(sub[i] * 1.2 + boom[i] * 1.8 + grit[i] * 0.45, 2.4);
  writeWavAndMaster('sfx_explosion_sm', out, 'bass=g=8:f=55,aecho=0.8:0.65:40|90:0.35|0.18');
}

// 6) Massive Hollywood Boss / Part Break Explosion (triple-stage seismic blast)
{
  const N = Math.floor(SR * 1.65);
  const boom = new Float32Array(N);
  const sub = new Float32Array(N);
  const metal = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const w1 = Math.sin(2 * Math.PI * (82 * Math.exp(-t * 7) + 24) * t) * Math.exp(-t * 3.4);
    const w2 = t > 0.14 ? Math.sin(2 * Math.PI * (64 * Math.exp(-(t - 0.14) * 5) + 22) * (t - 0.14)) * Math.exp(-(t - 0.14) * 2.8) : 0;
    sub[i] = w1 * 1.2 + w2 * 0.9;
    boom[i] = white() * Math.min(1, t / 0.015) * Math.exp(-t * 2.1);
    metal[i] = (Math.sin(2 * Math.PI * 310 * t) + Math.sin(2 * Math.PI * 518 * t)) * white() * Math.exp(-t * 8.0);
  }
  lowpass(boom, 320);
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) out[i] = softClip(sub[i] * 1.3 + boom[i] * 2.1 + metal[i] * 0.35, 2.5);
  writeWavAndMaster('sfx_explosion_big', out, 'bass=g=10:f=48,aecho=0.8:0.75:55|130|240:0.45|0.28|0.14');
}

// 7) Tactical Nuke / Orbital Strike Detonation (vacuum drop -> seismic 26Hz shockwave -> firestorm)
{
  const N = Math.floor(SR * 2.2);
  const boom = new Float32Array(N);
  const sub = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    if (t < 0.09) {
      // Brief pre-detonation vacuum pull
      sub[i] = Math.sin(2 * Math.PI * (180 - t * 1400) * t) * 0.25;
    } else {
      const tt = t - 0.09;
      sub[i] = Math.sin(2 * Math.PI * (76 * Math.exp(-tt * 5) + 24) * tt) * Math.exp(-tt * 1.7) * 1.6;
      boom[i] = white() * Math.min(1, tt / 0.02) * Math.exp(-tt * 1.45);
    }
  }
  lowpass(boom, 290);
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) out[i] = softClip(sub[i] + boom[i] * 2.4, 2.6);
  writeWavAndMaster('sfx_nuke', out, 'bass=g=12:f=42,aecho=0.8:0.8:80|180|320:0.5|0.3|0.15');
}

// 8) Bullet-Time Slowmo Bass Dive & Graze Tick
{
  const N = Math.floor(SR * 0.65);
  const out = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const f = 140 * Math.exp(-t * 4.5) + 28;
    out[i] = softClip(Math.sin(2 * Math.PI * f * t) * Math.exp(-t * 3.0) * 1.3, 2.0);
  }
  writeWavAndMaster('sfx_slowmo', out, 'bass=g=9:f=50');

  const NG = Math.floor(SR * 0.09);
  const g = new Float32Array(NG);
  for (let i = 0; i < NG; i++) {
    const t = i / SR;
    g[i] = (Math.sin(2 * Math.PI * 1650 * t) * 0.5 + white() * 0.35) * Math.exp(-t * 48);
  }
  highpass(g, 900);
  writeWavAndMaster('sfx_graze', g, 'aecho=0.8:0.4:14:0.2');
}

// 9) 3 Distinct Atmospheric Battle BGM Loops (12s seamless loops, low-mix so SFX pop!)
function makeBgm(name, bpm, rootHz, style) {
  const beats = 24;
  const sec = (60 / bpm) * beats;
  const N = Math.floor(SR * sec);
  const out = new Float32Array(N);
  const beatDur = 60 / bpm;

  const scale = style === 'military'
    ? [1, 1, 1.189, 1, 1.335, 1.189, 0.891, 1]
    : (style === 'cyberpunk'
      ? [1, 1.189, 1.498, 1.335, 1, 1.189, 1.782, 1.498]
      : [1, 1.189, 1.335, 1.498, 1.782, 1.498, 1.335, 1.189]);

  for (let i = 0; i < N; i++) {
    const t = i / SR;
    const bPos = t / beatDur;
    const bIdx = Math.floor(bPos);
    const bFrac = bPos - bIdx;
    const subStep = Math.floor(bPos * 4);
    const subFrac = bPos * 4 - subStep;

    // Cinematic Taiko / Kick drum
    let kick = 0;
    if (bIdx % 2 === 0 || (style === 'bullethell')) {
      const kf = 95 * Math.exp(-bFrac * 24) + 36;
      kick = Math.sin(2 * Math.PI * kf * bFrac * beatDur) * Math.exp(-bFrac * 12) * 0.55;
    }

    // Driving dark sub-bass ostinato
    const noteMult = scale[Math.floor(bIdx / 3) % scale.length];
    const bassF = rootHz * noteMult;
    const bassEnv = Math.exp(-subFrac * (style === 'military' ? 5.5 : 8.5));
    const bass = Math.tanh(Math.sin(2 * Math.PI * bassF * t) * 2.2) * bassEnv * 0.36;

    // Dark brass / synth tension pad
    const pad = (
      Math.sin(2 * Math.PI * bassF * 2 * t) * 0.14 +
      Math.sin(2 * Math.PI * bassF * 3 * t) * 0.08
    ) * (0.7 + 0.3 * Math.sin(2 * Math.PI * t / (beatDur * 4)));

    // Crisp rhythmic hi-hat / percussion pulse
    const hat = (subStep % 2 === 1) ? white() * Math.exp(-subFrac * 35) * 0.12 : 0;

    out[i] = softClip(kick + bass + pad + hat, 1.4);
  }
  lowpass(out, style === 'military' ? 2400 : 4200);
  writeWavAndMaster(name, out, 'bass=g=4:f=60,volume=0.55');
}

makeBgm('bgm_military',   118, 55, 'military');   // Dark Hans Zimmer / Ace Combat brass & taiko pulse
makeBgm('bgm_cyberpunk',  128, 65, 'cyberpunk');  // Dark synthwave industrial bass
makeBgm('bgm_bullethell', 152, 73, 'bullethell'); // High-tempo arcade adrenaline

console.log('ALL_V1_CINEMATIC_AUDIO_MASTERED');
