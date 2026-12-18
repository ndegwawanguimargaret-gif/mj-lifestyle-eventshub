const API = '/api/auth';
const msg = document.getElementById('msg');

function showMsg(text, ok = false) {
  msg.textContent = text;
  msg.style.color = ok ? 'green' : 'crimson';
}

async function send(url, body) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });
    const data = await res.json();
    if (!res.ok) return showMsg(data.message || 'Something went wrong');
    return data;
  } catch (err) {
    showMsg('Cannot reach the server');
  }
}

// REGISTER
const registerBtn = document.getElementById('registerBtn');
if (registerBtn) {
  registerBtn.addEventListener('click', async () => {
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const role = document.getElementById('role').value;

    if (!name || !email || password.length < 6) {
      return showMsg('Fill all fields. Password needs 6+ characters.');
    }
    const data = await send(`${API}/register`, { name, email, password, role });
    if (data) {
      showMsg('Account created! Redirecting to login...', true);
      setTimeout(() => (window.location.href = 'login.html'), 1200);
    }
  });
}

// LOGIN
const loginBtn = document.getElementById('loginBtn');
if (loginBtn) {
  loginBtn.addEventListener('click', async () => {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;

    if (!email || !password) return showMsg('Enter email and password.');
    const data = await send(`${API}/login`, { email, password });
    if (data) {
      localStorage.setItem('token', data.token);
      localStorage.setItem('role', data.user.role);
      localStorage.setItem('name', data.user.name);
      window.location.href = data.user.role === 'organiser' ? 'dashboard.html' : 'index.html';
    }
  });
}