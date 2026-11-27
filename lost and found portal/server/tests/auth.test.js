const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const { connectDB } = require('../config/db');
const User = require('../models/User');

beforeAll(async () => {
  await connectDB();
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.connection.close();
});

describe('Auth API', () => {
  it('registers a new user', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Alice', email: 'alice@example.com', password: 'secret123' })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('alice@example.com');
  });

  it('logs in an existing user', async () => {
    await User.create({ name: 'Bob', email: 'bob@example.com', password: 'secret123' });

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'bob@example.com', password: 'secret123' })
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.token).toBeTruthy();
    expect(res.body.user.email).toBe('bob@example.com');
  });

  it('returns 401 for missing token on /me', async () => {
    const res = await request(app).get('/api/auth/me').expect(401);
    expect(res.body.success).toBe(false);
  });

  it('returns the authenticated user on /me', async () => {
    const registerRes = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Charlie', email: 'charlie@example.com', password: 'secret123' })
      .expect(201);

    const res = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${registerRes.body.token}`)
      .expect(200);

    expect(res.body.user.email).toBe('charlie@example.com');
  });
});
