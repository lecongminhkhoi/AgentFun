// Nhân vật bò vàng "Ngưu Lai" dựng 3D bằng ray marching trong một shader WebGL.
// Không dùng thư viện hay tệp mô hình: toàn bộ hình khối được mô tả bằng hàm khoảng cách.

const VERT = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uMouth, uBlink, uBrow, uSmile, uBounce;
uniform vec2 uLook;       // hướng nhìn của con ngươi
uniform vec3 uHead;       // xoay ngang, gật, nghiêng
uniform vec3 uElbowL, uHandL, uElbowR, uHandR;

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float smin(float a, float b, float k) { float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) - k * h * (1.0 - h); }
float ell(vec3 p, vec3 r) { float k0 = length(p / r), k1 = length(p / (r * r)); return k0 * (k0 - 1.0) / k1; }
float cone(vec3 p, vec3 a, vec3 b, float ra, float rb) {
  vec3 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h) - mix(ra, rb, h);
}

float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  float n = dot(i, vec3(1.0, 57.0, 113.0));
  vec4 a = fract(sin(vec4(n, n + 1.0, n + 57.0, n + 58.0)) * 43758.5453);
  vec4 b = fract(sin(vec4(n + 113.0, n + 114.0, n + 170.0, n + 171.0)) * 43758.5453);
  return mix(mix(mix(a.x, a.y, f.x), mix(a.z, a.w, f.x), f.y), mix(mix(b.x, b.y, f.x), mix(b.z, b.w, f.x), f.y), f.z);
}

// Đưa điểm về hệ toạ độ của đầu (quay quanh cổ).
vec3 headSpace(vec3 p) {
  vec3 q = p - vec3(0.0, 0.2, 0.0);
  q.xz = rot(uHead.x) * q.xz;
  q.yz = rot(uHead.y) * q.yz;
  q.xy = rot(uHead.z) * q.xy;
  return q + vec3(0.0, 0.2, 0.0);
}

// Trả về (khoảng cách, mã vật liệu).
vec2 pick(vec2 a, float d, float m) { return d < a.x ? vec2(d, m) : a; }

vec2 map(vec3 p) {
  p.y -= uBounce;
  // Thân và tay
  float body = ell(p - vec3(0.0, -0.52, -0.02), vec3(0.47, 0.66, 0.36));
  body = smin(body, ell(p - vec3(0.0, -0.12, -0.02), vec3(0.38, 0.34, 0.31)), 0.18);
  vec3 sl = vec3(-0.36, -0.10, 0.0), sr = vec3(0.36, -0.10, 0.0);
  float armL = min(cone(p, sl, uElbowL, 0.17, 0.12), cone(p, uElbowL, uHandL, 0.12, 0.095));
  float armR = min(cone(p, sr, uElbowR, 0.17, 0.12), cone(p, uElbowR, uHandR, 0.12, 0.095));
  body = smin(body, min(armL, armR), 0.08);

  // Đầu
  vec3 h = headSpace(p);
  float head = ell(h - vec3(0.0, 0.62, 0.0), vec3(0.47, 0.50, 0.40));
  head = smin(head, ell(h - vec3(0.0, 0.36, 0.06), vec3(0.40, 0.30, 0.34)), 0.14);
  vec2 res = vec2(smin(body, head, 0.10), 1.0);

  // Bàn tay xám
  vec3 dl = normalize(uHandL - uElbowL), dr = normalize(uHandR - uElbowR);
  float hands = min(cone(p, uHandL, uHandL + dl * 0.13, 0.13, 0.10), cone(p, uHandR, uHandR + dr * 0.13, 0.13, 0.10));
  // Ngón cái hướng vào phía trong
  vec3 tl = normalize(vec3(-dl.y, dl.x, 0.0)), tr = normalize(vec3(dr.y, -dr.x, 0.0));
  hands = smin(hands, cone(p, uHandL, uHandL - tl * 0.17 + dl * 0.07, 0.07, 0.04), 0.03);
  hands = smin(hands, cone(p, uHandR, uHandR - tr * 0.17 + dr * 0.07, 0.07, 0.04), 0.03);
  res = pick(res, hands, 3.0);

  // Sừng và tai, đối xứng hai bên
  vec3 m = vec3(abs(h.x), h.y, h.z);
  float horn = smin(cone(m, vec3(0.27, 0.99, -0.04), vec3(0.50, 1.12, -0.04), 0.095, 0.072),
                    cone(m, vec3(0.50, 1.12, -0.04), vec3(0.52, 1.36, -0.02), 0.072, 0.028), 0.04);
  res = pick(res, horn, 4.0);
  vec3 e = m - vec3(0.60, 0.74, -0.08);
  e.xy = rot(-0.32) * e.xy;
  float ear = ell(e, vec3(0.23, 0.11, 0.075));
  ear = max(ear, -ell(e - vec3(0.02, 0.0, 0.07), vec3(0.16, 0.065, 0.05)));
  res = pick(res, ear, 5.0);

  // Mõm: phần trên và môi dưới chuyển động khi nói
  float open = uMouth * 0.15;
  float upper = ell(h - vec3(0.0, 0.40, 0.37), vec3(0.31, 0.17, 0.19));
  upper = smin(upper, ell(h - vec3(0.0, 0.46, 0.42), vec3(0.19, 0.11, 0.15)), 0.06);
  float nostril = ell(vec3(abs(h.x) - 0.09, h.y - 0.485, h.z - 0.555), vec3(0.036, 0.024, 0.05));
  upper = max(upper, -nostril);
  float lower = ell(h - vec3(0.0, 0.25 - open, 0.35), vec3(0.27, 0.095, 0.17));
  res = pick(res, upper, 2.0);
  res = pick(res, lower, 2.0);
  // Khoang miệng tối nằm lùi phía sau hai môi (đủ dày để không sinh vệt trên nền)
  float inside = ell(h - vec3(0.0, 0.29 - open * 0.55, 0.35), vec3(0.22, 0.045 + open * 0.7, 0.13));
  res = pick(res, inside, 6.0);
  return res;
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0025, -0.0025);
  return normalize(e.xyy * map(p + e.xyy).x + e.yyx * map(p + e.yyx).x + e.yxy * map(p + e.yxy).x + e.xxx * map(p + e.xxx).x);
}

