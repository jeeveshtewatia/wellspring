import supertest from 'supertest';
import { createApp } from '@/app';
import { cleanDb, disconnectTestDb, createTestCreator } from './helpers/testDb';

const app = createApp();
const request = supertest(app);

beforeEach(async () => {
  await cleanDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('Auth Module', () => {
  describe('POST /api/auth/signup', () => {
    it('creates a new creator and returns JWT', async () => {
      const res = await request.post('/api/auth/signup').send({
        email: 'test@example.com',
        password: 'password123',
        name: 'Test User',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toBeDefined();
      expect(res.body.creator.email).toBe('test@example.com');
      expect(res.body.creator.name).toBe('Test User');
      expect(res.body.creator.id).toBeDefined();
    });

    it('rejects duplicate email', async () => {
      await request.post('/api/auth/signup').send({
        email: 'dup@example.com',
        password: 'password123',
        name: 'First',
      });

      const res = await request.post('/api/auth/signup').send({
        email: 'dup@example.com',
        password: 'password123',
        name: 'Second',
      });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('CONFLICT');
    });

    it('rejects short password', async () => {
      const res = await request.post('/api/auth/signup').send({
        email: 'test@example.com',
        password: 'short',
        name: 'Test',
      });

      expect(res.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('returns JWT for valid credentials', async () => {
      const creator = await createTestCreator({ email: 'login@test.com' });

      const res = await request.post('/api/auth/login').send({
        email: creator.email,
        password: creator.password,
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.creator.email).toBe(creator.email);
    });

    it('rejects invalid password', async () => {
      const creator = await createTestCreator();

      const res = await request.post('/api/auth/login').send({
        email: creator.email,
        password: 'wrongpassword',
      });

      expect(res.status).toBe(401);
    });

    it('rejects non-existent email', async () => {
      const res = await request.post('/api/auth/login').send({
        email: 'nobody@test.com',
        password: 'password123',
      });

      expect(res.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns creator profile with valid token', async () => {
      const signupRes = await request.post('/api/auth/signup').send({
        email: 'me@test.com',
        password: 'password123',
        name: 'Me User',
      });

      const res = await request
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${signupRes.body.token}`);

      expect(res.status).toBe(200);
      expect(res.body.email).toBe('me@test.com');
    });

    it('rejects request without token', async () => {
      const res = await request.get('/api/auth/me');
      expect(res.status).toBe(401);
    });
  });
});
