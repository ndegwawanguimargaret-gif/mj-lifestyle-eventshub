const params = new URLSearchParams(window.location.search);
const eventId = params.get('id');

const statusEl = document.getElementById('status');
const eventBox = document.getElementById('eventBox');
const bookBox = document.getElementById('bookBox');
const typeEl = document.getElementById('ticketType');
const qtyEl = document.getElementById('quantity');
const phoneEl = document.getElementById('phone');
const totalEl = document.getElementById('total');
const payBtn = document.getElementById('payBtn');
const msg = document.getElementById('msg');

const token = localStorage.getItem('token');
const role = localStorage.getItem('role');

let ticketTypes = [];

// Navbar changes when logged in
if (token) {
  document.getElementById('nav').innerHTML = `
    <a href="index.html">Events</a>
    <a href="dashboard.html">${role === 'organiser' ? 'My Events' : 'My Tickets'}</a>
    <a href="#" id="logout">Logout</a>`;
  document.getElementById('logout').addEventListener('click', () => {
    localStorage.clear();
    window.location.href = 'login.html';
  });
}

function showMsg(text, ok = false) {
  msg.textContent = text;
  msg.style.color = ok ? 'green' : 'crimson';
}

function updateTotal() {
  const t = ticketTypes.find(x => x.name === typeEl.value);
  const qty = Number(qtyEl.value) || 0;
  totalEl.textContent = t ? (t.price * qty).toLocaleString() : '0';
}

async function loadEvent() {
  if (!eventId) {
    statusEl.textContent = 'No event selected.';
    return;
  }
  statusEl.textContent = 'Loading event...';
  try {
    const res = await fetch('/api/events/' + encodeURIComponent(eventId));
    const e = await res.json();
    if (!res.ok) throw new Error(e.message);

    // textContent is safe against HTML injection
    document.getElementById('title').textContent = e.title;
    document.getElementById('description').textContent = e.description || '';
    document.getElementById('venue').textContent = e.venue;
    document.getElementById('date').textContent = new Date(e.date).toLocaleString();

    ticketTypes = e.ticketTypes || [];
    typeEl.innerHTML = '';
    ticketTypes.forEach(t => {
      const opt = document.createElement('option');
      opt.value = t.name;
      const soldOut = t.remaining <= 0;
      opt.textContent = `${t.name} - KES ${Number(t.price).toLocaleString()}` +
        (soldOut ? ' (Sold out)' : ` (${t.remaining} left)`);
      opt.disabled = soldOut;
      typeEl.appendChild(opt);
    });

    statusEl.textContent = '';
    eventBox.style.display = 'block';
    bookBox.style.display = 'block';
    updateTotal();
  } catch (err) {
    statusEl.textContent = 'Could not load this event.';
  }
}

async function book() {
  if (!token) {
    window.location.href = 'login.html';
    return;
  }
  if (role === 'organiser') {
    return showMsg('Organisers cannot book tickets. Log in as an attendee.');
  }

  const quantity = Number(qtyEl.value);
  const phone = phoneEl.value.trim();

  if (!typeEl.value) return showMsg('Choose a ticket type.');
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
    return showMsg('Quantity must be between 1 and 10.');
  }
  if (!/^254[17]\d{8}$/.test(phone)) {
    return showMsg('Enter phone as 2547XXXXXXXX or 2541XXXXXXXX.');
  }

  payBtn.disabled = true;
  showMsg('Sending M-Pesa prompt to your phone...', true);

  try {
    const res = await fetch('/api/bookings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + token
      },
      body: JSON.stringify({ eventId, ticketType: typeEl.value, quantity, phone })
    });
    const data = await res.json();
    if (!res.ok) {
      showMsg(data.message || 'Booking failed');
      payBtn.disabled = false;
      return;
    }
    showMsg('Enter your M-Pesa PIN on your phone. Your ticket will appear in My Tickets once payment is confirmed.', true);
    setTimeout(() => (window.location.href = 'dashboard.html'), 4000);
  } catch (err) {
    showMsg('Cannot reach the server.');
    payBtn.disabled = false;
  }
}

typeEl.addEventListener('change', updateTotal);
qtyEl.addEventListener('input', updateTotal);
payBtn.addEventListener('click', book);

loadEvent();