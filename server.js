require('dotenv').config();
const express = require('express');
const path    = require('path');
const pool    = require('./db');

const app  = express();
const PORT = process.env.PORT || 3000;

// ===== Middleware =====
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ===== Routes =====

// GET /api/todos — ดึงรายการทั้งหมด เรียงตาม created_at
app.get('/api/todos', async (_req, res) => {
  const { rows } = await pool.query(
    'SELECT * FROM todos ORDER BY created_at ASC'
  );
  // แปลง snake_case → camelCase ให้ client ใช้งานสะดวก
  res.json(rows.map(toClient));
});

// POST /api/todos — เพิ่ม todo ใหม่
app.post('/api/todos', async (req, res) => {
  const { text } = req.body ?? {};

  if (typeof text !== 'string' || text.trim() === '') {
    return res.status(400).json({ error: 'text is required and must be a non-empty string' });
  }

  const { rows } = await pool.query(
    'INSERT INTO todos (text) VALUES ($1) RETURNING *',
    [text.trim()]
  );
  res.status(201).json(toClient(rows[0]));
});

// PUT /api/todos/:id — toggle done/undone
app.put('/api/todos/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'id must be a number' });
  }

  const { rows } = await pool.query(
    'UPDATE todos SET done = NOT done WHERE id = $1 RETURNING *',
    [id]
  );

  if (rows.length === 0) {
    return res.status(404).json({ error: `Todo with id ${id} not found` });
  }
  res.json(toClient(rows[0]));
});

// DELETE /api/todos/:id — ลบ todo
app.delete('/api/todos/:id', async (req, res) => {
  const id = parseInt(req.params.id, 10);
  if (isNaN(id)) {
    return res.status(400).json({ error: 'id must be a number' });
  }

  const { rowCount } = await pool.query(
    'DELETE FROM todos WHERE id = $1',
    [id]
  );

  if (rowCount === 0) {
    return res.status(404).json({ error: `Todo with id ${id} not found` });
  }
  res.status(200).json({ message: `Todo ${id} deleted` });
});

// ===== 404 handler =====
app.use((req, res) => {
  res.status(404).json({ error: `Route ${req.method} ${req.path} not found` });
});

// ===== Global error handler =====
app.use((err, _req, res, _next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// ===== Start =====
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});

// ===== Helper =====
/** แปลง DB row (snake_case) → client object (camelCase) */
function toClient(row) {
  return {
    id:        row.id,
    text:      row.text,
    done:      row.done,
    createdAt: row.created_at,
  };
}
