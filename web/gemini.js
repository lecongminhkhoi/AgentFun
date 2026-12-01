// Kết nối Gemini Live API bằng WebSocket thuần.
// Tài liệu: https://ai.google.dev/api/live
import { t } from './i18n.js';

const URL_BASE = 'wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContent';

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function fromBase64(text) {
  const s = atob(text);
  const bytes = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) bytes[i] = s.charCodeAt(i);
  return bytes.buffer;
}

export class LiveSession {
  // on: { ready, audio(buffer, rate), heard(text), said(text), interrupted, turnComplete, closed(reason, expected) }
  constructor({ key, model, instruction, on }) {
    Object.assign(this, { key, model, instruction, on });
    this.ready = false;
    this.closing = false;
  }

  // Trang bắt đầu nhanh và trang tham chiếu của Google đặt responseModalities ở hai chỗ khác nhau,
  // nên nếu kiểu thứ nhất bị từ chối trước khi sẵn sàng thì thử kiểu còn lại một lần.
  connect(nested = true) {
    const ws = new WebSocket(`${URL_BASE}?key=${encodeURIComponent(this.key)}`);
    this.ws = ws;
    this.timer = setTimeout(() => { if (!this.ready) ws.close(4000, t('timeout')); }, 12000);

    ws.onopen = () => {
      const setup = {
        model: `models/${this.model}`,
        systemInstruction: { parts: [{ text: this.instruction }] },
        inputAudioTranscription: {},
        outputAudioTranscription: {},
      };
      if (nested) setup.generationConfig = { responseModalities: ['AUDIO'] };
      else setup.responseModalities = ['AUDIO'];
      ws.send(JSON.stringify({ setup }));
    };

    // Xử lý tuần tự để âm thanh không bị đảo thứ tự khi khung đến dưới dạng Blob.
    let chain = Promise.resolve();
    ws.onmessage = (e) => {
      chain = chain.then(async () => {
        const text = typeof e.data === 'string' ? e.data : await new Response(e.data).text();
        if (this.ws === ws && !this.closing) this.handle(JSON.parse(text));
      }).catch((err) => console.error('Unreadable message', err));
    };

    ws.onclose = (e) => {
      if (this.ws !== ws) return;
      clearTimeout(this.timer);
      if (!this.ready && !this.closing && nested && e.code === 1007 && /responseModalities|generation_?config/i.test(e.reason)) {
        this.connect(false);
        return;
      }
      this.ready = false;
      this.on.closed(e.reason || t('closeCode', { code: e.code }), this.closing);
    };
  }

  handle(msg) {
    if (msg.setupComplete) {
      this.ready = true;
      clearTimeout(this.timer);
      this.on.ready();
      return;
    }
    const c = msg.serverContent;
    if (!c) return;
    if (c.interrupted) this.on.interrupted();
    if (c.inputTranscription?.text) this.on.heard(c.inputTranscription.text);
    if (c.outputTranscription?.text) this.on.said(c.outputTranscription.text);
    for (const part of c.modelTurn?.parts || []) {
      const d = part.inlineData;
      if (!d?.data) continue;
      const rate = Number(/rate=(\d+)/.exec(d.mimeType || '')?.[1]) || 24000;
      this.on.audio(fromBase64(d.data), rate);
    }
    if (c.turnComplete) this.on.turnComplete();
  }

  sendAudio(buffer) {
    if (!this.ready || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ realtimeInput: { audio: { data: toBase64(buffer), mimeType: 'audio/pcm;rate=16000' } } }));
  }

  close() {
    this.closing = true;
    this.ready = false;
    clearTimeout(this.timer);
    this.ws?.close(1000);
  }
}
