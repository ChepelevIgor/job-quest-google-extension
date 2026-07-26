// ===== Job Quest — Background (service worker) =====
// Считает XP, дневную цель, стрик и ведёт лог откликов.

importScripts('config.js'); // globalThis.JQ_SITES, JQ_XP_PER_APPLY

const XP_PER_APPLY = globalThis.JQ_XP_PER_APPLY || 10;
const LOG_LIMIT = 100; // храним последние N откликов
const DEDUP_WINDOW_MS = 5 * 60 * 1000; // один и тот же URL в этом окне = один отклик

function dayString(offsetDays = 0) {
  return new Date(Date.now() - offsetDays * 86400000).toDateString();
}

function siteName(host = '') {
  const match = (globalThis.JQ_SITES || []).find((s) => host.includes(s.host));
  return match ? match.name : host;
}

// Сериализуем обработку, чтобы одновременные отклики (несколько вкладок)
// не теряли инкременты из-за конкурентного read-modify-write.
let queue = Promise.resolve();

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type !== 'APPLY_CLICKED') return;
  queue = queue
    .then(() => handleApply(msg))
    .catch((e) => console.error('[Job Quest]', e));
});

async function handleApply(msg) {
  const url = msg.url || '';
  const now = Date.now();

  const localData = await chrome.storage.local.get(['log']);
  const log = Array.isArray(localData.log) ? localData.log : [];

  // Дедуп: тот же URL вакансии недавно уже засчитан (напр. многошаговый
  // LinkedIn Easy Apply: «Easy Apply» → «Submit application») → игнорируем.
  if (url && log[0] && log[0].url === url && now - log[0].ts < DEDUP_WINDOW_MS) {
    return;
  }

  // --- Счётчики (sync) ---
  const s = await chrome.storage.sync.get([
    'totalClicks',
    'todayClicks',
    'xp',
    'streak',
    'bestStreak',
    'lastDate',
  ]);
  const today = dayString(0);
  const yesterday = dayString(1);

  let totalClicks = s.totalClicks || 0;
  let todayClicks = s.todayClicks || 0;
  let xp = s.xp || 0;
  let streak = s.streak || 0;
  let bestStreak = s.bestStreak || 0;
  const lastDate = s.lastDate || null;

  if (lastDate !== today) {
    streak = lastDate === yesterday ? streak + 1 : 1;
    todayClicks = 0;
  }

  totalClicks += 1;
  todayClicks += 1;
  xp += XP_PER_APPLY;
  bestStreak = Math.max(bestStreak, streak);

  // --- Лог (local) ---
  log.unshift({
    title: (msg.title || 'Application').slice(0, 120),
    site: siteName(msg.host || ''),
    url,
    ts: now,
  });
  if (log.length > LOG_LIMIT) log.length = LOG_LIMIT;

  // Пишем обе части, и только потом уведомляем UI (без гонки чтения).
  await Promise.all([
    chrome.storage.sync.set({
      totalClicks,
      todayClicks,
      xp,
      streak,
      bestStreak,
      lastDate: today,
    }),
    chrome.storage.local.set({ log }),
  ]);

  // Уведомляем popup, только если он открыт (иначе глушим ошибку соединения).
  chrome.runtime.sendMessage({ type: 'UPDATE_UI' }).catch(() => {});
}
