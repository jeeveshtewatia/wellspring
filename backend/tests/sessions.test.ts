import supertest from 'supertest';
import { createApp } from '@/app';
import {
  cleanDb,
  disconnectTestDb,
  createTestCreator,
  createTestProgram,
  createTestSession,
} from './helpers/testDb';

const app = createApp();
const request = supertest(app);

async function loginCreator(email: string, password: string): Promise<string> {
  const res = await request.post('/api/auth/login').send({ email, password });
  return res.body.token as string;
}

beforeEach(async () => {
  await cleanDb();
});

afterAll(async () => {
  await disconnectTestDb();
});

describe('Sessions Module', () => {
  describe('CRUD operations', () => {
    it('creates a session and assigns correct order', async () => {
      const creator = await createTestCreator();
      const token = await loginCreator(creator.email, creator.password);
      const program = await createTestProgram(creator.id);

      const res = await request
        .post(`/api/programs/${program.id}/sessions`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Session 1', duration: 600, instructorName: 'Test' });

      expect(res.status).toBe(201);
      expect(res.body.title).toBe('Session 1');
      expect(res.body.order).toBe(1);

      // Create second session — should be order 2
      const res2 = await request
        .post(`/api/programs/${program.id}/sessions`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Session 2' });

      expect(res2.body.order).toBe(2);
    });

    it('lists sessions ordered by position', async () => {
      const creator = await createTestCreator();
      const token = await loginCreator(creator.email, creator.password);
      const program = await createTestProgram(creator.id);

      await createTestSession(program.id, creator.id, { title: 'First', order: 1 });
      await createTestSession(program.id, creator.id, { title: 'Second', order: 2 });
      await createTestSession(program.id, creator.id, { title: 'Third', order: 3 });

      const res = await request
        .get(`/api/programs/${program.id}/sessions`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(3);
      expect(res.body[0].title).toBe('First');
      expect(res.body[2].title).toBe('Third');
    });

    it('updates a session', async () => {
      const creator = await createTestCreator();
      const token = await loginCreator(creator.email, creator.password);
      const program = await createTestProgram(creator.id);
      const session = await createTestSession(program.id, creator.id);

      const res = await request
        .put(`/api/sessions/${session.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Updated Session', duration: 900 });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Updated Session');
    });

    it('deletes a session and reorders remaining', async () => {
      const creator = await createTestCreator();
      const token = await loginCreator(creator.email, creator.password);
      const program = await createTestProgram(creator.id);

      await createTestSession(program.id, creator.id, { title: 'S1', order: 1 });
      const s2 = await createTestSession(program.id, creator.id, { title: 'S2', order: 2 });
      await createTestSession(program.id, creator.id, { title: 'S3', order: 3 });

      // Delete middle session
      await request
        .delete(`/api/sessions/${s2.id}`)
        .set('Authorization', `Bearer ${token}`);

      const res = await request
        .get(`/api/programs/${program.id}/sessions`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.body).toHaveLength(2);
      expect(res.body[0].order).toBe(1);
      expect(res.body[1].order).toBe(2);
    });
  });

  describe('Drag-reorder', () => {
    it('reorders sessions within a program', async () => {
      const creator = await createTestCreator();
      const token = await loginCreator(creator.email, creator.password);
      const program = await createTestProgram(creator.id);

      const s1 = await createTestSession(program.id, creator.id, { title: 'A', order: 1 });
      const s2 = await createTestSession(program.id, creator.id, { title: 'B', order: 2 });
      const s3 = await createTestSession(program.id, creator.id, { title: 'C', order: 3 });

      // Reorder: C, A, B
      const res = await request
        .patch(`/api/programs/${program.id}/sessions/reorder`)
        .set('Authorization', `Bearer ${token}`)
        .send({ sessionIds: [s3.id, s1.id, s2.id] });

      expect(res.status).toBe(200);
      expect(res.body[0].id).toBe(s3.id);
      expect(res.body[0].order).toBe(1);
      expect(res.body[1].id).toBe(s1.id);
      expect(res.body[1].order).toBe(2);
      expect(res.body[2].id).toBe(s2.id);
      expect(res.body[2].order).toBe(3);
    });
  });

  describe('Tenant Isolation', () => {
    it('rejects cross-tenant session access', async () => {
      const creatorA = await createTestCreator({ email: 'a@test.com' });
      const creatorB = await createTestCreator({ email: 'b@test.com' });
      const tokenB = await loginCreator(creatorB.email, creatorB.password);

      const programA = await createTestProgram(creatorA.id);
      const sessionA = await createTestSession(programA.id, creatorA.id);

      const res = await request
        .get(`/api/sessions/${sessionA.id}`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(res.status).toBe(404);
    });

    it('rejects creating session in another tenants program', async () => {
      const creatorA = await createTestCreator({ email: 'a@test.com' });
      const creatorB = await createTestCreator({ email: 'b@test.com' });
      const tokenB = await loginCreator(creatorB.email, creatorB.password);

      const programA = await createTestProgram(creatorA.id);

      // Creator B tries to create a session in Creator A's program
      const res = await request
        .post(`/api/programs/${programA.id}/sessions`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ title: 'Malicious Session' });

      expect(res.status).toBe(404);
    });

    it('rejects cross-tenant session update', async () => {
      const creatorA = await createTestCreator({ email: 'a@test.com' });
      const creatorB = await createTestCreator({ email: 'b@test.com' });
      const tokenB = await loginCreator(creatorB.email, creatorB.password);

      const programA = await createTestProgram(creatorA.id);
      const sessionA = await createTestSession(programA.id, creatorA.id);

      const res = await request
        .put(`/api/sessions/${sessionA.id}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ title: 'Hacked!' });

      expect(res.status).toBe(404);
    });

    it('rejects cross-tenant session listing', async () => {
      const creatorA = await createTestCreator({ email: 'a@test.com' });
      const creatorB = await createTestCreator({ email: 'b@test.com' });
      const tokenB = await loginCreator(creatorB.email, creatorB.password);

      const programA = await createTestProgram(creatorA.id);
      await createTestSession(programA.id, creatorA.id);

      // Creator B tries to list sessions of Creator A's program
      const res = await request
        .get(`/api/programs/${programA.id}/sessions`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(res.status).toBe(404);
    });
  });
});
