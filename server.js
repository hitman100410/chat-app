const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const TEN_MINUTES = 10 * 60 * 1000;

const UPLOADS_DIR = path.join(__dirname, 'public', 'uploads');
const PHOTOS_FILE = path.join(__dirname, 'photos.json');

if (!fs.existsSync(UPLOADS_DIR)) fs.mkdirSync(UPLOADS_DIR, { recursive: true });
if (!fs.existsSync(PHOTOS_FILE)) fs.writeFileSync(PHOTOS_FILE, '[]');

let messages = [];

function purgeOldMessages() {
  const cutoff = Date.now() - TEN_MINUTES;
  messages = messages.filter(m => m.timestamp >= cutoff);
}
setInterval(purgeOldMessages, 5000);

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// --- Messages API ---
app.get('/api/messages', (req, res) => {
  purgeOldMessages();
  res.json(messages);
});

app.post('/api/messages', (req, res) => {
  const { name, text } = req.body;
  if (!name || !text || !text.trim()) {
    return res.status(400).json({ error: 'name and text are required' });
  }
  const message = {
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    name: String(name).slice(0, 40),
    text: String(text).slice(0, 2000),
    timestamp: Date.now()
  };
  messages.push(message);
  purgeOldMessages();
  res.json(message);
});

// --- Photos API ---
const storage = multer.diskStorage({
  destination: UPLOADS_DIR,
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, Date.now() + '-' + Math.random().toString(36).slice(2, 8) + ext);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed'));
  }
});

function readPhotos() {
  try {
    return JSON.parse(fs.readFileSync(PHOTOS_FILE, 'utf8'));
  } catch {
    return [];
  }
}
function writePhotos(photos) {
  fs.writeFileSync(PHOTOS_FILE, JSON.stringify(photos, null, 2));
}

app.get('/api/photos', (req, res) => {
  res.json(readPhotos());
});

app.post('/api/photos', upload.array('photos', 20), (req, res) => {
  const photos = readPhotos();
  const uploaded = (req.files || []).map(f => ({
    id: Date.now() + '-' + Math.random().toString(36).slice(2, 8),
    filename: f.filename,
    caption: String(req.body.caption || '').slice(0, 200),
    uploadedAt: Date.now()
  }));
  const updated = [...photos, ...uploaded];
  writePhotos(updated);
  res.json(uploaded);
});

app.delete('/api/photos/:id', (req, res) => {
  const photos = readPhotos();
  const photo = photos.find(p => p.id === req.params.id);
  if (!photo) return res.status(404).json({ error: 'not found' });
  const filePath = path.join(UPLOADS_DIR, photo.filename);
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  writePhotos(photos.filter(p => p.id !== req.params.id));
  res.json({ ok: true });
});

app.listen(PORT, () => {
  console.log(`Chat app running at http://localhost:${PORT}`);
});
