// Ngôn ngữ giao diện và ngôn ngữ trợ lý: Tiếng Việt (vi), English (en), 中文 (zh).
// Muốn thêm ngôn ngữ: thêm một khoá vào LANGS, một cột vào mỗi mục của T, và mục tương ứng trong Strings.java.

export const LANGS = { vi: 'Tiếng Việt', en: 'English', zh: '中文' };
const LOCALES = { vi: 'vi-VN', en: 'en-US', zh: 'zh-CN' };

const T = {
  faceAria: {
    vi: 'Khuôn mặt trợ lý, chạm để bắt đầu hoặc dừng',
    en: 'Assistant face, tap to start or stop',
    zh: '助手的脸，点击开始或停止',
  },
  offAria: { vi: 'Tắt trợ lý', en: 'Turn off the assistant', zh: '关闭助手' },
  talk: { vi: 'Bắt đầu nói', en: 'Start talking', zh: '开始说话' },
  stop: { vi: 'Dừng', en: 'Stop', zh: '停止' },
  micTest: { vi: 'Thử micro', en: 'Test microphone', zh: '测试麦克风' },
  micTestStop: { vi: 'Dừng thử', en: 'Stop test', zh: '停止测试' },
  openRear: { vi: 'Đưa ra màn hình sau', en: 'Send to the rear screen', zh: '移到背屏' },
  darken: {
    vi: 'Tắt đen màn hình trước khi đưa ra mặt sau (chạm hai lần để bật lại)',
    en: 'Black out the front screen when sending to the rear (double-tap to turn it back on)',
    zh: '移到背屏时让前屏变黑（双击恢复）',
  },

  secLang: { vi: 'Ngôn ngữ', en: 'Language', zh: '语言' },
  secTheme: { vi: 'Giao diện', en: 'Appearance', zh: '外观' },
  secStates: { vi: 'Xem thử biểu cảm', en: 'Preview expressions', zh: '预览表情' },
  secLayout: { vi: 'Căn chỉnh màn hình sau', en: 'Rear screen layout', zh: '背屏布局' },

  'theme.classic': { vi: 'Mắt cổ điển', en: 'Classic eyes', zh: '经典眼睛' },
  'theme.wave': { vi: 'Mắt sọc xanh', en: 'Blue striped eyes', zh: '蓝色条纹眼' },
  'theme.ring': { vi: 'LED vòng tròn', en: 'LED rings', zh: 'LED 圆环' },
  'theme.ox': { vi: 'Ngưu Lai 3D', en: 'Ngưu Lai 3D', zh: 'Ngưu Lai 3D' },

  'state.idle': { vi: 'Nghỉ', en: 'Idle', zh: '待机' },
  'state.listening': { vi: 'Đang nghe', en: 'Listening', zh: '正在听' },
  'state.thinking': { vi: 'Đang nghĩ', en: 'Thinking', zh: '思考中' },
  'state.speaking': { vi: 'Đang trả lời', en: 'Answering', zh: '回答中' },
  'state.waiting': { vi: 'Cần bạn', en: 'Needs you', zh: '需要你' },
  'state.done': { vi: 'Xong', en: 'Done', zh: '完成' },
  'state.error': { vi: 'Lỗi', en: 'Error', zh: '出错' },

  guideTitle: { vi: 'Cách lấy API key (miễn phí)', en: 'How to get an API key (free)', zh: '如何获取 API 密钥（免费）' },
  guideNeed: {
    vi: 'Bạn cần: từ <b>18 tuổi</b> trở lên, một tài khoản Google và mạng Internet.',
    en: 'You need: to be <b>18 or older</b>, a Google account and an Internet connection.',
    zh: '你需要：年满 <b>18 岁</b>、一个 Google 账号以及网络连接。',
  },
  getKeyPage: { vi: 'Mở trang lấy key', en: 'Open the key page', zh: '打开获取密钥页面' },
  g1: {
    vi: 'Bấm nút trên. Trang <b>aistudio.google.com/apikey</b> mở trong trình duyệt.',
    en: 'Tap the button above. <b>aistudio.google.com/apikey</b> opens in your browser.',
    zh: '点击上面的按钮，浏览器会打开 <b>aistudio.google.com/apikey</b>。',
  },
  g2: {
    vi: 'Đăng nhập Google, đọc và đồng ý điều khoản. Người dùng mới thường được tạo sẵn một key.',
    en: 'Sign in to Google, read and accept the terms. New users usually get a key created for them.',
    zh: '登录 Google，阅读并同意条款。新用户通常会自动创建好一个密钥。',
  },
  g3: {
    vi: 'Nếu chưa có key, bấm <b>Create API key</b>.<br>Đã từng dùng Google Cloud mà không thấy dự án để chọn: vào <b>Projects → Import projects</b>, chọn dự án, bấm <b>Import</b>, rồi quay lại trang <b>API Keys</b>.',
    en: 'If you have no key yet, tap <b>Create API key</b>.<br>If you have used Google Cloud before and see no project to pick: open <b>Projects → Import projects</b>, choose a project, tap <b>Import</b>, then go back to the <b>API Keys</b> page.',
    zh: '如果还没有密钥，点击 <b>Create API key</b>。<br>如果以前用过 Google Cloud 但看不到可选的项目：进入 <b>Projects → Import projects</b>，选择项目并点击 <b>Import</b>，然后回到 <b>API Keys</b> 页面。',
  },
  g4: { vi: '<b>Sao chép</b> key vừa tạo.', en: '<b>Copy</b> the key you just created.', zh: '<b>复制</b>刚创建的密钥。' },
  g5: {
    vi: 'Quay lại AgentFun, nhấn giữ vào ô bên dưới, chọn <b>Dán</b>, rồi bấm <b>Lưu</b>. Ô sẽ ghi “Đã lưu key”.',
    en: 'Come back to AgentFun, long-press the box below, choose <b>Paste</b>, then tap <b>Save</b>. The box will say “Key saved”.',
    zh: '回到 AgentFun，长按下方输入框，选择<b>粘贴</b>，再点击<b>保存</b>。输入框会显示“已保存密钥”。',
  },
  g6: {
    vi: 'Bấm <b>Đưa ra màn hình sau</b>, chạm vào đôi mắt và bắt đầu nói.',
    en: 'Tap <b>Send to the rear screen</b>, tap the eyes and start talking.',
    zh: '点击<b>移到背屏</b>，点一下眼睛，开始说话。',
  },
  safeTitle: { vi: 'Giữ an toàn', en: 'Keep it safe', zh: '注意安全' },
  s1: {
    vi: 'Key giống như mật khẩu: không gửi cho ai, không chụp màn hình. Mỗi người dùng key của mình.',
    en: 'A key is like a password: do not share it or screenshot it. Everyone should use their own key.',
    zh: '密钥就像密码：不要发给别人，也不要截图。每个人都应使用自己的密钥。',
  },
  s2: {
    vi: 'Muốn miễn phí thì đừng bật thanh toán (billing) cho dự án đó.',
    en: 'To stay free, do not turn on billing for that project.',
    zh: '想保持免费，就不要为该项目开启结算（billing）。',
  },
  s3: {
    vi: 'Lỡ lộ key: tạo key mới, lưu vào AgentFun, rồi tắt hoặc xoá key cũ trên Google.',
    en: 'If a key leaks: create a new key, save it in AgentFun, then disable or delete the old key on Google.',
    zh: '如果密钥泄露：创建新密钥，保存到 AgentFun，然后在 Google 上停用或删除旧密钥。',
  },
  errTitle: { vi: 'Khi mắt chuyển đỏ', en: 'When the eyes turn red', zh: '当眼睛变红时' },
  e1: {
    vi: 'Báo key không hợp lệ: sao chép lại đủ cả key, hoặc tạo key mới (một số key cũ không còn được chấp nhận).',
    en: 'Invalid key: copy the whole key again, or create a new one (some older keys are no longer accepted).',
    zh: '提示密钥无效：重新完整复制密钥，或创建新密钥（部分旧密钥已不再被接受）。',
  },
  e2: {
    vi: 'Báo hết hạn mức (quota): lượt miễn phí đã hết, thử lại sau.',
    en: 'Quota exceeded: the free allowance is used up, try again later.',
    zh: '提示超出配额：免费额度已用完，请稍后再试。',
  },
  e3: { vi: 'Không kết nối được: kiểm tra mạng.', en: 'Cannot connect: check your network.', zh: '无法连接：请检查网络。' },

  save: { vi: 'Lưu', en: 'Save', zh: '保存' },
  clear: { vi: 'Xoá', en: 'Delete', zh: '删除' },
  keyPlaceholder: { vi: 'Dán Gemini API key vào đây', en: 'Paste your Gemini API key here', zh: '在此粘贴 Gemini API 密钥' },
  keySaved: { vi: 'Đã lưu key (nhập để thay)', en: 'Key saved (type to replace)', zh: '已保存密钥（输入可替换）' },
  model: { vi: 'Model', en: 'Model', zh: '模型' },
  freeNote: {
    vi: 'Gói miễn phí: Google dùng nội dung trò chuyện để cải thiện sản phẩm và người đánh giá của Google có thể đọc. Đừng nói thông tin riêng tư hay nhạy cảm. Câu trả lời có thể sai, hãy kiểm tra lại thông tin quan trọng.',
    en: 'Free tier: Google uses chat content to improve its products and Google reviewers may read it. Do not share private or sensitive information. Answers can be wrong, so double-check anything important.',
    zh: '免费版：Google 会使用对话内容改进产品，审核人员也可能阅读。请勿透露隐私或敏感信息。回答可能有误，重要信息请自行核实。',
  },

  cutout: { vi: 'Vùng tránh camera', en: 'Camera clearance', zh: '避开摄像头区域' },
  textWidth: { vi: 'Độ rộng vùng chữ', en: 'Text width', zh: '文字区域宽度' },
  eyeScale: { vi: 'Cỡ khuôn mặt', en: 'Face size', zh: '脸的大小' },
  brightness: { vi: 'Độ sáng', en: 'Brightness', zh: '亮度' },
  clock: { vi: 'Đồng hồ khi nghỉ', en: 'Clock when idle', zh: '待机时显示时钟' },
  cameras: { vi: 'Hiện khung camera (để xem trước)', en: 'Show camera outline (preview)', zh: '显示摄像头轮廓（预览）' },

  tapTalk: { vi: 'Chạm để nói', en: 'Tap to talk', zh: '点击说话' },
  tapTest: { vi: 'Chạm để thử micro', en: 'Tap to test the mic', zh: '点击测试麦克风' },
  connecting: { vi: 'Đang kết nối…', en: 'Connecting…', zh: '正在连接…' },
  micPermission: { vi: 'Cần quyền micro', en: 'Microphone permission needed', zh: '需要麦克风权限' },
  micGrant: { vi: 'Hãy cấp quyền micro cho ứng dụng', en: 'Please allow microphone access for the app', zh: '请允许应用使用麦克风' },
  micFail: { vi: 'Micro lỗi: {msg}', en: 'Microphone error: {msg}', zh: '麦克风出错：{msg}' },
  micUnsupported: { vi: 'Trình duyệt này không cho dùng micro', en: 'This browser does not allow microphone use', zh: '此浏览器不允许使用麦克风' },
  noKey: { vi: 'Chưa có API key', en: 'No API key yet', zh: '尚无 API 密钥' },
  noKeyRear: { vi: 'Nhập key ở màn hình chính', en: 'Enter the key on the main screen', zh: '请在主屏幕输入密钥' },
  noKeyMain: { vi: 'Nhập Gemini API key rồi thử lại', en: 'Enter a Gemini API key and try again', zh: '请输入 Gemini API 密钥后重试' },
  lost: { vi: 'Mất kết nối', en: 'Connection lost', zh: '连接中断' },
  closeCode: { vi: 'mã {code}', en: 'code {code}', zh: '代码 {code}' },
  timeout: { vi: 'Quá thời gian chờ máy chủ', en: 'Timed out waiting for the server', zh: '等待服务器超时' },
  testing: { vi: 'Đang thử micro', en: 'Testing the mic', zh: '正在测试麦克风' },
  sayTest: { vi: 'Hãy nói thử…', en: 'Say something…', zh: '请说话…' },
  micWorks: { vi: 'Micro hoạt động · {n}%', en: 'Microphone working · {n}%', zh: '麦克风正常 · {n}%' },
  demoSpeak: {
    vi: 'Chào bạn, hôm nay mình giúp gì được nhỉ?',
    en: 'Hi there, how can I help you today?',
    zh: '你好，今天有什么可以帮你的吗？',
  },
  demoError: { vi: 'Không có kết nối mạng', en: 'No network connection', zh: '没有网络连接' },

  // Lời dặn cho Gemini: ngôn ngữ trả lời mặc định theo ngôn ngữ ứng dụng.
  instruction: {
    vi: 'Bạn là trợ lý ảo nhỏ, dễ thương, sống ở màn hình sau của điện thoại. Luôn trả lời bằng tiếng Việt, trừ khi người dùng yêu cầu ngôn ngữ khác. Trả lời ngắn gọn, thân thiện, thường từ một đến ba câu. Bạn không điều khiển được điện thoại; nếu được nhờ làm việc đó thì nói thật là chưa làm được. Thời điểm bắt đầu cuộc trò chuyện: {date}.',
    en: 'You are a small, cute virtual assistant that lives on the rear screen of a phone. Always answer in English unless the user asks for another language. Keep answers short and friendly, usually one to three sentences. You cannot control the phone; if asked to, say honestly that you cannot do that yet. The conversation started at: {date}.',
    zh: '你是住在手机背屏上的可爱小助手。除非用户要求使用其他语言，否则请始终用简体中文（普通话）回答。回答要简短友好，通常一到三句。你无法控制手机；如果被要求这样做，请如实说明目前还做不到。对话开始时间：{date}。',
  },
};

let lang = 'vi';

// Lần đầu chạy: theo ngôn ngữ của máy, ngôn ngữ lạ thì dùng tiếng Anh.
export function detectLang(system) {
  const code = (system || navigator.language || 'en').slice(0, 2).toLowerCase();
  return LANGS[code] ? code : 'en';
}

export function setLang(value) {
  lang = LANGS[value] ? value : 'en';
  document.documentElement.lang = lang;
}

export const getLang = () => lang;
export const locale = () => LOCALES[lang];

export function t(key, vars = {}) {
  const entry = T[key];
  const text = entry ? entry[lang] ?? entry.en : key;
  return text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '');
}

// Dịch mọi phần tử có data-i18n (chữ), data-i18n-html (chữ có thẻ <b>, <br> do chính ứng dụng viết) và data-i18n-attr.
export function applyDom(root = document) {
  for (const el of root.querySelectorAll('[data-i18n]')) el.textContent = t(el.dataset.i18n);
  for (const el of root.querySelectorAll('[data-i18n-html]')) el.innerHTML = t(el.dataset.i18nHtml);
  for (const el of root.querySelectorAll('[data-i18n-attr]')) {
    for (const pair of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = pair.split(':');
      el.setAttribute(attr, t(key));
    }
  }
}
