const request = require('supertest');
const app = require('../src/app');
const db = require('./setup/db');

// Helpers tolerate either { token, user } or { data: { token, user } }
const getToken = (res) => res.body.token || (res.body.data && res.body.data.token);
const getUser = (res) =>
  res.body.user || (res.body.data && (res.body.data.user || res.body.data));

const validUser = { name: 'Darsh', email: 'darsh@test.com', password: 'Password123' };

beforeAll(db.connect);
afterEach(db.clear);
afterAll(db.close);

describe('POST /api/auth/register', () => {
  it('registers a user and returns a token without the password', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(201);
    expect(getToken(res)).toBeTruthy();
    expect(getUser(res).email).toBe(validUser.email);
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(409);
  });

  it('rejects an invalid body with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'X', email: 'not-an-email', password: '123' });
    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });

  it('rejects a password longer than 72 bytes with 400', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, password: 'a'.repeat(73) });
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(validUser);
  });

  it('logs in with correct credentials', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });
    expect(res.status).toBe(200);
    expect(getToken(res)).toBeTruthy();
  });

  it('returns 401 for a wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'WrongPassword1' });
    expect(res.status).toBe(401);
  });

  it('uses the same message for wrong email and wrong password', async () => {
    const wrongPw = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'WrongPassword1' });
    const wrongEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@test.com', password: 'Password123' });
    expect(wrongEmail.status).toBe(401);
    expect(wrongEmail.body.message).toBe(wrongPw.body.message);
  });
});

describe('GET /api/auth/me', () => {
  let token;

  beforeEach(async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);
    token = getToken(res);
  });

  it('returns the current user with a valid token', async () => {
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(JSON.stringify(res.body)).toContain(validUser.email);
    expect(JSON.stringify(res.body)).not.toMatch(/password/i);
  });

  it('returns 401 without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('returns 401 with a tampered token', async () => {
    const last = token.slice(-1);
    const bad = token.slice(0, -1) + (last === 'a' ? 'b' : 'a');
    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${bad}`);
    expect(res.status).toBe(401);
  });
});