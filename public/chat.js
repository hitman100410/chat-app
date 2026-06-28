const messagesEl = document.getElementById('messages');
const chatForm = document.getElementById('chatForm');
const textInput = document.getElementById('textInput');
const nameModal = document.getElementById('nameModal');
const nameInput = document.getElementById('nameInput');
const nameSubmit = document.getElementById('nameSubmit');

let myName = localStorage.getItem('chatName');

function showNameModal(show) {
  nameModal.classList.toggle('hidden', !show);
}

if (myName) {
  showNameModal(false);
} else {
  showNameModal(true);
}

nameSubmit.addEventListener('click', saveName);
nameInput.addEventListener('keydown', e => { if (e.key === 'Enter') saveName(); });

function saveName() {
  const val = nameInput.value.trim();
  if (!val) return;
  myName = val;
  localStorage.setItem('chatName', myName);
  showNameModal(false);
}

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function render(messages) {
  if (!messages.length) {
    messagesEl.innerHTML = '<div class="empty">No messages yet. Say hi!</div>';
    return;
  }
  messagesEl.innerHTML = messages.map(m => `
    <div class="msg ${m.name === myName ? 'me' : ''}">
      <div class="meta">${escapeHtml(m.name)} · ${formatTime(m.timestamp)}</div>
      <div>${escapeHtml(m.text)}</div>
    </div>
  `).join('');
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

async function loadMessages() {
  try {
    const res = await fetch('/api/messages');
    const data = await res.json();
    render(data);
  } catch (e) {
    console.error('Failed to load messages', e);
  }
}

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (!myName) { showNameModal(true); return; }
  const text = textInput.value.trim();
  if (!text) return;
  textInput.value = '';
  try {
    await fetch('/api/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: myName, text })
    });
    loadMessages();
  } catch (e) {
    console.error('Failed to send message', e);
  }
});

loadMessages();
setInterval(loadMessages, 3000);
