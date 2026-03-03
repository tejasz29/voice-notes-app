# 🎙️ Voice Notes

A voice-controlled notes app using the Web Speech API.

## Features
- 🎤 Voice commands to add, delete, read, and export notes
- 💾 Notes persist via localStorage
- 🔊 Text-to-speech feedback
- ⌨️ Press `Space` to toggle the mic

## Commands
| Say | Action |
|-----|--------|
| "Add note [text]" | Save a note |
| "Read notes" | Hear all notes |
| "Delete last" | Remove newest note |
| "Delete note 3" | Remove note #3 |
| "Clear all" | Delete everything |
| "Export notes" | Download .txt file |
| "How many notes" | Get count |

## Setup
> ⚠️ Requires Chrome or Edge. Must be served over HTTP — not opened as a local file.

### Option 1 — GitHub Pages (recommended)
1. Push this repo to GitHub
2. Go to **Settings → Pages → Source: main branch**
3. Visit `https://yourusername.github.io/voice-notes`

### Option 2 — Local server
```bash
npx serve .
```
Then open `http://localhost:3000`
```

---

## 🚀 Deploy to GitHub Pages (free HTTPS hosting — fixes your mic issue permanently)
```
1. Create a new repo on github.com  →  "voice-notes"
2. Upload all 4 files (drag & drop in the GitHub UI)
3. Go to Settings → Pages
4. Set Source to:  main branch / root folder
5. Save → wait ~60 seconds
6. Visit: https://yourusername.github.io/voice-notes
