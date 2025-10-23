chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'APPLY_CLICKED') {
    chrome.storage.sync.get(['clicks', 'xp', 'streak', 'lastDate'], data => {
      const today = new Date().toDateString();
      const clicks = (data.clicks || 0) + 1;
      let xp = data.xp || 0;
      let streak = data.streak || 0;
      let lastDate = data.lastDate || today;

      xp += 10;

      if (lastDate !== today) {
        streak = lastDate === new Date(Date.now() - 86400000).toDateString() ? streak + 1 : 1;
        lastDate = today;
      }

      chrome.storage.sync.set({ clicks, xp, streak, lastDate });
      chrome.runtime.sendMessage({ type: 'UPDATE_UI', clicks, xp, streak });
    });
  }
});