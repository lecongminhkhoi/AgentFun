// Thu micro thành PCM 16-bit 16 kHz và phát PCM do Gemini trả về.
import { t } from './i18n.js';

const WORKLET = `
class Capture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / 16000;
    this.pos = 0; this.sum = 0; this.count = 0;
    this.out = new Int16Array(800); // 50 ms
    this.n = 0; this.energy = 0;
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    for (let i = 0; i < ch.length; i++) {
      this.sum += ch[i]; this.count++; this.pos++;
      if (this.pos < this.ratio) continue;
      this.pos -= this.ratio;
      const v = Math.max(-1, Math.min(1, this.sum / this.count));
      this.sum = 0; this.count = 0;
      this.out[this.n++] = v * 32767;
      this.energy += v * v;
      if (this.n === this.out.length) {
        const pcm = this.out.slice().buffer;
        this.port.postMessage({ pcm, rms: Math.sqrt(this.energy / this.n) }, [pcm]);
        this.n = 0; this.energy = 0;
      }
    }
    return true;
  }
}
registerProcessor('capture', Capture);
`;

export class Mic {
  // onChunk(ArrayBuffer pcm, number rms)
  async start(onChunk) {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error(t('micUnsupported'));
    this.stopped = false;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    if (this.stopped) { stream.getTracks().forEach((t) => t.stop()); return; }
    this.stream = stream;
    this.ctx = new AudioContext();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'text/javascript' }));
    try { await this.ctx.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
    if (this.stopped) return;
    await this.ctx.resume();
    const source = this.ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(this.ctx, 'capture');
    node.port.onmessage = (e) => { if (!this.stopped) onChunk(e.data.pcm, e.data.rms); };
    const mute = this.ctx.createGain();
    mute.gain.value = 0;
    source.connect(node).connect(mute).connect(this.ctx.destination);
  }

  stop() {
    this.stopped = true;
    this.stream?.getTracks().forEach((t) => t.stop());
    if (this.ctx && this.ctx.state !== 'closed') this.ctx.close();
    this.stream = null;
    this.ctx = null;
  }
}

export class Player {
  constructor() {
    this.ctx = new AudioContext();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.analyser.connect(this.ctx.destination);
    this.data = new Float32Array(this.analyser.fftSize);
    this.sources = new Set();
    this.next = 0;
  }

  play(buffer, rate) {
    const pcm = new Int16Array(buffer, 0, Math.floor(buffer.byteLength / 2));
    if (!pcm.length || this.ctx.state === 'closed') return;
    const audio = this.ctx.createBuffer(1, pcm.length, rate);
    const ch = audio.getChannelData(0);
    for (let i = 0; i < pcm.length; i++) ch[i] = pcm[i] / 32768;
    const src = this.ctx.createBufferSource();
    src.buffer = audio;
    src.connect(this.analyser);
    this.next = Math.max(this.next, this.ctx.currentTime + 0.06);
    src.start(this.next);
    this.next += audio.duration;
    this.sources.add(src);
    src.onended = () => this.sources.delete(src);
  }

  get busy() { return this.sources.size > 0; }

  level() {
    this.analyser.getFloatTimeDomainData(this.data);
    let sum = 0;
    for (const v of this.data) sum += v * v;
    return Math.min(1, Math.sqrt(sum / this.data.length) * 5);
  }

  flush() {
    for (const s of this.sources) { try { s.stop(); } catch { /* đã dừng */ } }
    this.sources.clear();
    this.next = 0;
  }

  close() {
    this.flush();
    if (this.ctx.state !== 'closed') this.ctx.close();
  }
}
