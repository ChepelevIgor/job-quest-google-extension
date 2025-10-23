// ===== Job Quest — Content Script v2 =====
// Отслеживает реальные клики на кнопки "Откликнуться"

const APPLY_KEYWORDS = [
  'apply',
  'откликнуться',
  'submit application',
  'apply now',
  'apply on arc',
  'submit profile',
  'join via arc'
];

// Ограничиваем частоту, чтобы не считать двойные клики
let lastClickTime = 0;

// Проверяем, действительно ли это кнопка отклика
function isRealApplyButton(element) {
  if (!element) return false;
  const tag = element.tagName.toLowerCase();
  if (tag !== 'button' && tag !== 'a') return false;

  const text = element.innerText?.trim().toLowerCase() || '';
  if (!text) return false;

  // точное или почти точное совпадение
  return APPLY_KEYWORDS.some(keyword => {
    const cleanText = text.replace(/\s+/g, ' ');
    return cleanText === keyword || cleanText.includes(` ${keyword}`) || cleanText.startsWith(keyword);
  });
}

// Универсальный обработчик кликов
document.addEventListener('click', e => {
  const now = Date.now();
  if (now - lastClickTime < 800) return; // защита от повторов
  lastClickTime = now;

  // Ищем ближайшую кнопку/ссылку
  const button = e.target.closest('button, a');
  if (!button) return;

  // Проверяем, что это именно кнопка отклика
  if (isRealApplyButton(button)) {
    // Проверка домена — только рабочие сайты
    const host = location.hostname;
    if (['linkedin.com', 'upwork.com', 'indeed.com', 'arc.dev'].some(d => host.includes(d))) {
      console.log('[Job Quest] Apply click detected on', host);
      chrome.runtime.sendMessage({ type: 'APPLY_CLICKED', host });
    }
  }
});

// Для поддержки динамически подгружаемых кнопок (React, SPA)
const observer = new MutationObserver(mutations => {
  for (const m of mutations) {
    for (const node of m.addedNodes) {
      if (node.nodeType === 1 && (node.tagName === 'BUTTON' || node.tagName === 'A')) {
        const text = node.innerText?.trim().toLowerCase() || '';
        if (isRealApplyButton(node)) {
          console.log('[Job Quest] Found new apply button:', text);
        }
      }
    }
  }
});
observer.observe(document.body, { childList: true, subtree: true });
