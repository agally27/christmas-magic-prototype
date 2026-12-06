/**
 * Records the microphone to a WAV file. WAV is larger than compressed
 * formats, but every browser plays it, including older iPhones that can't
 * play the WebM files Chrome's MediaRecorder makes. Mono at 24 kHz keeps a
 * minute of speech under 3 MB.
 */
export interface Recording {
  stop: () => Promise<Blob>;
  cancel: () => void;
  /** 0–1, for a live level meter. */
  level: () => number;
}

const OUT_RATE = 24000;

export async function startRecording(): Promise<Recording> {
  // Create the context before awaiting: Safari only lets it run when it is
  // made inside the tap that started recording.
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new Ctor();
  void ctx.resume();
  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 },
    });
  } catch (error) {
    void ctx.close();
    throw error;
  }
  await ctx.resume();

  const source = ctx.createMediaStreamSource(stream);
  // ScriptProcessor is old but works everywhere, Safari included.
  const proc = ctx.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  let peak = 0;
  proc.onaudioprocess = (e) => {
    const data = e.inputBuffer.getChannelData(0);
    chunks.push(new Float32Array(data));
    let m = 0;
    for (let i = 0; i < data.length; i += 16) m = Math.max(m, Math.abs(data[i]));
    peak = m;
  };
  source.connect(proc);
  // The processor only runs while connected; its output is silent.
  proc.connect(ctx.destination);

  const release = () => {
    proc.disconnect();
    source.disconnect();
    stream.getTracks().forEach((t) => t.stop());
    void ctx.close();
  };

  return {
    level: () => peak,
    cancel: release,
    stop: async () => {
      const rate = ctx.sampleRate;
      release();
      return encodeWav(downsample(join(chunks), rate, OUT_RATE), OUT_RATE);
    },
  };
}

function join(chunks: Float32Array[]) {
  const out = new Float32Array(chunks.reduce((n, c) => n + c.length, 0));
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.length;
  }
  return out;
}

/** Averaging downsample: cheap, and filters enough for speech. */
function downsample(input: Float32Array, from: number, to: number) {
  if (from <= to) return input;
  const ratio = from / to;
  const out = new Float32Array(Math.floor(input.length / ratio));
  for (let i = 0; i < out.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(input.length, Math.floor((i + 1) * ratio));
    let sum = 0;
    for (let j = start; j < end; j++) sum += input[j];
    out[i] = sum / Math.max(1, end - start);
  }
  return out;
}

function encodeWav(samples: Float32Array, rate: number) {
  // Bring quiet recordings up to a comfortable level (at most 4x).
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  const gain = peak > 0 ? Math.min(4, 0.89 / peak) : 1;
  // Short fades avoid clicks at the start and end.
  const fade = Math.floor(rate * 0.02);

  const buf = new ArrayBuffer(44 + samples.length * 2);
  const v = new DataView(buf);
  const str = (o: number, s: string) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  str(0, "RIFF");
  v.setUint32(4, 36 + samples.length * 2, true);
  str(8, "WAVE");
  str(12, "fmt ");
  v.setUint32(16, 16, true);
  v.setUint16(20, 1, true); // PCM
  v.setUint16(22, 1, true); // mono
  v.setUint32(24, rate, true);
  v.setUint32(28, rate * 2, true);
  v.setUint16(32, 2, true);
  v.setUint16(34, 16, true);
  str(36, "data");
  v.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    const edge = Math.min(1, i / fade, (samples.length - 1 - i) / fade);
    const x = Math.max(-1, Math.min(1, samples[i] * gain * edge));
    v.setInt16(44 + i * 2, x < 0 ? x * 0x8000 : x * 0x7fff, true);
  }
  return new Blob([buf], { type: "audio/wav" });
}
