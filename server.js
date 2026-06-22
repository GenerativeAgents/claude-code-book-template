const express = require('express');
const Database = require('better-sqlite3');
const cors = require('cors');
const path = require('path');

const app = express();
const db = new Database(path.join(__dirname, 'tasks.db'));

db.exec(`
  CREATE TABLE IF NOT EXISTS tasks (
    id    INTEGER PRIMARY KEY AUTOINCREMENT,
    text  TEXT    NOT NULL,
    done  INTEGER NOT NULL DEFAULT 0,
    created_at INTEGER NOT NULL DEFAULT (unixepoch())
  )
`);

const get = (sql, p) => p !== undefined ? db.prepare(sql).get(p) : db.prepare(sql).get();
const all = (sql, p) => p !== undefined ? db.prepare(sql).all(p) : db.prepare(sql).all();
const run = (sql, p) => p !== undefined ? db.prepare(sql).run(p) : db.prepare(sql).run();

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

app.get('/api/tasks', (_req, res) => {
  res.json(all('SELECT * FROM tasks ORDER BY created_at ASC'));
});

app.post('/api/tasks', (req, res) => {
  const text = (req.body.text ?? '').trim();
  if (!text) return res.status(400).json({ error: 'text is required' });
  const { lastInsertRowid } = run('INSERT INTO tasks (text) VALUES (?)', text);
  res.status(201).json(get('SELECT * FROM tasks WHERE id = ?', lastInsertRowid));
});

app.patch('/api/tasks/:id', (req, res) => {
  const { done, text } = req.body;
  const task = get('SELECT * FROM tasks WHERE id = ?', req.params.id);
  if (!task) return res.status(404).json({ error: 'not found' });

  const newDone = typeof done === 'boolean' ? (done ? 1 : 0) : task.done;
  const newText = (typeof text === 'string' && text.trim()) ? text.trim() : task.text;

  run('UPDATE tasks SET done = ?, text = ? WHERE id = ?', [newDone, newText, req.params.id]);
  res.json(get('SELECT * FROM tasks WHERE id = ?', req.params.id));
});

app.delete('/api/tasks/:id', (req, res) => {
  const { changes } = run('DELETE FROM tasks WHERE id = ?', req.params.id);
  if (!changes) return res.status(404).json({ error: 'not found' });
  res.status(204).end();
});

const PORT = process.env.PORT ?? 3000;
app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
