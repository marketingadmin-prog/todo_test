// app.js — Client-side JavaScript สำหรับ Todo List App

// ===== State =====
let todos = [];           // เก็บ todos ทั้งหมดที่ได้จาก server
let currentFilter = 'all'; // filter ที่เลือกอยู่: 'all' | 'active' | 'completed'

// ===== DOM Elements =====
const input      = document.getElementById('todo-input');
const addBtn     = document.getElementById('add-btn');
const todoList   = document.getElementById('todo-list');
const footer     = document.getElementById('footer');
const filterBtns = document.querySelectorAll('.filter-btn');

// ===== API Helpers =====

/** ดึง todos ทั้งหมดจาก server */
async function fetchTodos() {
  const res = await fetch('/api/todos');
  todos = await res.json();
  render();
}

/** เพิ่ม todo ใหม่ */
async function addTodo(text) {
  const res = await fetch('/api/todos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  });

  if (!res.ok) {
    const err = await res.json();
    alert(err.error);
    return;
  }

  const newTodo = await res.json();
  todos.push(newTodo); // อัปเดต local state โดยไม่ต้อง fetch ใหม่ทั้งหมด
  render();
}

/** toggle สถานะ completed ของ todo */
async function toggleTodo(id) {
  const res = await fetch(`/api/todos/${id}`, { method: 'PATCH' });
  if (!res.ok) return;

  const updated = await res.json();
  // อัปเดตเฉพาะรายการที่เปลี่ยน
  todos = todos.map((t) => (t.id === id ? updated : t));
  render();
}

/** ลบ todo */
async function deleteTodo(id) {
  const res = await fetch(`/api/todos/${id}`, { method: 'DELETE' });
  if (!res.ok) return;

  todos = todos.filter((t) => t.id !== id);
  render();
}

// ===== Render =====

/** กรอง todos ตาม currentFilter แล้ว render ลงใน DOM */
function render() {
  // กรองรายการ
  const filtered = todos.filter((t) => {
    if (currentFilter === 'active')    return !t.completed;
    if (currentFilter === 'completed') return t.completed;
    return true; // 'all'
  });

  // สร้าง list items
  if (filtered.length === 0) {
    todoList.innerHTML = '<li class="empty-state">ไม่มีรายการ</li>';
  } else {
    todoList.innerHTML = filtered
      .map(
        (t) => `
        <li class="todo-item ${t.completed ? 'completed' : ''}" data-id="${t.id}">
          <input type="checkbox" ${t.completed ? 'checked' : ''} />
          <span class="todo-text">${escapeHtml(t.text)}</span>
          <button class="delete-btn" title="ลบ">✕</button>
        </li>`
      )
      .join('');
  }

  // อัปเดต footer counter
  const remaining = todos.filter((t) => !t.completed).length;
  footer.textContent = `เหลืออีก ${remaining} รายการ`;
}

/** escape HTML เพื่อป้องกัน XSS */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ===== Event Listeners =====

/** เพิ่ม todo เมื่อกดปุ่ม "เพิ่ม" */
addBtn.addEventListener('click', () => {
  const text = input.value.trim();
  if (!text) return;
  addTodo(text);
  input.value = '';
});

/** เพิ่ม todo เมื่อกด Enter */
input.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') addBtn.click();
});

/** Event delegation: จัดการ checkbox toggle และปุ่มลบ */
todoList.addEventListener('click', (e) => {
  const li = e.target.closest('.todo-item');
  if (!li) return;

  const id = parseInt(li.dataset.id);

  if (e.target.matches('input[type="checkbox"]')) {
    toggleTodo(id);
  } else if (e.target.matches('.delete-btn')) {
    deleteTodo(id);
  }
});

/** เปลี่ยน filter */
filterBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    currentFilter = btn.dataset.filter;

    // อัปเดต active state ของปุ่ม
    filterBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');

    render();
  });
});

// ===== Init =====
// โหลด todos จาก server เมื่อหน้าเว็บเปิดขึ้น
fetchTodos();
