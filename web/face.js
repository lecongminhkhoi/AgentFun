// Khuôn mặt trợ lý, vẽ bằng canvas trong hệ toạ độ của màn hình sau 18 Pro (912 x 596).
import { wave, ring } from './themes.js';
import { Ox } from './ox3d.js';
import { t, locale } from './i18n.js';

export const W = 912;
export const H = 596;

export const THEMES = ['classic', 'wave', 'ring', 'ox'];
const CANVAS_THEMES = { wave, ring };

// open: độ mở mắt, browTilt: > 0 là đầu trong lông mày cụp xuống, smile: 1 là mắt cười.
export const STATES = {
  idle:      { color: [188, 214, 245], w: 150, h: 205, browTilt: 0,     browGap: 52, brow: 1, smile: 0, mark: '' },
  listening: { color: [25, 232, 240],  w: 168, h: 200, browTilt: -0.04, browGap: 62, brow: 1, smile: 0, mark: '' },
  thinking:  { color: [140, 244, 255], w: 170, h: 118, browTilt: 0.2,   browGap: 46, brow: 1, smile: 0, mark: '' },
  speaking:  { color: [60, 240, 214],  w: 166, h: 160, browTilt: 0.04,  browGap: 54, brow: 1, smile: 0, mark: '' },
  waiting:   { color: [255, 184, 40],  w: 160, h: 190, browTilt: -0.14, browGap: 56, brow: 1, smile: 0, mark: '?' },
  done:      { color: [64, 240, 150],  w: 176, h: 130, browTilt: 0,     browGap: 52, brow: 0, smile: 1, mark: '' },
  error:     { color: [255, 86, 104],  w: 166, h: 122, browTilt: 0.24,  browGap: 44, brow: 1, smile: 0, mark: '!' },
};

const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);

