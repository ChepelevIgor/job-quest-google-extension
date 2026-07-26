// ===== Job Quest — Content Script =====
// Отслеживает реальные клики на кнопки «Откликнуться» / «Apply».

const APPLY_KEYWORDS = [
  'apply',
  'откликнуться',
  'submit application',
  'apply now',
  'apply on arc',
  'submit profile',
  'join via arc',
];

// Слова, которые указывают на НЕ-отклик (фильтры, поиск и т.п.).
const NEGATIVE_KEYWORDS = ['filter', 'search', 'фильтр', 'поиск', 'save', 'сохранить'];

// Хосты берём из общего config.js (globalThis.JQ_APPLY_HOSTS).
const APPLY_HOSTS = globalThis.JQ_APPLY_HOSTS || [];

// Троттлинг применяем ТОЛЬКО после засчитанного отклика, а не на каждый клик.
let lastApplyTime = 0;
const APPLY_COOLDOWN_MS = 1500;

// Разрешаем открывать/хранить только обычные веб-ссылки.
function safeHttpUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

// Best-effort извлечение названия вакансии/компании со страницы.
function extractJobInfo() {
  const h1 = document.querySelector('h1');
  const h1Text = h1 && h1.innerText ? h1.innerText.trim() : '';

  let title = (document.title || '').trim();
  // Убираем хвост с названием сайта: "Role - Company | LinkedIn"
  title = title.replace(/\s*[|\-–—]\s*(LinkedIn|Indeed|Upwork|Arc\.dev|Arc)\s*$/i, '').trim();

  const best = (h1Text && h1Text.length <= 120 ? h1Text : title) || 'Application';
  return { title: best.slice(0, 120), url: safeHttpUrl(location.href) };
}

function isRealApplyButton(element) {
  if (!element) return false;
  const tag = element.tagName.toLowerCase();
  if (tag !== 'button' && tag !== 'a') return false;

  const text = (element.innerText || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (!text || text.length > 40) return false; // очень длинный текст — вряд ли кнопка отклика

  if (NEGATIVE_KEYWORDS.some((neg) => text.includes(neg))) return false;

  return APPLY_KEYWORDS.some(
    (keyword) =>
      text === keyword || text.startsWith(keyword + ' ') || text.includes(' ' + keyword)
  );
}

document.addEventListener(
  'click',
  (e) => {
    // Считаем только настоящие пользовательские клики — защита от накрутки XP
    // синтетическими событиями со страницы (dispatchEvent).
    if (!e.isTrusted) return;

    const button = e.target.closest('button, a');
    if (!button || !isRealApplyButton(button)) return;

    const now = Date.now();
    if (now - lastApplyTime < APPLY_COOLDOWN_MS) return; // защита от дабл-кликов
    lastApplyTime = now;

    const host = location.hostname;
    if (APPLY_HOSTS.some((d) => host.includes(d))) {
      const job = extractJobInfo();
      chrome.runtime
        .sendMessage({ type: 'APPLY_CLICKED', host, title: job.title, url: job.url })
        .catch(() => {});
    }
  },
  true // capture: ловим клик даже если SPA останавливает всплытие
);
