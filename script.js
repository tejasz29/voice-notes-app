
// ─── STATE ───────────────────────────────────────────────────────────────────
let notes = JSON.parse(localStorage.getItem('vnotes') || '[]');
let recognition = null;
let isListening = false;
let synth = window.speechSynthesis;

// ─── SPEECH RECOGNITION SETUP ────────────────────────────────────────────────
const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;

if (!SpeechRec) {
  document.getElementById('micArea').innerHTML =
    `<div class="no-support">⚠️ Your browser doesn't support the Web Speech API.<br>Try Chrome or Edge for full functionality.</div>`;
} else {
  recognition = new SpeechRec();
  recognition.continuous = false;
  recognition.interimResults = true;
  recognition.lang = 'en-US';

  recognition.onstart = () => {
    isListening = true;
    document.getElementById('micBtn').classList.add('listening');
    document.getElementById('micBtn').textContent = '⏹';
    document.getElementById('statusPill').classList.add('active');
    document.getElementById('statusText').textContent = 'Listening…';
  };

  recognition.onresult = (e) => {
    let interim = '', final = '';
    for (let i = e.resultIndex; i < e.results.length; i++) {
      const t = e.results[i][0].transcript;
      e.results[i].isFinal ? final += t : interim += t;
    }
    const display = final || interim;
    document.getElementById('transcriptBox').innerHTML =
      final ? `<span style="color:#e8e8f0">${display}</span>` : `<em style="color:#6b7280">${display}</em>`;
    if (final) processCommand(final.trim());
  };

  recognition.onerror = (e) => {
    setStatus('idle');
    if (e.error !== 'no-speech') showToast(`❌ Error: ${e.error}`, 'error');
  };

  recognition.onend = () => setStatus('idle');
}

function setStatus(state) {
  isListening = false;
  const btn = document.getElementById('micBtn');
  const pill = document.getElementById('statusPill');
  btn.classList.remove('listening');
  btn.innerHTML = '<div class="mic-ring"></div>🎤';
  pill.classList.remove('active');
  document.getElementById('statusText').textContent = 'Click mic to start';
}

function toggleListening() {
  if (!recognition) return;
  if (isListening) {
    recognition.stop();
  } else {
    document.getElementById('transcriptBox').innerHTML = '<span>Listening…</span>';
    try { recognition.start(); } catch(e) {}
  }
}

// ─── COMMAND PARSER ───────────────────────────────────────────────────────────
function processCommand(text) {
  const lower = text.toLowerCase().trim();
  console.log('Command:', lower);

  // ADD NOTE
  if (/^(add|save|create|new|note|take)\s+(note\s+)?/i.test(lower)) {
    const content = text.replace(/^(add|save|create|new|note|take)\s+(note\s+)?/i, '').trim();
    if (content) { addNote(content); return; }
  }

  // READ ALL
  if (/^(read|play|speak|tell me|list)\s+(all\s+)?(notes?|them)/i.test(lower)) {
    readAllNotes(); return;
  }

  // DELETE LAST
  if (/^(delete|remove|erase)\s+(the\s+)?(last|latest|newest|most recent)\s*(note)?/i.test(lower)) {
    deleteLast(); return;
  }

  // DELETE NOTE N
  const delMatch = lower.match(/^(delete|remove|erase)\s+(note\s+)?(\d+)/i);
  if (delMatch) { deleteByIndex(parseInt(delMatch[3]) - 1); return; }

  // CLEAR ALL
  if (/^(clear|delete|remove|erase)\s+(all|everything)/i.test(lower)) {
    clearAll(); return;
  }

  // EXPORT
  if (/^export/i.test(lower)) { exportNotes(); return; }

  // HOW MANY
  if (/^(how many|count|number of)/i.test(lower)) {
    const msg = `You have ${notes.length} note${notes.length !== 1 ? 's' : ''}.`;
    speak(msg); showToast(`📊 ${msg}`, 'info'); return;
  }

  // FALLBACK: treat anything as a note if it's long enough
  if (text.length > 4 && !/(stop|cancel|never mind|okay|ok|um|uh|hmm)/i.test(lower)) {
    addNote(text);
    return;
  }

  showToast('🤔 Command not recognized', 'error');
}

