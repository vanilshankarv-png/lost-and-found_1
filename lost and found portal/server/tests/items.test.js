const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../server');
const { connectDB } = require('../config/db');
const User = require('../models/User');
const Item = require('../models/Item');

let token;
let userId;

beforeAll(async () => {
  await connectDB();
  const user = await User.create({ name: 'Owner', email: 'owner@example.com', password: 'secret123' });
  userId = user._id.toString();
  const loginRes = await request(app)
    .post('/api/auth/login')
    .send({ email: 'owner@example.com', password: 'secret123' })
    .expect(200);
  token = loginRes.body.token;
});

afterEach(async () => {
  await Item.deleteMany({});
});

afterAll(async () => {
  await User.deleteMany({});
  await mongoose.connection.close();
});

describe('Item API', () => {
  it('creates a new item for the authenticated user', async () => {
    const res = await request(app)
      .post('/api/items')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Wallet',
        description: 'Black leather wallet lost near library',
        type: 'lost',
        category: 'Accessories',
        location: 'Library',
        date: '2026-09-20',
      })
      .expect(201);

    expect(res.body.success).toBe(true);
    expect(res.body.data.postedBy._id).toBe(userId);
    expect(res.body.data.title).toBe('Wallet');
  });

  it('lists paginated items for the authenticated user', async () => {
    await Item.create({
      title: 'Phone',
      description: 'Found a phone on the bus',
      type: 'found',
      category: 'Electronics',
      location: 'Bus Stop',
      postedBy: userId,
    });

    const res = await request(app)
      .get('/api/items?page=1&limit=1')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.page).toBe(1);
    expect(res.body.total).toBeGreaterThanOrEqual(1);
  });

  it('returns 403 when another user tries to update an item', async () => {
    const item = await Item.create({
      title: 'Keys',
      description: 'Lost keys',
      type: 'lost',
      category: 'Personal',
      location: 'Cafeteria',
      postedBy: userId,
    });

    const otherUser = await User.create({ name: 'Other', email: 'other@example.com', password: 'secret123' });
    const otherTokenRes = await request(app)
      .post('/api/auth/login')
      .send({ email: 'other@example.com', password: 'secret123' })
      .expect(200);

    const res = await request(app)
      .put(`/api/items/${item._id}`)
      .set('Authorization', `Bearer ${otherTokenRes.body.token}`)
      .send({ title: 'Changed title' })
      .expect(403);

    expect(res.body.success).toBe(false);
  });

  it('searches items with q and paginates results', async () => {
    await Item.create({
      title: 'Laptop',
      description: 'Found laptop in lab',
      type: 'found',
      category: 'Electronics',
      location: 'Lab',
      postedBy: userId,
    });

    const res = await request(app)
      .get('/api/items/search?q=laptop&page=1&limit=5')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);

    expect(res.body.success).toBe(true);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.totalPages).toBeGreaterThanOrEqual(1);
  });
});
