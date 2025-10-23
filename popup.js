const goal = 5;

function updateUI({ clicks = 0, xp = 0, streak = 0 }) {
  document.getElementById('count').innerText = clicks;
  document.getElementById('xp').innerText = xp;
  document.getElementById('streak').innerText = streak;
  document.getElementById('progress').value = clicks;
  document.getElementById('goal').innerText = goal;
}

chrome.storage.sync.get(['clicks', 'xp', 'streak'], data => {
  updateUI(data);
});

chrome.runtime.onMessage.addListener((msg) => {
  if (msg.type === 'UPDATE_UI') updateUI(msg);
});