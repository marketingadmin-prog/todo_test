// server.js — Entry point ของแอปพลิเคชัน

const express = require('express');
const path = require('path');

const app = express();

// อ่าน PORT จาก environment variable หรือใช้ 3000 เป็นค่าเริ่มต้น
const PORT = process.env.PORT || 3000;

// Middleware: แปลง JSON body ที่รับเข้ามาให้เป็น JavaScript object
app.use(express.json());

// Middleware: serve static files (HTML, CSS, JS) จากโฟลเดอร์ /public
app.use(express.static(path.join(__dirname, 'public')));

// เก็บ todos ไว้ใน memory (ไม่มี database)
let todos = [];
let nextId = 1;

// GET /api/todos — ดึง todo ทั้งหมด
app.get('/api/todos', (req, res) => {
  res.json(todos);
});

// POST /api/todos — เพิ่ม todo ใหม่
app.post('/api/todos', (req, res) => {
  const { text } = req.body;

  // ตรวจสอบว่ามี text หรือไม่
  if (!text || text.trim() === '') {
    return res.status(400).json({ error: 'Todo text is required' });
  }

  const todo = {
    id: nextId++,
    text: text.trim(),
    completed: false,
    createdAt: new Date().toISOString(),
  };

  todos.push(todo);
  res.status(201).json(todo);
});

// PATCH /api/todos/:id — toggle สถานะ completed
app.patch('/api/todos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const todo = todos.find((t) => t.id === id);

  if (!todo) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  todo.completed = !todo.completed;
  res.json(todo);
});

// DELETE /api/todos/:id — ลบ todo
app.delete('/api/todos/:id', (req, res) => {
  const id = parseInt(req.params.id);
  const index = todos.findIndex((t) => t.id === id);

  if (index === -1) {
    return res.status(404).json({ error: 'Todo not found' });
  }

  todos.splice(index, 1);
  res.status(204).send();
});

// เริ่มต้น server
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
