// Hai giao diện vẽ bằng canvas 2D: mắt sọc xanh và vòng LED.
// Mỗi giao diện nhận đối tượng Face để dùng chung trạng thái, âm lượng, chớp mắt và hướng nhìn.

const rgb = (c, k = 1, a = 1) => `rgba(${c.map((v) => Math.round(Math.min(255, v * k))).join(',')},${a})`;

// ---------- Mắt sọc xanh, hơi dẹt ----------
function waveEye(face, x, y, rx, ry, side, now) {
  const { ctx, cur } = face;
  const color = cur.color;
  ctx.save();
  ctx.translate(x, y);

  const halo = ctx.createRadialGradient(0, 0, ry * 0.5, 0, 0, rx * 1.35);
  halo.addColorStop(0, rgb(color, 0.6, 0.16));
  halo.addColorStop(1, rgb(color, 0.7, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(-rx * 1.4, -rx * 1.4, rx * 2.8, rx * 2.8);

  // Cắt phía trên theo đường xiên khi cáu, cắt phía dưới thành vòm khi cười.
  const angry = face.state === 'error' ? Math.max(0, cur.browTilt) : 0;
  if (angry > 0.01) {
    const top = -ry * 1.2;
    const drop = ry * 4.2 * angry;
    ctx.beginPath();
    ctx.moveTo(-rx * 1.4, side < 0 ? top : top + drop);
    ctx.lineTo(rx * 1.4, side < 0 ? top + drop : top);
    ctx.lineTo(rx * 1.4, ry * 2);
    ctx.lineTo(-rx * 1.4, ry * 2);
    ctx.clip();
  }
  if (cur.smile > 0.02) {
    ctx.beginPath();
    ctx.rect(-rx * 1.5, -ry * 2, rx * 3, ry * 4);
    ctx.ellipse(0, ry * (2.5 - 1.55 * cur.smile), rx * 0.8, ry * 1.1, 0, 0, Math.PI * 2);
    ctx.clip('evenodd');
  }

  const rows = 11;
  const rowH = (2 * ry) / rows;
  const [r, g, bl] = color;

  // Nền xanh đậm: hình bầu dục có mép lượn răng cưa theo từng sọc.
  const base = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  base.addColorStop(0, rgb([r, g * 0.8, bl]));
  base.addColorStop(0.55, rgb([r * 0.7, g * 0.66, bl * 0.9]));
  base.addColorStop(1, rgb([r * 0.35, g * 0.42, bl * 0.58]));
  ctx.fillStyle = base;
  const steps = 72;
  const edge = (dir, i) => {
    const yy = -ry + (2 * ry * i) / steps;
    const h = rx * Math.sqrt(Math.max(0, 1 - (yy / ry) ** 2));
    const jag = Math.sin((yy / rowH) * Math.PI * 2 + now / 260 + dir * 1.9 + side) * rx * 0.032;
    return [dir * Math.max(0, h + jag * Math.min(1, h / (rx * 0.3))), yy];
  };
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) ctx.lineTo(...edge(-1, i));
  for (let i = steps; i >= 0; i--) ctx.lineTo(...edge(1, i));
  ctx.fill();

  // Các sọc sáng hơi nghiêng, đầu bo tròn.
  const bright = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  bright.addColorStop(0, rgb(color, 1.22));
  bright.addColorStop(0.45, rgb(color, 1.12));
  bright.addColorStop(1, rgb([r * 0.6, g * 0.72, bl * 0.84]));
  ctx.strokeStyle = bright;
  ctx.lineCap = 'round';
  ctx.lineWidth = rowH * 0.54;
  for (let i = 1; i < rows - 1; i++) {
    const yy = -ry + (i + 0.5) * rowH;
    const h = rx * Math.sqrt(Math.max(0, 1 - (yy / ry) ** 2)) * 0.84;
    const shift = Math.sin(now / 240 + i * 1.7 + side) * rx * 0.035;
    ctx.beginPath();
    ctx.moveTo(-h + shift, yy - rowH * 0.1);
    ctx.quadraticCurveTo(0, yy + rowH * 0.05, h + shift, yy + rowH * 0.12);
    ctx.stroke();
  }

  // Vạch rời dưới đáy.
  ctx.strokeStyle = rgb(color, 0.45);
  ctx.lineWidth = rowH * 0.34;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.22, ry + rowH * 0.62);
  ctx.lineTo(rx * 0.24, ry + rowH * 0.66);
  ctx.stroke();
  ctx.restore();
}

