import { Face, STATES, THEMES } from './face.js';
import { Mic, Player } from './audio.js';
import { LiveSession } from './gemini.js';
import { LANGS, applyDom, detectLang, getLang, locale, setLang, t } from './i18n.js';

const $ = (id) => document.getElementById(id);
const bridge = window.AndroidBridge; // chỉ có khi chạy trong ứng dụng Android
const rear = new URLSearchParams(location.search).has('rear');
document.body.classList.toggle('rear', rear);
document.body.classList.toggle('android', !!bridge);

const IDLE_LIMIT_MS = 45000; // tự ngắt khi không ai nói, để đỡ tốn lượt miễn phí và pin
const VOICE_RMS = 0.025;
const MIC_TEST_MS = 20000;
const HOLD_TO_CLOSE_MS = 1200;

// ---------- cài đặt ----------
const face = new Face($('face'));
const defaults = { ...face.options, cameras: !bridge, model: 'gemini-3.8-live', darken: true, lang: detectLang(bridge?.systemLanguage?.()) };
const loadSettings = () => {
  let saved = {};
  try { saved = JSON.parse(localStorage.getItem('settings')) || {}; } catch { /* dùng mặc định */ }
  return { ...defaults, ...saved };
};
let settings = loadSettings();

const getKey = () => (bridge ? bridge.getKey() : localStorage.getItem('geminiKey')) || '';
const setKey = (v) => {
  if (bridge) bridge.setKey(v);
  else if (v) localStorage.setItem('geminiKey', v);
  else localStorage.removeItem('geminiKey');
};

// Đổi ngôn ngữ: dịch toàn trang và báo cho phần Android (để dịch thông báo gốc).
function applyLanguage() {
  setLang(settings.lang);
  bridge?.setLanguage?.(getLang());
  applyDom();
  for (const b of $('langs').children) b.setAttribute('aria-pressed', b.dataset.lang === getLang());
  keyNote();
  const idle = mode === 'off' && face.state === 'idle';
  if (idle) show('idle', restingBadge());
}

function applySettings() {
  if (getLang() !== settings.lang) applyLanguage();
  for (const k of ['theme', 'cutout', 'textWidth', 'eyeScale', 'brightness', 'clock', 'cameras']) face.options[k] = settings[k];
  if (!THEMES.includes(face.options.theme)) face.options.theme = 'classic';
  for (const b of $('themes').children) b.setAttribute('aria-pressed', b.dataset.theme === face.options.theme);
  if (rear) face.options.cameras = false;
}

// ---------- trạng thái ----------
let mode = 'off'; // off | connecting | live | mictest
let session = null;
let mic = null;
let player = null;
let micLevel = 0;
let micPeak = 0;
let lastVoice = 0;
let lastActivity = 0;
let speaking = false;     // người dùng đang nói
let turnDone = false;
let replied = false;      // lượt này đã có tiếng trả lời
let newReply = true;
let revertTimer = 0;
let demo = false;         // đang xem thử biểu cảm, giả lập âm lượng để mồm cử động

function show(state, badge, caption = '') {
  face.setState(state);
  const label = t(`state.${state}`);
  face.badge = badge ?? label;
  face.caption = caption;
  $('status').textContent = caption ? `${label}: ${caption}` : face.badge || label;
}

const restingBadge = () => t(getKey() ? 'tapTalk' : 'tapTest');

function stopAll() {
  clearTimeout(revertTimer);
  const s = session;
  session = null;
  s?.close();
  mic?.stop();
  mic = null;
  player?.close();
  player = null;
  mode = 'off';
  micLevel = 0;
  demo = false;
  speaking = turnDone = replied = false;
  newReply = true;
  $('talk').textContent = t('talk');
  $('mictest').textContent = t('micTest');
}

function rest() { stopAll(); show('idle', restingBadge()); }

