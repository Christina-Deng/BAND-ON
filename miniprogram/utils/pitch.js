const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

function frequencyToNote(frequency) {
  const noteNumber = 12 * Math.log2(frequency / 440) + 69;
  const rounded = Math.round(noteNumber);
  const cents = Math.round((noteNumber - rounded) * 100);
  const name = NOTE_NAMES[((rounded % 12) + 12) % 12];
  const octave = Math.floor(rounded / 12) - 1;
  return { name: `${name}${octave}`, cents, frequency };
}

/** Autocorrelation pitch detection (returns Hz, or -1 if silent). */
function detectPitch(samples, sampleRate) {
  const buf = samples;
  let sum = 0;
  for (let i = 0; i < buf.length; i += 1) {
    sum += buf[i] * buf[i];
  }
  const rms = Math.sqrt(sum / buf.length);
  if (rms < 0.01) return -1;

  let start = 0;
  let end = buf.length - 1;
  const threshold = 0.2;
  for (let i = 0; i < buf.length / 2; i += 1) {
    if (Math.abs(buf[i]) < threshold) {
      start = i;
      break;
    }
  }
  for (let i = 1; i < buf.length / 2; i += 1) {
    if (Math.abs(buf[buf.length - i]) < threshold) {
      end = buf.length - i;
      break;
    }
  }

  const trimmed = buf.subarray(start, end);
  const size = trimmed.length;
  const correlation = new Float32Array(size);

  for (let lag = 0; lag < size; lag += 1) {
    let value = 0;
    for (let i = 0; i < size - lag; i += 1) {
      value += trimmed[i] * trimmed[i + lag];
    }
    correlation[lag] = value;
  }

  let peak = 1;
  while (peak < size - 1 && correlation[peak] > correlation[peak + 1]) {
    peak += 1;
  }

  let maxLag = peak;
  let maxValue = correlation[peak];
  for (let lag = peak; lag < size; lag += 1) {
    if (correlation[lag] > maxValue) {
      maxValue = correlation[lag];
      maxLag = lag;
    }
  }

  if (maxLag <= 0) return -1;

  const y1 = correlation[maxLag - 1] != null ? correlation[maxLag - 1] : correlation[maxLag];
  const y2 = correlation[maxLag];
  const y3 = correlation[maxLag + 1] != null ? correlation[maxLag + 1] : correlation[maxLag];
  const denom = 2 * (2 * y2 - y1 - y3);
  const refinedLag = denom === 0 ? maxLag : maxLag + (y3 - y1) / denom;

  const frequency = sampleRate / refinedLag;
  if (frequency < 35 || frequency > 2000) return -1;
  return frequency;
}

const GUITAR_STRINGS = [
  { label: 'E₂', frequency: 82.41, instrument: 'guitar' },
  { label: 'A₂', frequency: 110.0, instrument: 'guitar' },
  { label: 'D₃', frequency: 146.83, instrument: 'guitar' },
  { label: 'G₃', frequency: 196.0, instrument: 'guitar' },
  { label: 'B₃', frequency: 246.94, instrument: 'guitar' },
  { label: 'E₄', frequency: 329.63, instrument: 'guitar' },
];

const BASS_STRINGS = [
  { label: 'E₁', frequency: 41.2, instrument: 'bass' },
  { label: 'A₁', frequency: 55.0, instrument: 'bass' },
  { label: 'D₂', frequency: 73.42, instrument: 'bass' },
  { label: 'G₂', frequency: 98.0, instrument: 'bass' },
];

const ALL_TUNING_STRINGS = GUITAR_STRINGS.concat(BASS_STRINGS);

function nearestTuningString(frequency) {
  if (frequency <= 0) return null;
  let best = ALL_TUNING_STRINGS[0];
  let bestDiff = Math.abs(frequency - best.frequency);
  for (let i = 0; i < ALL_TUNING_STRINGS.length; i += 1) {
    const candidate = ALL_TUNING_STRINGS[i];
    const diff = Math.abs(frequency - candidate.frequency);
    if (diff < bestDiff) {
      best = candidate;
      bestDiff = diff;
    }
  }
  return { string: best, diffHz: frequency - best.frequency };
}

/** Convert Int16 LE PCM ArrayBuffer to Float32Array in [-1, 1]. */
function pcm16ToFloat32(arrayBuffer) {
  const view = new DataView(arrayBuffer);
  const sampleCount = Math.floor(view.byteLength / 2);
  const out = new Float32Array(sampleCount);
  for (let i = 0; i < sampleCount; i += 1) {
    out[i] = view.getInt16(i * 2, true) / 32768;
  }
  return out;
}

module.exports = {
  frequencyToNote,
  detectPitch,
  GUITAR_STRINGS,
  BASS_STRINGS,
  nearestTuningString,
  pcm16ToFloat32,
};