// Mắt lim dim và lông mày được vẽ trực tiếp lên mặt.
vec3 paintFace(vec3 col, vec3 h) {
  if (h.z < 0.1) return col;
  float side = sign(h.x);
  vec2 q = vec2(abs(h.x) - 0.19, h.y - 0.70);
  q = rot(-0.07) * q;
  float lid = mix(0.012, 0.040, uBlink);             // mí trên phẳng, hạ xuống khi chớp
  float eye = (length(q / vec2(0.115, 0.068)) - 1.0) * 0.068;
  eye = max(eye, q.y - lid + 0.012 * (1.0 - uBlink));
  eye = max(eye, -q.y - mix(0.0, 0.05, uBlink));
  if (uSmile > 0.5) {
    // Cười: mắt thành vòng cung.
    float arc = abs(length((q - vec2(0.0, -0.05)) / vec2(1.0, 0.85)) - 0.085) - 0.012;
    arc = max(arc, -q.y + 0.0);
    col = mix(col, vec3(0.09, 0.05, 0.03), smoothstep(0.004, -0.004, arc));
  } else {
    vec3 white = vec3(0.93, 0.91, 0.84);
    vec2 pu = q - uLook * vec2(side > 0.0 ? 0.035 : -0.035, 0.012);
    float pupil = (length(pu / vec2(0.047, 0.060)) - 1.0) * 0.047;
    vec3 eyeCol = mix(white, vec3(0.035, 0.025, 0.02), smoothstep(0.004, -0.004, pupil));
    eyeCol = mix(eyeCol, vec3(1.0), smoothstep(0.012, 0.006, length(pu - vec2(-0.016, 0.004))));
    col = mix(col, eyeCol, smoothstep(0.003, -0.003, eye));
    // Viền mí trên đậm
    float line = max(abs(q.y - lid + 0.012 * (1.0 - uBlink)) - 0.008, abs(q.x) - 0.108);
    col = mix(col, vec3(0.12, 0.07, 0.02), smoothstep(0.003, -0.003, line));
  }
  // Lông mày mảnh
  vec2 b = vec2(abs(h.x) - 0.19, h.y - 0.835);
  b = rot(-uBrow) * b;
  float brow = max(abs(b.y + b.x * b.x * 1.7 - 0.008) - 0.011 * (1.0 - abs(b.x) * 3.5), abs(b.x) - 0.15);
  return mix(col, vec3(0.08, 0.05, 0.03), smoothstep(0.003, -0.003, brow));
}