// ─── NOTE OPERATIONS ──────────────────────────────────────────────────────────
function addNote(text) {
  const note = { text, time: Date.now() };
  notes.push(note);
  save();
  renderNotes();
  speak(`Note saved: ${text}`);
  showToast('✅ Note saved!', 'success');
}

function deleteLast() {
  if (!notes.length) { speak('No notes to delete.'); showToast('⚠️ No notes to delete', 'error'); return; }
  const removed = notes.pop();
  save();
  renderNotes();
  speak(`Deleted: ${removed.text}`);
  showToast('🗑️ Last note deleted', 'info');
}

function deleteByIndex(i) {
  if (i < 0 || i >= notes.length) { speak(`No note number ${i+1}.`); showToast(`⚠️ Note #${i+1} not found`, 'error'); return; }
  const removed = notes.splice(i, 1)[0];
  save();
  renderNotes();
  speak(`Deleted note ${i+1}: ${removed.text}`);
  showToast(`🗑️ Note #${i+1} deleted`, 'info');
}

function clearAll() {
  if (!notes.length) { showToast('⚠️ No notes to clear', 'error'); return; }
  if (!confirm(`Delete all ${notes.length} notes?`)) return;
  notes = [];
  save();
  renderNotes();
  speak('All notes cleared.');
  showToast('🗑️ All notes cleared', 'info');
}

function readAllNotes() {
  if (!notes.length) { speak('You have no notes.'); showToast('📭 No notes to read', 'info'); return; }
  const script = notes.map((n,i) => `Note ${i+1}: ${n.text}`).join('. ');
  speak(script);
  showToast(`🔊 Reading ${notes.length} note${notes.length!==1?'s':''}…`, 'info');
}

function exportNotes() {
  if (!notes.length) { showToast('⚠️ No notes to export', 'error'); return; }
  const lines = notes.map((n,i) => `${i+1}. [${fmtTime(n.time)}] ${n.text}`).join('\n');
  const blob = new Blob([`VOICE NOTES EXPORT\n${'─'.repeat(40)}\n${lines}\n\nTotal: ${notes.length} note(s)`], {type:'text/plain'});
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `voice-notes-${new Date().toISOString().slice(0,10)}.txt`;
  a.click();
  showToast('⬇️ Notes exported!', 'success');
}

// ─── RENDER ───────────────────────────────────────────────────────────────────
function renderNotes() {
  const list = document.getElementById('notesList');
  document.getElementById('notesTitle').textContent = `Notes (${notes.length})`;

  if (!notes.length) {
    list.innerHTML = `<div class="empty-state"><div class="icon">📝</div><p>No notes yet. Say "Add note [your text]" to begin.</p></div>`;
    return;
  }

  list.innerHTML = notes.slice().reverse().map((n, ri) => {
    const i = notes.length - 1 - ri;
    return `
    <div class="note-card" id="note-${i}">
      <div class="note-index">${i+1}</div>
      <div class="note-body">
        <div class="note-text">${escHtml(n.text)}</div>
        <div class="note-time">${fmtTime(n.time)}</div>
      </div>
      <button class="note-del" onclick="deleteByIndex(${i})" title="Delete note">✕</button>
    </div>`;
  }).join('');
}

// ─── HELPERS ──────────────────────────────────────────────────────────────────
function save() { localStorage.setItem('vnotes', JSON.stringify(notes)); }

function speak(text) {
  if (!synth) return;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = 1.05; u.pitch = 1;
  synth.speak(u);
}

function fmtTime(ts) {
  return new Date(ts).toLocaleString(undefined, {
    month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'
  });
}

function escHtml(s) {
  return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

let toastTimer;
function showToast(msg, type='info') {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = `toast show ${type}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 3000);
}

// ─── KEYBOARD SHORTCUT ───────────────────────────────────────────────────────
document.addEventListener('keydown', e => {
  if (e.code === 'Space' && e.target === document.body) {
    e.preventDefault();
    toggleListening();
  }
});

// ─── INIT ─────────────────────────────────────────────────────────────────────
renderNotes();
