const $ = (s) => document.querySelector(s);
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
let me = JSON.parse(sessionStorage.getItem('me') || 'null');
let tab = 'Calendar', week = 0, editing = null, timer;

const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const say = (t) => {
  $('#msg').textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => ($('#msg').textContent = ''), 3500);
};
const logout = () => {
  sessionStorage.removeItem('me');
  me = editing = null;
  tab = 'Calendar';
  render();
};
async function api(url, method = 'GET', body) {
  const headers = { 'Content-Type': 'application/json' };
  if (me) headers.Authorization = 'Bearer ' + me.token;
  const r = await fetch(url, { method, headers, body: body && JSON.stringify(body) });
  const d = await r.json();
  if (r.status === 401 && me) logout();
  if (!r.ok) throw new Error([].concat(d.message).join(', '));
  return d;
}
async function run(job, done) {
  try {
    await job();
    await render();
    if (done) say(done);
  } catch (e) {
    say(e.message);
  }
}
const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
const field = (name, placeholder, type = 'text', extra = {}) =>
  el('input', { name, placeholder, type, required: true, ariaLabel: placeholder, ...extra });
const select = (name, label, options, value) => {
  const s = el('select', { name, ariaLabel: label, required: true }, ...options.map(([v, t]) => new Option(t, v)));
  if (value !== undefined) s.value = value;
  return s;
};
const remove = (url) => {
  const b = button('Delete', () => {
    if (b.textContent === 'Delete') return (b.textContent = 'Confirm');
    run(() => api(url, 'DELETE'), 'Deleted');
  });
  return b;
};
function form(label, fields, submit, className = 'card row') {
  const f = el('form', { className }, ...fields, el('button', { className: 'main', textContent: label }));
  f.onsubmit = (e) => {
    e.preventDefault();
    run(() => submit(Object.fromEntries(new FormData(f)), f), 'Saved');
  };
  return f;
}
const ymd = (d) => new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
const time = (d) => new Date(d).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

function loginView() {
  const name = field('name', 'Name (new account only)', 'text', { required: false });
  const signIn = async (data) => {
    me = await api('/auth/login', 'POST', { email: data.email, password: data.password });
    sessionStorage.setItem('me', JSON.stringify(me));
  };
  const f = form('Log in', [el('h2', { textContent: 'Welcome' }), name, field('email', 'Email', 'email'),
    field('password', 'Password (8+ characters)', 'password', { minLength: 8 })], signIn, 'card login');
  f.append(button('Create account', () => {
    if (!f.reportValidity()) return;
    const data = Object.fromEntries(new FormData(f));
    run(async () => {
      await api('/auth/register', 'POST', data);
      await signIn(data);
    }, 'Account created');
  }));
  return [f];
}