export class Face {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.state = 'idle';
    this.level = 0;           // âm lượng 0..1 (micro hoặc giọng trả lời)
    this.caption = '';
    this.badge = '';
    this.options = { theme: 'classic', cutout: 0.31, textWidth: 0.78, eyeScale: 1, brightness: 1, clock: true, cameras: false };
    this.pokeCount = 0;
    this.ox = null;
    this.cur = { ...STATES.idle, color: [...STATES.idle.color] };
    this.blinkAt = performance.now() + 2000;
    this.gaze = { x: 0, y: 0, tx: 0, ty: 0, next: 0 };
    this.particles = [];
    this.ripples = [];
    this.pokedUntil = 0;
    this.smoothLevel = 0;
    this.last = performance.now();
    this.resize();
    addEventListener('resize', () => this.resize());
    requestAnimationFrame((t) => this.frame(t));
  }

  resize() {
    const r = this.canvas.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 3);
    this.canvas.width = Math.max(1, Math.round(r.width * dpr));
    this.canvas.height = Math.max(1, Math.round(r.height * dpr));
  }

  setState(name) {
    if (!STATES[name] || name === this.state) return;
    this.state = name;
    if (name === 'done') this.burst(this.centerX(), 330, 26);
  }

  // Chạm vào mặt: gợn sóng, tia sáng và nheo mắt một chút.
  poke(clientX, clientY) {
    const r = this.canvas.getBoundingClientRect();
    const s = Math.min(r.width / W, r.height / H);
    const x = (clientX - r.left - (r.width - W * s) / 2) / s;
    const y = (clientY - r.top - (r.height - H * s) / 2) / s;
    this.ripples.push({ x, y, age: 0 });
    this.burst(x, y, 10);
    this.pokedUntil = performance.now() + 500;
    this.pokeCount++;
  }

  burst(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = rand(0, Math.PI * 2);
      const v = rand(60, 260);
      this.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: rand(0.5, 1.1), size: rand(3, 8) });
    }
  }

  centerX() {
    const left = W * this.options.cutout;
    return left + (W - left) / 2;
  }

  frame(now) {
    requestAnimationFrame((t) => this.frame(t));
    const quiet = this.state === 'idle' && !this.particles.length && !this.ripples.length;
    // Khi nghỉ chỉ vẽ ~30 khung/giây để đỡ pin; nhân vật 3D nặng hơn nên giới hạn chặt hơn.
    const minGap = this.options.theme === 'ox' ? (quiet ? 48 : 31) : (quiet ? 32 : 0);
    if (now - this.last < minGap) return;
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.update(now, dt);
    this.draw(now);
  }

  update(now, dt) {
    const target = STATES[this.state];
    const k = 1 - Math.exp(-dt * 12);
    for (const key of ['w', 'h', 'browTilt', 'browGap', 'brow', 'smile']) this.cur[key] = lerp(this.cur[key], target[key], k);
    const color = CANVAS_THEMES[this.options.theme]?.palette[this.state] || target.color;
    this.cur.color = this.cur.color.map((c, i) => lerp(c, color[i], k));
    this.smoothLevel = lerp(this.smoothLevel, this.level, 1 - Math.exp(-dt * 20));

    const g = this.gaze;
    if (this.state === 'thinking') {
      // Đảo mắt qua lại như đang đọc.
      g.tx = Math.sin(now / 260) * 34;
      g.ty = Math.sin(now / 900) * 8;
      if (Math.random() < dt * 14) {
        this.particles.push({ x: this.centerX() + rand(-190, 190), y: rand(390, 430), vx: rand(-20, 20), vy: rand(-60, -20), age: 0, life: rand(0.4, 0.9), size: rand(2, 6) });
      }
    } else if (now > g.next) {
      const calm = this.state === 'idle';
      g.tx = calm ? rand(-26, 26) : rand(-8, 8);
      g.ty = calm ? rand(-12, 12) : rand(-4, 4);
      g.next = now + rand(900, 3200);
    }
    g.x = lerp(g.x, g.tx, k);
    g.y = lerp(g.y, g.ty, k);

    for (const p of this.particles) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.97; p.vy *= 0.97; }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const r of this.ripples) r.age += dt;
    this.ripples = this.ripples.filter((r) => r.age < 0.7);
  }

  blink(now) {
    const dur = 170;
    if (now > this.blinkAt + dur) this.blinkAt = now + rand(2200, 6000);
    const t = (now - this.blinkAt) / dur;
    return t > 0 && t < 1 ? 1 - Math.sin(t * Math.PI) * 0.92 : 1;
  }

  draw(now) {
    const { ctx, canvas, cur, options } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    const s = Math.min(canvas.width / W, canvas.height / H);
    ctx.setTransform(s, 0, 0, s, (canvas.width - W * s) / 2, (canvas.height - H * s) / 2);

    const color = `rgb(${cur.color.map(Math.round).join(',')})`;
    const lvl = this.smoothLevel;
    const scale = options.eyeScale * Math.min(1, (W * (1 - options.cutout)) / 600);
    // Xê dịch rất chậm vài điểm ảnh để hạn chế lưu ảnh trên OLED.
    const cx = this.centerX() + this.gaze.x + Math.sin(now / 37000) * 5;
    let cy = 262 + this.gaze.y + Math.cos(now / 41000) * 5;
    if (this.state === 'speaking') cy -= lvl * 18;
    if (this.state === 'done') cy -= Math.abs(Math.sin(now / 190)) * 22;

    let open = this.blink(now);
    if (now < this.pokedUntil && this.state !== 'done') open *= 0.45;
    let w = cur.w * scale;
    let h = cur.h * scale;
    if (this.state === 'listening') { w *= 1 + lvl * 0.12; h *= 1 + lvl * 0.22; }
    if (this.state === 'speaking') { h *= 0.82 + lvl * 0.45; w *= 1.04 - lvl * 0.08; }
    const gap = 58 * scale;

    ctx.globalAlpha = options.brightness;
    const theme = CANVAS_THEMES[options.theme];
    let mark = null; // vị trí dấu ? hoặc ! của giao diện đang dùng
    if (options.theme === 'ox' && this.drawOx(now)) {
      mark = { markX: this.centerX() - 215 * scale, markY: 150 };
    } else if (theme) {
      mark = theme.draw(this, now, { cx, cy, scale, open: this.state === 'done' ? 1 : open });
    } else {
      for (const side of [-1, 1]) {
        const ex = cx + side * (w + gap) / 2;
        if (cur.smile < 0.98) this.drawEye(ex, cy, w, Math.max(10, h * open), color, (1 - cur.smile));
        if (cur.smile > 0.02) this.drawSmile(ex, cy, w, h, color, cur.smile);
        if (cur.brow > 0.02) this.drawBrow(ex, cy - (cur.h * scale) / 2 - cur.browGap * scale, w * 0.96, side, color, cur.brow);
      }
      mark = { markX: cx + w + gap / 2 + 42, markY: cy - h / 2 - 8 };
    }

    const sign = STATES[this.state].mark;
    if (sign) {
      ctx.save();
      ctx.fillStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 24;
      ctx.font = `800 ${86 * scale}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(sign, Math.min(W - 40, mark.markX), mark.markY + Math.sin(now / 280) * 8);
      ctx.restore();
    }

    this.drawEffects(color);
    this.drawFooter(color);
    ctx.globalAlpha = 1;
    if (options.cameras) this.drawCameras();
  }

  // Nhân vật 3D vẽ vào canvas WebGL riêng rồi dán lên. Trả về false nếu máy không dựng được.
  drawOx(now) {
    if (this.ox === false) return false;
    try {
      this.ox ||= new Ox();
      const image = this.ox.render({
        state: this.state,
        level: this.smoothLevel,
        blink: Math.max(0, (this.blink(now) - 0.08) / 0.92),
        look: this.gaze,
        poked: performance.now() < this.pokedUntil,
      }, now);
      // Khung vuông cao gần bằng màn hình, sừng không chạm mép trên.
      const size = Math.min(H - 6, W * (1 - this.options.cutout)) * Math.min(1, this.options.eyeScale);
      const { ctx } = this;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter'; // nền đen của canvas 3D không che gì phía dưới
      ctx.drawImage(image, this.centerX() - size / 2, H - size, size, size);
      ctx.restore();
      return true;
    } catch (err) {
      console.error('Cannot build the 3D character:', err.message);
      this.ox = false;
      return false;
    }
  }

  drawEye(x, y, w, h, color, alpha) {
    const { ctx } = this;
    const r = Math.min(w * 0.34, h / 2);
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.shadowColor = color;
    ctx.shadowBlur = 46;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(x - w / 2, y - h / 2, w, h, r);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.clip();
    ctx.fillStyle = 'rgba(0,0,0,0.09)';
    for (let ly = y - h / 2; ly < y + h / 2; ly += 11) ctx.fillRect(x - w / 2, ly, w, 3);
    if (h > 50) {
      ctx.fillStyle = 'rgba(255,255,255,0.72)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.2, y - h * 0.24, w * 0.12, Math.min(h * 0.08, w * 0.09), -0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + w * 0.03, y - h * 0.11, w * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  drawSmile(x, y, w, h, color, alpha) {
    const { ctx } = this;
    const hw = w / 2;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.fillStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 46;
    ctx.beginPath();
    ctx.moveTo(x - hw, y + h * 0.28);
    ctx.bezierCurveTo(x - hw * 0.75, y - h * 0.68, x + hw * 0.75, y - h * 0.68, x + hw, y + h * 0.28);
    ctx.quadraticCurveTo(x + hw * 0.93, y + h * 0.46, x + hw * 0.72, y + h * 0.3);
    ctx.bezierCurveTo(x + hw * 0.4, y - h * 0.14, x - hw * 0.4, y - h * 0.14, x - hw * 0.72, y + h * 0.3);
    ctx.quadraticCurveTo(x - hw * 0.93, y + h * 0.46, x - hw, y + h * 0.28);
    ctx.fill();
    ctx.restore();
  }

  drawBrow(x, y, w, side, color, alpha) {
    const { ctx, cur } = this;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.rotate(-side * cur.browTilt);
    ctx.strokeStyle = color;
    ctx.shadowColor = color;
    ctx.shadowBlur = 28;
    ctx.lineWidth = 22 * this.options.eyeScale;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-w / 2 + 10, 0);
    ctx.quadraticCurveTo(0, -12, w / 2 - 10, 0);
    ctx.stroke();
    ctx.restore();
  }

  drawEffects(color) {
    const { ctx } = this;
    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    const base = ctx.globalAlpha;
    for (const p of this.particles) {
      ctx.globalAlpha = base * (1 - p.age / p.life);
      const r = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - r);
      ctx.quadraticCurveTo(p.x, p.y, p.x + r, p.y);
      ctx.quadraticCurveTo(p.x, p.y, p.x, p.y + r);
      ctx.quadraticCurveTo(p.x, p.y, p.x - r, p.y);
      ctx.quadraticCurveTo(p.x, p.y, p.x, p.y - r);
      ctx.fill();
    }
    ctx.lineWidth = 4;
    for (const r of this.ripples) {
      for (const lag of [0, 0.12]) {
        const t = (r.age - lag) / 0.58;
        if (t <= 0 || t >= 1) continue;
        ctx.globalAlpha = base * (1 - t) * 0.7;
        ctx.beginPath();
        ctx.arc(r.x, r.y, 18 + t * 150, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Dưới mắt: phụ đề nếu có, nếu không thì nhãn trạng thái và đồng hồ.
  drawFooter(color) {
    const { ctx, options } = this;
    const left = W * options.cutout;
    const cx = this.centerX();
    // Vùng chữ hẹp hơn vùng hiển thị và căn giữa, nên cách xa cụm camera ở bên trái.
    const maxW = Math.max(160, (W - left) * options.textWidth - 24);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Nhân vật 3D chiếm cả chiều cao nên cần dải tối phía sau chữ.
    if (options.theme === 'ox') {
      const top = this.caption ? 370 : 425;
      const shade = ctx.createLinearGradient(0, top, 0, H);
      shade.addColorStop(0, 'rgba(0,0,0,0)');
      shade.addColorStop(0.45, 'rgba(0,0,0,0.82)');
      shade.addColorStop(1, '#000');
      ctx.fillStyle = shade;
      ctx.fillRect(left, top, W - left, H - top);
    }
    if (this.caption) {
      ctx.font = '500 28px system-ui, sans-serif';
      ctx.fillStyle = '#e8f6ff';
      this.wrap(this.caption, maxW).slice(-4).forEach((line, i) => ctx.fillText(line, cx, 440 + i * 38));
    } else {
      if (this.badge) {
        ctx.font = '700 26px system-ui, sans-serif';
        const bw = Math.min(maxW, ctx.measureText(this.badge).width + 66);
        ctx.fillStyle = color;
        const a = ctx.globalAlpha;
        ctx.globalAlpha = a * 0.16;
        ctx.beginPath();
        ctx.roundRect(cx - bw / 2, 452, bw, 46, 23);
        ctx.fill();
        ctx.globalAlpha = a;
        ctx.beginPath();
        ctx.arc(cx - bw / 2 + 25, 475, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillText(this.badge, cx + 11, 476, bw - 56);
      }
      if (options.clock && this.state === 'idle') {
        ctx.font = '500 34px system-ui, sans-serif';
        ctx.fillStyle = 'rgba(190,215,240,0.6)';
        ctx.fillText(new Date().toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }), cx, 535);
      }
    }
    ctx.restore();
  }

  // Ngắt dòng theo từ; chữ Hán/Nhật/Hàn không có dấu cách nên ngắt theo từng ký tự.
  wrap(text, maxW) {
    const tokens = text.trim().match(/[\u2e80-\u9fff\uff00-\uffef]|[^\s\u2e80-\u9fff\uff00-\uffef]+|\s+/g) || [];
    const lines = [];
    let line = '';
    for (const token of tokens) {
      const next = line + token;
      // Dấu câu không được rơi xuống đầu dòng mới.
      const sticky = /^[，。、；：？！）」』】》…,.;:?!)]/.test(token);
      if (!sticky && line.trim() && this.ctx.measureText(next).width > maxW) { lines.push(line.trim()); line = token.trimStart(); } else line = next;
    }
    if (line.trim()) lines.push(line.trim());
    return lines;
  }

  // Chỉ để xem trước trên máy tính: vị trí giả định của cụm camera.
  drawCameras() {
    const { ctx } = this;
    const cw = W * this.options.cutout;
    const r = Math.min(112, cw * 0.4);
    for (const y of [H * 0.27, H * 0.73]) {
      const g = ctx.createRadialGradient(cw / 2, y, 6, cw / 2, y, r);
      g.addColorStop(0, '#17304a');
      g.addColorStop(0.35, '#070c14');
      g.addColorStop(1, '#0c0f14');
      ctx.fillStyle = g;
      ctx.strokeStyle = '#333a45';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cw / 2, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}
