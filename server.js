const express = require('express');
const multer = require('multer');
const sqlite3 = require('sqlite3').verbose();
const cors = require('cors');

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname + '/../client'));

const upload = multer({ dest: 'uploads/' });

const db = new sqlite3.Database('./legend.db');

db.run(`CREATE TABLE IF NOT EXISTS users(id TEXT, uses INTEGER DEFAULT 0)`);
db.run(`CREATE TABLE IF NOT EXISTS payments(id TEXT PRIMARY KEY, paid INTEGER)`);

function rand(a, b) {
  return Math.random() * (b - a) + a;
}

function analyzeFace() {
  let jaw = rand(4, 9);
  let eyes = rand(4, 9);
  let harmony = (jaw + eyes) / 2;
  let score = Math.max(2, Math.min(9, harmony - 0.8));

  let advice = '';
  if (jaw < 5) advice += 'Improve jawline. ';
  if (eyes < 5) advice += 'Fix eye area. ';
  if (score > 7) advice += 'Good genetics.';

  return {
    score: score.toFixed(1),
    jaw,
    eyes,
    advice
  };
}

function tier(s) {
  s = +s;
  if (s < 3) return 'Sub 3';
  if (s < 5) return 'Sub 5';
  if (s < 6) return 'LTN';
  if (s < 7) return 'MTN';
  if (s < 8) return 'HTN';
  if (s < 8.5) return 'CHADLITE';
  if (s < 9) return 'CHAD';
  if (s < 9.5) return 'ADAMLITE';
  return 'TRUE ADAM';
}

app.get('/limit/:id', (req, res) => {
  const id = req.params.id;

  db.get('SELECT uses FROM users WHERE id=?', [id], (e, row) => {
    if (!row) {
      db.run('INSERT INTO users(id, uses) VALUES(?, 0)', [id]);
      return res.json({ allowed: true });
    }

    if (row.uses >= 2) {
      return db.get('SELECT paid FROM payments WHERE id=?', [id], (e2, p) => {
        if (p && p.paid === 1) res.json({ allowed: true });
        else res.json({ allowed: false });
      });
    }

    res.json({ allowed: true });
  });
});

app.post('/api/analyze', upload.single('file'), (req, res) => {
  const uid = req.body.uid;

  const f = analyzeFace();
  const t = tier(f.score);

  db.run('UPDATE users SET uses = uses + 1 WHERE id=?', [uid]);

  res.json({
    score: f.score,
    tier: t,
    advice: f.advice
  });
});

app.post('/webhook', (req, res) => {
  const id = req.body.payload;

  db.run(
    'INSERT INTO payments VALUES(?,1) ON CONFLICT(id) DO UPDATE SET paid=1',
    [id]
  );

  res.sendStatus(200);
});

app.listen(3000, () => {
  console.log('SERVER RUNNING http://localhost:3000');
});