async function calendarView() {
  const [services, appts] = await Promise.all([api('/services'), api('/appointments')]);
  const e = editing;
  const service = select('serviceId', 'Service', [['', 'Choose a service'], ...services.map((s) => [s._id, `${s.name} (${s.durationMinutes} min, ${s.price})`])], e?.serviceId ?? '');
  const day = field('day', 'Day', 'date', { min: ymd(new Date()), value: e ? ymd(new Date(e.date)) : '' });
  const slot = select('date', 'Time', [['', 'Choose a time']]);
  let request = 0;
  const loadSlots = async () => {
    const id = ++request;
    slot.replaceChildren(new Option('Choose a time', ''));
    if (!service.value || !day.value) return;
    try {
      const list = await api(`/appointments/slots?serviceId=${service.value}&date=${day.value}${e ? '&exclude=' + e._id : ''}`);
      if (id !== request) return;
      slot.replaceChildren(new Option(list.length ? 'Choose a time' : 'No free time that day', ''), ...list.map((d) => new Option(time(d), d)));
      if (e && list.includes(e.date)) slot.value = e.date;
    } catch (err) {
      say(err.message);
    }
  };
  service.onchange = day.onchange = loadSlots;
  loadSlots();
  const booking = form(e ? 'Save changes' : 'Book', [field('clientName', 'Client name', 'text', { value: e?.clientName ?? me.name }), service, day, slot], async (d) => {
    await api('/appointments' + (e ? '/' + e._id : ''), e ? 'PATCH' : 'POST', { clientName: d.clientName, serviceId: d.serviceId, date: d.date });
    editing = null;
  });
  if (e) booking.append(button('Cancel edit', () => { editing = null; render(); }));

  const monday = new Date();
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7) + week * 7);
  const columns = [...Array(7)].map((_, i) => {
    const d = new Date(monday);
    d.setDate(d.getDate() + i);
    const items = appts.filter((a) => ymd(new Date(a.date)) === ymd(d)).sort((a, b) => a.date.localeCompare(b.date));
    return el('div', { className: 'day' }, el('strong', { textContent: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) }),
      ...items.map((a) => {
        const card = el('div', { className: 'appt ' + a.status }, el('strong', { textContent: `${time(a.date)} ${a.clientName}` }),
          el('span', { textContent: `${services.find((s) => s._id === a.serviceId)?.name ?? 'Deleted service'}, ${a.status}` }));
        const patch = (status) => run(() => api('/appointments/' + a._id, 'PATCH', { status }), 'Status updated');
        if (me.role === 'admin') {
          const s = select('status', 'Status', ['pending', 'confirmed', 'cancelled'].map((v) => [v, v]), a.status);
          s.onchange = () => patch(s.value);
          card.append(s);
        } else if (a.status !== 'cancelled') card.append(button('Cancel booking', () => patch('cancelled')));
        card.append(button('Edit', () => { editing = a; render(); }), remove('/appointments/' + a._id));
        return card;
      }));
  });
  const nav = el('div', { className: 'row card' }, button('Previous week', () => { week--; render(); }),
    button('This week', () => { week = 0; render(); }), button('Next week', () => { week++; render(); }));
  return [booking, nav, el('div', { className: 'week' }, ...columns)];
}

const row = (text, ...actions) => el('div', { className: 'card row' }, el('span', { textContent: text }), ...actions);

async function servicesView() {
  const list = await api('/services');
  return [
    form('Add service', [field('name', 'Service name'), field('durationMinutes', 'Minutes', 'number', { min: 1 }), field('price', 'Price', 'number', { min: 0, step: '0.01' })],
      (d) => api('/services', 'POST', { name: d.name, durationMinutes: +d.durationMinutes, price: +d.price })),
    ...list.map((s) => row(`${s.name}: ${s.durationMinutes} min, price ${s.price}`, remove('/services/' + s._id))),
  ];
}
async function hoursView() {
  const list = await api('/availabilities');
  return [
    form('Add opening hours', [select('dayOfWeek', 'Day', DAYS.map((d, i) => [i, d]), 1), field('startTime', 'Opens', 'time'), field('endTime', 'Closes', 'time')],
      (d) => api('/availabilities', 'POST', { ...d, dayOfWeek: +d.dayOfWeek })),
    ...list.map((h) => row(`${DAYS[h.dayOfWeek]}: ${h.startTime} to ${h.endTime}`, remove('/availabilities/' + h._id))),
  ];
}
async function usersView() {
  const list = await api('/users');
  return list.map((u) => {
    if (u._id === me.id) return row(`${u.name} (${u.email}), you`);
    const role = select('role', 'Role', [['client', 'client'], ['admin', 'admin']], u.role);
    role.onchange = () => run(() => api('/users/' + u._id, 'PATCH', { role: role.value }), 'Role updated');
    return row(`${u.name} (${u.email})`, role, remove('/users/' + u._id));
  });
}

const views = { Calendar: calendarView, Services: servicesView, Hours: hoursView, Users: usersView };
let version = 0;
async function render() {
  const current = ++version;
  const tabs = me?.role === 'admin' ? Object.keys(views) : ['Calendar'];
  $('#nav').replaceChildren(...(me ? [...tabs.map((t) => button(t, () => { tab = t; run(() => {}); }, t === tab ? 'on' : '')),
    el('span', { textContent: me.name }), button('Log out', logout)] : []));
  const content = me ? await views[tab]() : loginView();
  if (current === version) $('#app').replaceChildren(...content);
}
render().catch((e) => say(e.message));
