const assert = require('node:assert/strict');
const { after, before, test } = require('node:test');
const User = require('../models/User');
const app = require('../app');

let server;
let baseUrl;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('home sets greeting cookie and increments the session counter', async () => {
  const first = await fetch(`${baseUrl}/`);
  assert.equal(first.status, 200);
  const firstHtml = await first.text();
  assert.match(firstHtml, /Видеокарты нового поколения/);
  assert.match(firstHtml, /Посещений в этой сессии:[\s\S]*?<strong>1<\/strong>/);
  assert.ok(first.headers.getSetCookie().some((cookie) => cookie.startsWith('gpuGreeting=')));

  const sessionCookie = first.headers.getSetCookie().find((cookie) => cookie.startsWith('gpu.sid='));
  assert.ok(sessionCookie, 'session cookie is set');
  const second = await fetch(`${baseUrl}/`, { headers: { cookie: sessionCookie.split(';')[0] } });
  assert.equal(second.status, 200);
  assert.match(await second.text(), /Посещений в этой сессии:[\s\S]*?<strong>2<\/strong>/);
});

test('guest can see the catalog but protected GPU detail and comparison redirect to login', async () => {
  const catalog = await fetch(`${baseUrl}/catalog`);
  assert.equal(catalog.status, 200);
  assert.match(await catalog.text(), /Каталог видеокарт/);

  for (const path of ['/cards/geforce-rtx-5090', '/compare']) {
    const response = await fetch(`${baseUrl}${path}`, { redirect: 'manual' });
    assert.equal(response.status, 303);
    assert.match(response.headers.get('location'), /^\/logreg\?next=/);
  }
});

test('login form keeps only safe local return paths', async () => {
  const local = await fetch(`${baseUrl}/logreg?next=%2Fcards%2Fgeforce-rtx-5090`);
  assert.equal(local.status, 200);
  assert.match(await local.text(), /\/cards\/geforce-rtx-5090/);

  const external = await fetch(`${baseUrl}/logreg?next=https%3A%2F%2Fevil.example`);
  assert.equal(external.status, 200);
  assert.doesNotMatch(await external.text(), /evil\.example/);
});

test('invalid form data returns a validation message without echoing the password', async () => {
  const response = await fetch(`${baseUrl}/logreg`, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ username: 'x', password: 'short-secret' })
  });
  const html = await response.text();
  assert.equal(response.status, 400);
  assert.match(html, /Имя должно содержать/);
  assert.doesNotMatch(html, /short-secret/);
});

test('registration, login, protected page access and logout work end-to-end', async () => {
  const originalFindOne = User.findOne;
  const originalFindById = User.findById;
  const originalSave = User.prototype.save;
  const testUsers = new Map();

  User.findOne = (query) => ({ select: async () => testUsers.get(query.username) || null });
  User.findById = (id) => ({
    select: async () => [...testUsers.values()].find((user) => user._id.toString() === String(id)) || null
  });
  User.prototype.save = async function saveInMemory() {
    testUsers.set(this.username, this);
    return this;
  };

  try {
    const form = new URLSearchParams({ username: 'gpu_test_user', password: 'strong-test-password', next: '/cards/geforce-rtx-5090' });
    const registration = await fetch(`${baseUrl}/logreg`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: form,
      redirect: 'manual'
    });
    assert.equal(registration.status, 302);
    assert.equal(registration.headers.get('location'), '/cards/geforce-rtx-5090');
    const sessionCookie = registration.headers.getSetCookie().find((cookie) => cookie.startsWith('gpu.sid='));
    assert.ok(sessionCookie, 'authenticated session cookie is issued');
    const cookie = sessionCookie.split(';')[0];

    const detail = await fetch(`${baseUrl}/cards/geforce-rtx-5090`, { headers: { cookie } });
    assert.equal(detail.status, 200);
    assert.match(await detail.text(), /RTX 5090/);

    const wrongPassword = await fetch(`${baseUrl}/logreg`, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded', cookie },
      body: new URLSearchParams({ username: 'gpu_test_user', password: 'wrong-password' })
    });
    assert.equal(wrongPassword.status, 401);
    assert.match(await wrongPassword.text(), /Неверное имя пользователя или пароль/);

    const logout = await fetch(`${baseUrl}/logout`, { method: 'POST', headers: { cookie }, redirect: 'manual' });
    assert.equal(logout.status, 302);
    const guest = await fetch(`${baseUrl}/cards/geforce-rtx-5090`, { headers: { cookie }, redirect: 'manual' });
    assert.equal(guest.status, 303);
  } finally {
    User.findOne = originalFindOne;
    User.findById = originalFindById;
    User.prototype.save = originalSave;
  }
});

test('User stores a salted scrypt hash and verifies passwords safely', async () => {
  const user = new User({ username: 'Gpu_Test_42' });
  await user.setPassword('strong-test-password');
  assert.notEqual(user.hashedPassword, 'strong-test-password');
  assert.notEqual(user.salt, '');
  assert.equal(await user.checkPassword('strong-test-password'), true);
  assert.equal(await user.checkPassword('wrong-password'), false);
  assert.equal(user.username, 'gpu_test_42');
  assert.equal(Object.hasOwn(user.toJSON(), 'hashedPassword'), false);
  assert.equal(Object.hasOwn(user.toJSON(), 'salt'), false);
});

test('logout expires the session cookie', async () => {
  const home = await fetch(`${baseUrl}/`);
  const sessionCookie = home.headers.getSetCookie().find((cookie) => cookie.startsWith('gpu.sid='));
  assert.ok(sessionCookie);
  const logout = await fetch(`${baseUrl}/logout`, {
    method: 'POST',
    headers: { cookie: sessionCookie.split(';')[0] },
    redirect: 'manual'
  });
  assert.equal(logout.status, 302);
  assert.ok(logout.headers.getSetCookie().some((cookie) => cookie.startsWith('gpu.sid=;')));
});
