// ===== Job Quest — shared config =====
// Подключается и в content script, и в service worker (через importScripts),
// поэтому вешаем значения на globalThis, чтобы область видимости совпадала везде.

globalThis.JQ_SITES = [
  { host: 'linkedin.com', name: 'LinkedIn' },
  { host: 'upwork.com', name: 'Upwork' },
  { host: 'indeed.com', name: 'Indeed' },
  { host: 'arc.dev', name: 'Arc.dev' },
];

globalThis.JQ_APPLY_HOSTS = globalThis.JQ_SITES.map((s) => s.host);

globalThis.JQ_DEFAULT_GOAL = 5;
globalThis.JQ_XP_PER_APPLY = 10;
