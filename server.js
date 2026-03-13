const express = require('express');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// ===== Middleware =====
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ===== In-memory store =====
let todos = [];
let nextId = 1;

// ===== Helper =====

/** หา todo ด้วย id — คืน { todo, index } หรือ null */
function findById(id) {
  const index = todos.findIndex((t) => t.id === id);
  if (index === -1) return null;
  return { todo: todos[index], index };
}

/** แปลง :id param เป็น integer — คืน NaN ถ้าไม่ใช่ตัวเลข */
function parseId(param) {
  return parseInt(param, 10);
}

// ===== Routes =====

// GET /api/todos — ดึงรายการทั้งหมด
app.get('/api/todos', (_req, res) => {
  res.json(todos);
});

// POST /api/todos — เพิ่ม todo ใหม่
// body: { text: string }
app.post('/api/todos', (req, res) => {
  const { text } = req.body ?? {};

  if (typeof text !== 'string' || text.trim() === '') {
    return res.status(400).json({ error: 'text is required and must be a non-empty string' });
  }

  const todo = {
    id: nextId++,
    text: text.trim(),
    done: false,
    createdAt: new Date().toISOString(),
  };

  todos.push(todo);
  res.status(201).json(todo);
});

// PUT /api/todos/:id — toggle done/undone
app.put('/api/todos/:id', (req, res) => {
  const id = parseId(req.params.id);

  if (isNaN(id)) {
    return res.status(400).json({ error: 'id must be a number' });
  }

  const found = findById(id);
  if (!found) {
    return res.status(404).json({ error: `Todo with id ${id} not found` });
  }

  found.todo.done = !found.todo.done;
  res.json(found.todo);
});

// DELETE /api/todos/:id — ลบ todo
app.delete('/api/todos/:id', (req, res) => {
  const id = parseId(req.params.id);

  if (isNaN(id)) {
    return res.status(400).json({ error: 'id must be a number' });
  }

  const found = findById(id);
  if (!found) {
    return res.status(404).json({ error: `Todo with id ${id} not found` });
  }

  todos.splice(found.index, 1);
  res.status(200).json({ message: `Todo ${id} deleted` });
});

// ===== 404 handler สำหรับ route ที่ไม่มีอยู่ =====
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
