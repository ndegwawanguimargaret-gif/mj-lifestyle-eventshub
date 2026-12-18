const token = localStorage.getItem('token');
const role = localStorage.getItem('role');

if (!token) window.location.href = 'login.html';

const statusEl = document.getElementById('status');
const headingEl = document.getElementById('heading');

document.getElementById('logout').addEventListener('click', () => {
  localStorage.clear();
  window.location.href = 'login.html';
});

function esc(text) {
  const d = document.createElement('div');
  d.textContent = text ?? '';
  return d.innerHTML;
}

async function api(url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer ' + token,
      ...(options.headers || {})
    }
  });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401) {
    localStorage.clear();
    window.location.href = 'login.html';
  }
  if (!res.ok) throw new Error(data.message || 'Request failed');
  return data;
}

/* ---------------- ATTENDEE ---------------- */
async function loadTickets() {
  headingEl.textContent = 'My Tickets';
  document.getElementById('attendeeView').style.display = 'block';
  statusEl.textContent = 'Loading tickets...';
  try {
    const tickets = await api('/api/bookings/my');
    if (!tickets.length) {
      statusEl.textContent = 'You have no tickets yet.';
      return;
    }
    statusEl.textContent = '';
    document.getElementById('tickets').innerHTML = tickets.map(t => `
      <div class="card">
        <h3>${esc(t.eventTitle)}</h3>
        <p><strong>Venue:</strong> ${esc(t.venue)}</p>
        <p><strong>Date:</strong> ${new Date(t.date).toLocaleString()}</p>
        <p><strong>Type:</strong> ${esc(t.ticketType)}</p>
        <p><strong>Code:</strong> ${esc(t.code)}</p>
        <p><strong>Status:</strong> ${t.used ? 'Used' : 'Valid'}</p>
      </div>`).join('');
  } catch (err) {
    statusEl.textContent = 'Could not load your tickets.';
  }
}

/* ---------------- ORGANISER ---------------- */
async function loadMyEvents() {
  headingEl.textContent = 'Organiser Dashboard';
  document.getElementById('organiserView').style.display = 'block';
  const box = document.getElementById('myEvents');
  try {
    const events = await api('/api/events/mine');
    if (!events.length) {
      box.innerHTML = '<p>You have not created any events yet.</p>';
      return;
    }
    box.innerHTML = events.map(e => `
      <div class="card">
        <h3>${esc(e.title)}</h3>
        <p><strong>Date:</strong> ${new Date(e.date).toLocaleDateString()}</p>
        <p><strong>Tickets sold:</strong> ${Number(e.sold || 0)}</p>
        <p><strong>Remaining:</strong> ${Number(e.remaining || 0)}</p>
        <p><strong>Revenue:</strong> KES ${Number(e.revenue || 0).toLocaleString()}</p>
        <p><strong>Check-ins:</strong> ${Number(e.checkins || 0)}</p>
        <button data-del="${esc(e._id)}">Delete event</button>
      </div>`).join('');
  } catch (err) {
    box.innerHTML = '<p>Could not load your events.</p>';
  }
}

document.getElementById('myEvents').addEventListener('click', async (ev) => {
  const id = ev.target.dataset.del;
  if (!id) return;
  if (!confirm('Delete this event?')) return;
  try {
    await api('/api/events/' + encodeURIComponent(id), { method: 'DELETE' });
    loadMyEvents();
  } catch (err) {
    alert(err.message);
  }
});

// Ticket type rows
const typeRows = document.getElementById('typeRows');
function addTypeRow() {
  const row = document.createElement('div');
  row.className = 'type-row';
  row.innerHTML = `
    <input type="text" class="t-name" placeholder="Ticket type (e.g. Regular)">
    <input type="number" class="t-price" placeholder="Price (KES)" min="0">
    <input type="number" class="t-cap" placeholder="Capacity" min="1">`;
  typeRows.appendChild(row);
}
document.getElementById('addType').addEventListener('click', addTypeRow);
addTypeRow();

document.getElementById('createBtn').addEventListener('click', async () => {
  const msg = document.getElementById('createMsg');
  const title = document.getElementById('evTitle').value.trim();
  const description = document.getElementById('evDesc').value.trim();
  const date = document.getElementById('evDate').value;
  const venue = document.getElementById('evVenue').value.trim();

  const ticketTypes = [...typeRows.querySelectorAll('.type-row')].map(r => ({
    name: r.querySelector('.t-name').value.trim(),
    price: Number(r.querySelector('.t-price').value),
    capacity: Number(r.querySelector('.t-cap').value)
  }));

  const badType = ticketTypes.some(t => !t.name || t.price < 0 || !Number.isInteger(t.capacity) || t.capacity < 1);
  if (!title || !date || !venue || badType) {
    msg.style.color = 'crimson';
    msg.textContent = 'Fill all fields. Each ticket type needs a name, price and capacity.';
    return;
  }
  if (new Date(date) < new Date()) {
    msg.style.color = 'crimson';
    msg.textContent = 'The event date must be in the future.';
    return;
  }

  try {
    await api('/api/events', {
      method: 'POST',
      body: JSON.stringify({ title, description, date, venue, ticketTypes })
    });
    msg.style.color = 'green';
    msg.textContent = 'Event published.';
    loadMyEvents();
  } catch (err) {
    msg.style.color = 'crimson';
    msg.textContent = err.message;
  }
});

// Check-in
document.getElementById('verifyBtn').addEventListener('click', async () => {
  const out = document.getElementById('verifyMsg');
  const code = document.getElementById('codeInput').value.trim();
  if (!code) {
    out.style.color = 'crimson';
    out.textContent = 'Enter a ticket code.';
    return;
  }
  try {
    const data = await api('/api/tickets/verify', {
      method: 'POST',
      body: JSON.stringify({ code })
    });
    out.style.color = 'green';
    out.textContent = data.message || 'Valid ticket. Checked in.';
    loadMyEvents();
  } catch (err) {
    out.style.color = 'crimson';
    out.textContent = err.message;
  }
});

/* ---------------- START ---------------- */
if (role === 'organiser') loadMyEvents();
else loadTickets();