let GOAL = 5; // переопределяется настройкой пользователя (storage.sync.goal)

function dayString(offsetDays = 0) {
  return new Date(Date.now() - offsetDays * 86400000).toDateString();
}

function safeHttpUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

function timeAgo(ts) {
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'just now';
  if (min < 60) return `${min}m ago`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr}h ago`;
  const day = Math.floor(hr / 24);
  return `${day}d ago`;
}

// Уровень из XP: каждый уровень требует всё больше (100, +50 за уровень).
function levelInfo(xp) {
  let level = 1;
  let need = 100;
  let acc = 0;
  while (xp >= acc + need) {
    acc += need;
    level += 1;
    need += 50;
  }
  const curr = xp - acc;
  return { level, curr, need, pct: Math.min(100, (curr / need) * 100) };
}

// Определения ачивок. `has` вычисляется из текущей статистики.
const BADGES = [
  { emoji: '🥇', name: 'First Apply', has: (s) => s.totalClicks >= 1 },
  { emoji: '🔟', name: 'Getting Serious (10)', has: (s) => s.totalClicks >= 10 },
  { emoji: '💼', name: 'Half Century (50)', has: (s) => s.totalClicks >= 50 },
  { emoji: '💯', name: 'Centurion (100)', has: (s) => s.totalClicks >= 100 },
  { emoji: '🔥', name: '3-Day Streak', has: (s) => s.bestStreak >= 3 },
  { emoji: '⚡', name: 'Week Warrior (7-day)', has: (s) => s.bestStreak >= 7 },
  { emoji: '🗓️', name: 'Monthly Grind (30-day)', has: (s) => s.bestStreak >= 30 },
  { emoji: '🌙', name: 'Weekend Warrior', has: (s) => s.weekend },
];

// Последняя посчитанная статистика — для кнопки Share.
let currentStats = null;

function renderStats(sync, log) {
  const today = dayString(0);
  const yesterday = dayString(1);

  GOAL = Math.min(50, Math.max(1, sync.goal || 5));
  document.getElementById('goal-input').value = GOAL;

  const todayClicks = sync.lastDate === today ? sync.todayClicks || 0 : 0;
  const streakAlive = sync.lastDate === today || sync.lastDate === yesterday;
  const streak = streakAlive ? sync.streak || 0 : 0;
  const xp = sync.xp || 0;

  // Level
  const lvl = levelInfo(xp);
  document.getElementById('level').innerText = lvl.level;
  document.getElementById('levelbar').style.width = lvl.pct + '%';
  document.getElementById('levelxp').innerText = `${lvl.curr} / ${lvl.need} XP`;

  // This week (последние 7 дней из лога)
  const weekAgo = Date.now() - 7 * 86400000;
  const weekApps = (log || []).filter((e) => e.ts >= weekAgo).length;
  document.getElementById('wk-apps').innerText = weekApps;
  document.getElementById('wk-streak').innerText = streak;
  document.getElementById('wk-level').innerText = lvl.level;

  currentStats = { weekApps, streak, level: lvl.level, xp };

  // Today's mission
  const progress = document.getElementById('progress');
  document.getElementById('count').innerText = Math.min(todayClicks, GOAL);
  document.getElementById('goal').innerText = GOAL;
  document.getElementById('xp').innerText = xp;
  document.getElementById('streak').innerText = streak;
  progress.max = GOAL;
  progress.value = Math.min(todayClicks, GOAL);
  document.getElementById('done').style.display = todayClicks >= GOAL ? 'block' : 'none';

  // Badges
  const weekend = (log || []).some((e) => {
    const d = new Date(e.ts).getDay();
    return d === 0 || d === 6;
  });
  const stats = {
    totalClicks: sync.totalClicks || 0,
    bestStreak: sync.bestStreak || 0,
    weekend,
  };
  renderBadges(stats);
}

function renderBadges(stats) {
  const wrap = document.getElementById('badges');
  wrap.innerHTML = '';
  for (const b of BADGES) {
    const unlocked = b.has(stats);
    const el = document.createElement('span');
    el.className = 'badge' + (unlocked ? '' : ' locked');
    el.textContent = b.emoji;
    el.title = unlocked ? b.name : `🔒 ${b.name}`;
    wrap.appendChild(el);
  }
}

function renderLog(log) {
  const list = document.getElementById('log');
  const empty = document.getElementById('empty');
  list.innerHTML = '';

  if (!log || log.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  for (const entry of log.slice(0, 25)) {
    const li = document.createElement('li');

    const title = document.createElement('span');
    title.className = 'entry-title';
    title.textContent = entry.title || 'Application';
    const openUrl = safeHttpUrl(entry.url || '');
    if (openUrl) {
      title.title = 'Open job';
      title.classList.add('link');
      title.addEventListener('click', () => chrome.tabs.create({ url: openUrl }));
    }

    const meta = document.createElement('span');
    meta.className = 'entry-meta';
    meta.textContent = `${entry.site || ''} · ${timeAgo(entry.ts)}`;

    li.appendChild(title);
    li.appendChild(meta);
    list.appendChild(li);
  }
}

async function refresh() {
  const [sync, local] = await Promise.all([
    chrome.storage.sync.get([
      'totalClicks',
      'todayClicks',
      'xp',
      'streak',
      'bestStreak',
      'lastDate',
      'goal',
    ]),
    chrome.storage.local.get(['log']),
  ]);
  renderStats(sync, local.log);
  renderLog(local.log);
}

function onGoalChange(e) {
  let val = parseInt(e.target.value, 10);
  if (!Number.isFinite(val)) val = 5;
  val = Math.min(50, Math.max(1, val));
  chrome.storage.sync.set({ goal: val }, refresh);
}

// ===== Shareable card (canvas → PNG) =====
function buildShareCard(stats) {
  const W = 600;
  const H = 315;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Фон-градиент
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, '#2563eb');
  g.addColorStop(1, '#7c3aed');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Заголовок
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'alphabetic';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.fillText('🎯 Job Quest', 40, 62);
  ctx.font = '400 16px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText('My job-search week', 40, 90);

  // Три метрики
  const cells = [
    { value: String(stats.weekApps), label: 'APPLICATIONS' },
    { value: String(stats.streak), label: 'DAY STREAK 🔥' },
    { value: String(stats.level), label: 'LEVEL ⭐' },
  ];
  const cellW = (W - 80) / 3;
  cells.forEach((c, i) => {
    const cx = 40 + cellW * i + cellW / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 56px system-ui, sans-serif';
    ctx.fillText(c.value, cx, 200);
    ctx.font = '600 13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fillText(c.label, cx, 228);
  });

  // Подвал
  ctx.textAlign = 'left';
  ctx.font = '400 14px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Gamify your job search — stay consistent, land the offer.', 40, 285);

  return canvas;
}

function shareWeek() {
  const stats = currentStats || { weekApps: 0, streak: 0, level: 1, xp: 0 };
  const canvas = buildShareCard(stats);
  const url = canvas.toDataURL('image/png');

  // Скачиваем карточку (надёжно работает из popup).
  const a = document.createElement('a');
  a.href = url;
  a.download = 'job-quest-week.png';
  a.click();

  // Плюс best-effort копирование в буфер обмена.
  if (canvas.toBlob && navigator.clipboard && window.ClipboardItem) {
    canvas.toBlob((blob) => {
      if (!blob) return;
      navigator.clipboard
        .write([new ClipboardItem({ 'image/png': blob })])
        .catch(() => {});
    });
  }

  const btn = document.getElementById('share');
  const original = btn.innerText;
  btn.innerText = '✅ Saved! Share it 🎉';
  setTimeout(() => (btn.innerText = original), 2000);
}

document.addEventListener('DOMContentLoaded', () => {
  refresh();
  document.getElementById('share').addEventListener('click', shareWeek);
  document.getElementById('goal-input').addEventListener('change', onGoalChange);
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'UPDATE_UI') refresh();
});