void main() {
  vec2 uv = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y;
  vec3 ro = vec3(0.0, 0.34, 4.6);
  vec3 rd = normalize(vec3(uv * 1.16, -4.6));
  // Chỉ dò trong khối cầu bao quanh nhân vật để đỡ tốn GPU.
  vec3 oc = ro - vec3(0.0, 0.15, 0.0);
  float b = dot(oc, rd), c = dot(oc, oc) - 2.9;
  float disc = b * b - c;
  if (disc < 0.0) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
  float t = max(0.0, -b - sqrt(disc)), far = -b + sqrt(disc);
  vec2 hit = vec2(-1.0);
  float closest = 1.0;
  for (int i = 0; i < 90; i++) {
    vec2 d = map(ro + rd * t);
    closest = min(closest, d.x);
    if (d.x < 0.0016) { hit = d; break; }
    t += d.x * 0.9;
    if (t > far) break;
  }
  if (hit.x < 0.0) {
    // Viền sáng vàng rất nhẹ quanh nhân vật.
    gl_FragColor = vec4(vec3(0.22, 0.14, 0.02) * smoothstep(0.09, 0.0, closest) * 0.7, 1.0);
    return;
  }
  vec3 p = ro + rd * t;
  vec3 n = normalAt(p);
  vec3 local = p - vec3(0.0, uBounce, 0.0);
  vec3 h = headSpace(local);
  float m = hit.y;

  vec3 col;
  float gloss = 0.05;
  if (m < 1.5) {
    float fur = noise(local * 46.0) * 0.6 + noise(local * 17.0) * 0.4;
    col = vec3(0.96, 0.66, 0.04) * (0.86 + 0.26 * fur);
    n = normalize(n + (vec3(noise(local * 38.0), noise(local * 38.0 + 7.0), noise(local * 38.0 + 13.0)) - 0.5) * 0.34);
    col = paintFace(col, h);
  } else if (m < 2.5) {
    col = vec3(0.66, 0.54, 0.62); gloss = 0.18;
    if (abs(h.x) < 0.13 && abs(h.y - 0.485) < 0.032 && h.z > 0.46 && length(vec2((abs(h.x) - 0.09) / 0.04, (h.y - 0.485) / 0.027)) < 1.0) col *= 0.35;
  } else if (m < 3.5) { col = vec3(0.63, 0.57, 0.66); gloss = 0.14; }
  else if (m < 4.5) { col = vec3(0.34, 0.31, 0.38) * (0.9 + 0.2 * noise(local * 22.0)); gloss = 0.3; }
  else if (m < 5.5) { vec3 e = vec3(abs(h.x), h.y, h.z) - vec3(0.60, 0.74, -0.08); col = e.z > 0.012 ? vec3(0.86, 0.55, 0.30) : vec3(0.94, 0.63, 0.04); }
  else {
    col = vec3(0.16, 0.02, 0.04);
    col = mix(col, vec3(0.65, 0.18, 0.22), smoothstep(-0.02, -0.07, h.y - 0.29 + uMouth * 0.0825));
  }

  vec3 light = normalize(vec3(-0.55, 0.65, 0.75));
  float diff = clamp(dot(n, light) * 0.75 + 0.25, 0.0, 1.0);
  float ao = clamp(0.45 + 0.55 * map(p + n * 0.09).x / 0.09, 0.0, 1.0);
  float spec = pow(clamp(dot(reflect(rd, n), light), 0.0, 1.0), 24.0) * gloss;
  float rim = pow(1.0 - clamp(dot(n, -rd), 0.0, 1.0), 3.0);
  vec3 lit = col * (vec3(0.24, 0.22, 0.30) + vec3(1.02, 0.95, 0.84) * diff) * (0.55 + 0.45 * ao);
  lit += spec + rim * vec3(0.45, 0.35, 0.16) * (m < 1.5 ? 1.0 : 0.45);
  gl_FragColor = vec4(pow(clamp(lit, 0.0, 1.0), vec3(0.95)), 1.0);
}
`;

const mix = (a, b, t) => a + (b - a) * t;

export class Ox {
  constructor(size = 480) {
    this.canvas = document.createElement('canvas');
    this.canvas.width = this.canvas.height = size;
    const gl = this.canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('WebGL is not supported');
    this.gl = gl;
    this.setup();
    this.canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    this.canvas.addEventListener('webglcontextrestored', () => { this.setup(); this.lost = false; });
    this.pose = { mouth: 0, armL: 0, armR: 0, brow: 0, smile: 0, yaw: 0, pitch: 0, roll: 0 };
  }

  setup() {
    const gl = this.gl;
    const compile = (type, source) => {
      const s = gl.createShader(type);
      gl.shaderSource(s, source);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      return s;
    };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    this.loc = {};
    for (const name of ['uRes', 'uTime', 'uMouth', 'uBlink', 'uBrow', 'uSmile', 'uBounce', 'uLook', 'uHead', 'uElbowL', 'uHandL', 'uElbowR', 'uHandR']) {
      this.loc[name] = gl.getUniformLocation(program, name);
    }
  }

  // Vị trí khuỷu và bàn tay theo độ giơ (0: buông xuống, 1: giơ cao); wave làm cẳng tay vẫy.
  arm(side, raise, wave) {
    const upper = mix(0.28, 2.0, raise);                // góc bắp tay tính từ phương thẳng xuống
    const fore = mix(0.12, 2.78, raise) + wave;
    const elbow = [side * (0.36 + Math.sin(upper) * 0.36), -0.10 - Math.cos(upper) * 0.36, 0.06 + raise * 0.16];
    const hand = [elbow[0] + side * Math.sin(fore) * 0.40, elbow[1] - Math.cos(fore) * 0.40, elbow[2] + 0.14];
    return [elbow, hand];
  }

  render({ state, level, blink, look, poked }, now) {
    if (this.lost) return this.canvas;
    const t = now / 1000;
    const goal = { mouth: 0, armL: 0, armR: 0, brow: 0.06, smile: 0, yaw: look.x * 0.004, pitch: 0, roll: 0 };
    let waveL = 0;
    let waveR = 0;
    let bounce = Math.sin(t * 1.8) * 0.012;
    if (state === 'listening') { goal.brow = 0.14; goal.pitch = -0.06; goal.armL = 0.12 + level * 0.15; goal.roll = 0.07; }
    if (state === 'thinking') { goal.brow = -0.12; goal.roll = -0.14; goal.yaw = Math.sin(t * 2.2) * 0.2; goal.armR = 0.45; waveR = -0.9; }
    if (state === 'speaking') {
      goal.mouth = Math.min(1, level * 1.7);
      // Vừa nói vừa giơ tay diễn tả, đổi tay sau vài giây.
      const turn = Math.floor(t / 3.4) % 3;
      const gesture = 0.5 + Math.sin(t * 4.2) * 0.14 + level * 0.18;
      goal.armR = turn !== 1 ? gesture : 0.08;
      goal.armL = turn !== 0 ? gesture * 0.9 : 0.08;
      waveR = Math.sin(t * 5.5) * 0.18;
      waveL = Math.sin(t * 5.1 + 1.7) * 0.18;
      goal.pitch = -level * 0.1;
      goal.yaw += Math.sin(t * 1.9) * 0.1;
    }
    if (state === 'waiting') { goal.armR = 0.92; waveR = Math.sin(t * 6) * 0.3; goal.brow = 0.2; goal.roll = 0.1; }
    if (state === 'done') { goal.armL = goal.armR = 1; waveL = waveR = Math.sin(t * 11) * 0.25; goal.smile = 1; bounce = Math.abs(Math.sin(t * 7)) * 0.07; }
    if (state === 'error') { goal.brow = -0.34; goal.yaw = Math.sin(t * 13) * 0.16; goal.pitch = 0.1; }
    if (poked) { goal.armR = 0.95; waveR = Math.sin(t * 16) * 0.4; }

    const p = this.pose;
    const dt = Math.min(0.25, (now - (this.last ?? now - 16)) / 1000);
    this.last = now;
    for (const k of Object.keys(goal)) {
      const speed = k === 'mouth' ? 40 : k === 'smile' ? 1000 : 11;
      p[k] = mix(p[k], goal[k], 1 - Math.exp(-dt * speed));
    }

    const gl = this.gl;
    const u = this.loc;
    const [elbowL, handL] = this.arm(-1, p.armL, waveL * p.armL);
    const [elbowR, handR] = this.arm(1, p.armR, waveR * p.armR);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(u.uRes, this.canvas.width, this.canvas.height);
    gl.uniform1f(u.uTime, t);
    gl.uniform1f(u.uMouth, p.mouth);
    gl.uniform1f(u.uBlink, blink);
    gl.uniform1f(u.uBrow, p.brow);
    gl.uniform1f(u.uSmile, p.smile);
    gl.uniform1f(u.uBounce, bounce);
    gl.uniform2f(u.uLook, Math.max(-1, Math.min(1, look.x / 30)), Math.max(-1, Math.min(1, -look.y / 14)));
    gl.uniform3f(u.uHead, p.yaw, p.pitch, p.roll);
    gl.uniform3fv(u.uElbowL, elbowL);
    gl.uniform3fv(u.uHandL, handL);
    gl.uniform3fv(u.uElbowR, elbowR);
    gl.uniform3fv(u.uHandR, handR);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    return this.canvas;
  }
}