export const wave = {
  palette: {
    idle: [0, 208, 255], listening: [0, 224, 255], thinking: [30, 190, 255], speaking: [0, 216, 255],
    waiting: [255, 190, 40], done: [40, 240, 170], error: [255, 70, 100],
  },
  draw(face, now, f) {
    const { cur, state } = face;
    const lvl = face.smoothLevel;
    const s = f.scale;
    let rx = 112 * s;
    let ry = 82 * s;
    if (state === 'listening') { rx *= 1 + lvl * 0.1; ry *= 1.08 + lvl * 0.2; }
    if (state === 'speaking') { ry *= 0.85 + lvl * 0.4; rx *= 1.03 - lvl * 0.05; }
    if (state === 'thinking') ry *= 0.72;
    ry = Math.max(8, ry * f.open);
    const dist = rx + 36 * s;
    for (const side of [-1, 1]) waveEye(face, f.cx + side * dist, f.cy + 14, rx, ry, side, now);
    return { markX: f.cx + dist + rx * 0.72, markY: f.cy - 96 * s };
  },
};

// ---------- Vòng LED: hai nửa vòng úp nhanh vào nhau thành hình tròn ----------
const SNAP_MS = 520;

// Độ tách của hai nửa theo thời gian từ lúc bắt đầu: bung ra, rồi sập vào, nảy nhẹ.
function snapGap(t) {
  if (t < 0 || t > 1) return 0;
  if (t < 0.45) return Math.sin((t / 0.45) * Math.PI / 2);
  if (t < 0.65) return 1 - ((t - 0.45) / 0.2) ** 2;
  return -Math.sin(((t - 0.65) / 0.35) * Math.PI) * 0.12;
}

export const ring = {
  palette: {
    idle: [255, 34, 58], listening: [255, 48, 70], thinking: [255, 40, 110], speaking: [255, 52, 62],
    waiting: [255, 176, 32], done: [50, 240, 140], error: [255, 20, 20],
  },
  next: 0,
  start: -1e9,
  seen: '',
  draw(face, now, f) {
    const { ctx, cur, state } = face;
    const lvl = face.smoothLevel;
    const s = f.scale;
    // Úp lại định kỳ, khi đổi trạng thái và khi được chạm.
    const trigger = `${state}|${face.pokeCount}`;
    if (trigger !== this.seen || (now > this.next && state !== 'speaking' && state !== 'thinking')) {
      this.seen = trigger;
      this.start = now;
      this.next = now + 2400 + Math.random() * 2200;
    }
    const t = (now - this.start) / SNAP_MS;
    let gap = snapGap(t) * 62 * s;
    if (state === 'speaking') gap += lvl * 40 * s;
    const flash = t > 0.62 && t < 1 ? 1 - (t - 0.62) / 0.38 : 0;

    let R = 98 * s;
    if (state === 'listening') R *= 1 + lvl * 0.2;
    const width = 34 * s * (1 + flash * 0.18);
    const spin = state === 'thinking' ? (now / 210) % (Math.PI * 2) : 0;
    const shake = state === 'error' ? Math.sin(now / 28) * 5 : 0;
    const dist = 150 * s;
    const color = rgb(cur.color);
    const split = 0.17; // khe hở hai bên

    for (const side of [-1, 1]) {
      ctx.save();
      ctx.translate(f.cx + side * dist + shake, f.cy + 6);
      ctx.rotate(spin * (side < 0 ? 1 : -1));
      ctx.strokeStyle = color;
      ctx.shadowColor = color;
      ctx.shadowBlur = 30 + flash * 40;
      ctx.lineWidth = width;
      ctx.lineCap = 'butt';
      const alpha = ctx.globalAlpha;
      // Nửa trên
      ctx.beginPath();
      ctx.arc(0, -gap, R, Math.PI + split, Math.PI * 2 - split);
      ctx.stroke();
      // Nửa dưới mờ đi khi cười, chỉ còn hai vòm ^ ^
      ctx.globalAlpha = alpha * (1 - cur.smile);
      ctx.beginPath();
      ctx.arc(0, gap, R, split, Math.PI - split);
      ctx.stroke();
      // Vệt sáng mảnh trên thanh LED
      ctx.shadowBlur = 0;
      ctx.lineWidth = width * 0.18;
      ctx.strokeStyle = `rgba(255,235,235,${0.35 + flash * 0.5})`;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(0, -gap, R + width * 0.2, Math.PI * 1.2, Math.PI * 1.42);
      ctx.stroke();
      ctx.restore();
    }
    return { markX: f.cx + dist + R + 20, markY: f.cy - R - 6 };
  },
};
