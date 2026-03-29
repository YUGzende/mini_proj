const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { execFile } = require('child_process');
const path = require('path');
const fs = require('fs');
const db = require('./db');

const app = express();
const PORT = 3000;
const JWT_SECRET = 'your_secret_key_change_this'; // change in production

// Middleware
app.use(express.json());
app.use(express.static(__dirname)); // serve frontend files

// Multer: save uploaded files to /uploads
const upload = multer({
  dest: 'uploads/',
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.docx'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) cb(null, true);
    else cb(new Error('Only PDF and DOCX files are allowed'));
  }
});

// Ensure uploads folder exists
if (!fs.existsSync('uploads')) fs.mkdirSync('uploads');

// ── Auth Middleware ────────────────────────────────────────────────────────────
function authMiddleware(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader) return res.status(401).json({ error: 'No token provided' });

  const token = authHeader.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// ── Routes ─────────────────────────────────────────────────────────────────────

// POST /signup
app.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: 'All fields are required' });

  const hashed = await bcrypt.hash(password, 10);
  const sql = 'INSERT INTO users (name, email, password) VALUES (?, ?, ?)';
  db.query(sql, [name, email, hashed], (err, result) => {
    if (err) {
      if (err.code === 'ER_DUP_ENTRY')
        return res.status(400).json({ error: 'Email already registered' });
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ message: 'Signup successful! Please log in.' });
  });
});

// POST /login
app.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password)
    return res.status(400).json({ error: 'Email and password required' });

  db.query('SELECT * FROM users WHERE email = ?', [email], async (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    if (rows.length === 0) return res.status(401).json({ error: 'Invalid credentials' });

    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, name: user.name, email: user.email }, JWT_SECRET, {
      expiresIn: '7d'
    });
    res.json({ token, name: user.name });
  });
});

// POST /analyze
app.post('/analyze', authMiddleware, upload.single('resume'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const { role } = req.body;
  if (!role) return res.status(400).json({ error: 'Job role is required' });
  
  const originalExt = path.extname(req.file.originalname);
  const newPath = req.file.path + originalExt;

  fs.renameSync(req.file.path, newPath);

  const filePath = path.resolve(newPath);

  execFile('python', ['analyze.py', filePath, role], (err, stdout, stderr) => {
    // Clean up uploaded file after analysis
    fs.unlink(filePath, () => {});

    if (err) {
      console.error('Python error:', stderr);
      return res.status(500).json({ error: 'Analysis failed. Make sure Python is installed.' });
    }

    let result;
    try {
      result = JSON.parse(stdout);
    } catch {
      return res.status(500).json({ error: 'Failed to parse analysis result' });
    }

    // Save to history
    const sql = 'INSERT INTO history (user_id, role, score, result_json) VALUES (?, ?, ?, ?)';
    db.query(sql, [req.user.id, role, result.score, JSON.stringify(result)], (dbErr) => {
      if (dbErr) console.error('History save error:', dbErr.message);
    });

    res.json(result);
  });
});

// GET /history
app.get('/history', authMiddleware, (req, res) => {
  const sql = 'SELECT id, role, score, result_json, created_at FROM history WHERE user_id = ? ORDER BY created_at DESC LIMIT 20';
  db.query(sql, [req.user.id], (err, rows) => {
    if (err) return res.status(500).json({ error: 'Database error' });
    const parsed = rows.map(r => ({
      ...r,
      result: JSON.parse(r.result_json)
    }));
    res.json(parsed);
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running at http://localhost:${PORT}`);
});