// Hiện một trạng thái kết thúc trong chốc lát rồi về nghỉ.
function finish(state, badge, caption, ms = 5000) {
  stopAll();
  show(state, badge, caption);
  revertTimer = setTimeout(() => show('idle', restingBadge()), ms);
}

function micError(err) {
  const denied = err?.name === 'NotAllowedError';
  finish('waiting', t('micPermission'), denied ? t('micGrant') : t('micFail', { msg: err.message }), 8000);
}

const instruction = () => t('instruction', { date: new Date().toLocaleString(locale()) });

async function startTalk() {
  const key = getKey();
  if (!key) {
    finish('waiting', t('noKey'), t(rear ? 'noKeyRear' : 'noKeyMain'), 6000);
    return;
  }
  stopAll();
  mode = 'connecting';
  $('talk').textContent = t('stop');
  show('thinking', t('connecting'));
  player = new Player();
  player.ctx.resume(); // gọi ngay trong lúc chạm để trình duyệt cho phát tiếng
  const me = new LiveSession({
    key,
    model: settings.model.trim() || defaults.model,
    instruction: instruction(),
    on: {
      ready: async () => {
        const m = new Mic();
        mic = m;
        try {
          await m.start((pcm, rms) => {
            if (session !== me) return;
            micLevel = Math.min(1, rms * 7);
            if (rms > VOICE_RMS && !player.busy) { lastVoice = performance.now(); speaking = true; }
            me.sendAudio(pcm);
          });
        } catch (err) { if (session === me) micError(err); return; }
        if (session !== me) return;
        mode = 'live';
        lastActivity = performance.now();
        show('listening');
      },
      heard: () => { lastActivity = performance.now(); },
      said: (text) => {
        if (newReply) { face.caption = ''; newReply = false; }
        face.caption += text;
        $('status').textContent = face.caption;
      },
      audio: (buf, rate) => {
        lastActivity = performance.now();
        clearTimeout(revertTimer);
        speaking = false;
        turnDone = false;
        replied = true;
        face.setState('speaking');
        face.badge = t('state.speaking');
        player.play(buf, rate);
      },
      interrupted: () => { player.flush(); replied = false; newReply = true; show('listening'); },
      turnComplete: () => { turnDone = replied; replied = false; newReply = true; },
      closed: (reason, expected) => {
        if (session !== me || expected) return;
        finish('error', t('lost'), reason, 9000);
      },
    },
  });
  session = me;
  me.connect();
}

async function startMicTest() {
  stopAll();
  mode = 'mictest';
  micPeak = 0;
  $('mictest').textContent = t('micTestStop');
  show('listening', t('testing'));
  const m = new Mic();
  mic = m;
  revertTimer = setTimeout(rest, MIC_TEST_MS); // không để micro bật mãi
  try {
    await m.start((_, rms) => {
      micLevel = Math.min(1, rms * 7);
      micPeak = Math.max(micPeak, rms);
      const heard = micPeak > VOICE_RMS;
      face.badge = heard ? t('micWorks', { n: Math.round(micLevel * 100) }) : t('sayTest');
      $('status').textContent = face.badge;
    });
  } catch (err) { if (mic === m) micError(err); }
}

// Nhịp 20 lần/giây: cập nhật độ lớn âm thanh và chuyển trạng thái.
setInterval(() => {
  const now = performance.now();
  face.level = player?.busy ? player.level() : micLevel;
  if (demo) face.level = Math.abs(Math.sin(now / 95) * Math.sin(now / 260)) * 0.85;
  if (mode !== 'live') return;
  if (speaking && now - lastVoice > 900 && face.state === 'listening') {
    speaking = false;
    show('thinking');
  } else if (face.state === 'thinking' && now - lastVoice > 10000) {
    show('listening');
  }
  if (turnDone && !player.busy) {
    turnDone = false;
    const caption = face.caption;
    show('done', t('state.done'), caption);
    lastActivity = now;
    revertTimer = setTimeout(() => show('listening'), 1800);
  }
  if (!player.busy && now - lastActivity > IDLE_LIMIT_MS) rest();
}, 50);

