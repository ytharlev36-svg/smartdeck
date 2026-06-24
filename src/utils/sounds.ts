import { Audio } from 'expo-av';
import { Sound } from 'expo-av/build/Audio';

let flip1Sound: Sound | null = null;
let flip2Sound: Sound | null = null;
let winSound: Sound | null = null;
let warSound: Sound | null = null;

function writeWavHeader(view: DataView, sampleRate: number, numSamples: number): void {
  const dataSize = numSamples * 2;
  const w = (o: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  w(8, 'WAVE');
  w(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  w(36, 'data');
  view.setUint32(40, dataSize, true);
}

function toDataUri(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return 'data:audio/wav;base64,' + btoa(binary);
}

let rng = 42;
function rand(): number {
  rng = (rng * 1664525 + 1013904223) & 0xffffffff;
  return (rng >>> 0) / 0xffffffff;
}

function createTapSound(bodyFreq: number, knockFreq: number, seed: number): string {
  const sr = 44100;
  const dur = 0.1;
  const n = Math.floor(sr * dur);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  writeWavHeader(v, sr, n);

  rng = seed;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const env = Math.min(1, t / 0.0008) * Math.exp(-t * 55);

    const body = Math.sin(2 * Math.PI * bodyFreq * t) * 0.6;
    const knock = Math.sin(2 * Math.PI * knockFreq * t) * 0.25 * Math.exp(-t * 80);
    const noise = (rand() * 2 - 1) * 0.25 * Math.exp(-t * 150);

    const s = (body + knock + noise) * env * 0.7;
    v.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.floor(s * 32767))), true);
  }

  return toDataUri(buf);
}

function createSlashSound(): string {
  const sr = 44100;
  const dur = 0.25;
  const n = Math.floor(sr * dur);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  writeWavHeader(v, sr, n);

  rng = 88;
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const peak = 0.08;
    const env = t < peak ? t / peak : Math.exp(-(t - peak) * 10);
    const freq = 2000 * Math.exp(-t * 10) + 200;
    const blade = Math.sin(2 * Math.PI * freq * t) * 0.25;
    const whoosh = (rand() * 2 - 1) * 0.55 * Math.pow(Math.sin(Math.PI * t / dur), 0.7);
    const bass = Math.sin(2 * Math.PI * 120 * t) * 0.2 * Math.exp(-t * 8);

    const s = (blade + whoosh + bass) * env * 0.2;
    v.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.floor(s * 32767))), true);
  }

  return toDataUri(buf);
}

function createMeleeSound(): string {
  const sr = 44100;
  const dur = 0.8;
  const n = Math.floor(sr * dur);
  const buf = new ArrayBuffer(44 + n * 2);
  const v = new DataView(buf);
  writeWavHeader(v, sr, n);

  rng = 150;

  function clang(t: number, time: number, f1: number, f2: number, vol: number, nz: number): number {
    if (t < time) return 0;
    const dt = t - time;
    const impact = nz * 0.7 * Math.exp(-dt * 40) * vol;
    const m1 = Math.sin(2 * Math.PI * f1 * dt) * 0.3 * Math.exp(-dt * 14) * vol;
    const m2 = Math.sin(2 * Math.PI * f2 * dt) * 0.2 * Math.exp(-dt * 18) * vol;
    const ring = Math.sin(2 * Math.PI * (f1 * 1.5) * dt) * 0.12 * Math.exp(-dt * 8) * vol;
    return impact + m1 + m2 + ring;
  }

  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const nz = rand() * 2 - 1;
    const c1 = clang(t, 0, 2600, 3800, 1, nz);
    const c2 = clang(t, 0.2, 3400, 4800, 0.7, nz);
    const c3 = clang(t, 0.42, 2900, 4200, 0.9, nz);

    const s = (c1 + c2 + c3) * 0.4;
    v.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.floor(s * 32767))), true);
  }

  return toDataUri(buf);
}

export async function loadSounds(): Promise<void> {
  try {
    await Audio.setAudioModeAsync({ playsInSilentModeIOS: true });

    const flip1Uri = createTapSound(180, 600, 42);
    const { sound: f1 } = await Audio.Sound.createAsync({ uri: flip1Uri });
    flip1Sound = f1;

    const flip2Uri = createTapSound(220, 750, 63);
    const { sound: f2 } = await Audio.Sound.createAsync({ uri: flip2Uri });
    flip2Sound = f2;

    const winUri = createSlashSound();
    const { sound: ws } = await Audio.Sound.createAsync({ uri: winUri });
    winSound = ws;

    const warUri = createMeleeSound();
    const { sound: wrs } = await Audio.Sound.createAsync({ uri: warUri });
    warSound = wrs;
  } catch {}
}

export async function playFlip(player: 'player1' | 'player2' = 'player1'): Promise<void> {
  try {
    const sound = player === 'player1' ? flip1Sound : flip2Sound;
    if (sound) {
      await sound.setPositionAsync(0);
      await sound.playAsync();
    }
  } catch {}
}

export async function playWin(): Promise<void> {
  try {
    if (winSound) {
      await winSound.setPositionAsync(0);
      await winSound.playAsync();
    }
  } catch {}
}

export async function playWar(): Promise<void> {
  try {
    if (warSound) {
      await warSound.setPositionAsync(0);
      await warSound.playAsync();
    }
  } catch {}
}