// ---------- thao tác ----------
function toggle() {
  if (mode !== 'off') rest();
  else if (getKey()) startTalk();
  else startMicTest();
}

// Chạm nhanh để bắt đầu hoặc dừng; ở mặt sau, nhấn giữ hoặc bấm nút nguồn trên màn hình để tắt.
function closeRear() {
  rest();
  bridge?.closeRear();
}

let pressed = false;
let holdTimer = 0;
const canvas = $('face');
canvas.addEventListener('pointerdown', (e) => {
  face.poke(e.clientX, e.clientY);
  pressed = true;
  if (rear) holdTimer = setTimeout(() => { pressed = false; closeRear(); }, HOLD_TO_CLOSE_MS);
});
canvas.addEventListener('pointerup', () => {
  clearTimeout(holdTimer);
  if (pressed) toggle();
  pressed = false;
});
canvas.addEventListener('pointercancel', () => { clearTimeout(holdTimer); pressed = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
$('off').onclick = closeRear;
$('talk').onclick = () => (mode === 'connecting' || mode === 'live' ? rest() : startTalk());
$('mictest').onclick = () => (mode === 'mictest' ? rest() : startMicTest());
document.addEventListener('visibilitychange', () => { if (document.hidden && mode !== 'off') rest(); });

for (const [name, s] of Object.entries(STATES)) {
  const b = document.createElement('button');
  b.dataset.i18n = `state.${name}`;
  b.dataset.state = name;
  b.onclick = () => {
    stopAll();
    demo = name === 'speaking' || name === 'listening';
    const sample = { speaking: t('demoSpeak'), error: t('demoError') };
    show(name, undefined, sample[name] || '');
  };
  $('states').append(b);
}

function saveSettings() {
  localStorage.setItem('settings', JSON.stringify(settings));
  applySettings();
}

for (const code of Object.keys(LANGS)) {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = LANGS[code]; // tên mỗi ngôn ngữ luôn viết bằng chính ngôn ngữ đó
  b.dataset.lang = code;
  b.onclick = () => { settings.lang = code; saveSettings(); rest(); };
  $('langs').append(b);
}

for (const id of THEMES) {
  const b = document.createElement('button');
  b.type = 'button';
  b.dataset.i18n = `theme.${id}`;
  b.dataset.theme = id;
  b.onclick = () => { settings.theme = id; saveSettings(); };
  $('themes').append(b);
}

for (const id of ['cutout', 'textWidth', 'eyeScale', 'brightness', 'clock', 'cameras', 'model', 'darken']) {
  const el = $(id);
  const check = el.type === 'checkbox';
  el[check ? 'checked' : 'value'] = settings[id];
  el.addEventListener('input', () => {
    settings[id] = check ? el.checked : el.type === 'range' ? Number(el.value) : el.value;
    saveSettings();
  });
}
// Chỉnh ở màn hình chính thì mặt sau cập nhật theo.
addEventListener('storage', () => { settings = loadSettings(); applySettings(); });

const keyInput = $('key');
// Chưa có key thì mở sẵn hướng dẫn cho người mới cài.
const keyNote = () => {
  const saved = !!getKey();
  keyInput.placeholder = t(saved ? 'keySaved' : 'keyPlaceholder');
  $('guide').open = !saved;
};
$('getKeyPage').onclick = () => {
  if (bridge) bridge.openKeyPage();
  else window.open('https://aistudio.google.com/apikey', '_blank', 'noopener');
};
$('saveKey').onclick = () => {
  const v = keyInput.value.trim();
  if (!v) return;
  setKey(v);
  keyInput.value = '';
  keyNote();
  rest();
};
$('clearKey').onclick = () => { setKey(''); keyNote(); rest(); };

if (bridge) $('openRear').onclick = () => { rest(); $('rearResult').textContent = bridge.openRear(settings.darken); };

setLang(settings.lang);
applySettings();
applyLanguage();
show('idle', restingBadge());
