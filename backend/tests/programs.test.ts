import supertest from 'supertest';
import { createApp } from '@/app';
import {
  cleanDb,
  disconnectTestDb,
  createTestCreator,
  createTestProgram,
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

describe('Programs Module', () => {
  describe('CRUD operations', () => {
    it('creates and lists programs', async () => {
      const creator = await createTestCreator();
      const token = await loginCreator(creator.email, creator.password);

      // Create
      const createRes = await request
        .post('/api/programs')
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Test Program', description: 'A test' });

      expect(createRes.status).toBe(201);
      expect(createRes.body.title).toBe('Test Program');

      // List
      const listRes = await request
        .get('/api/programs')
        .set('Authorization', `Bearer ${token}`);

      expect(listRes.status).toBe(200);
      expect(listRes.body.data).toHaveLength(1);
      expect(listRes.body.pagination.total).toBe(1);
    });

    it('gets a single program', async () => {
      const creator = await createTestCreator();
      const token = await loginCreator(creator.email, creator.password);
      const program = await createTestProgram(creator.id, { title: 'My Program' });

      const res = await request
        .get(`/api/programs/${program.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('My Program');
    });

    it('updates a program', async () => {
      const creator = await createTestCreator();
      const token = await loginCreator(creator.email, creator.password);
      const program = await createTestProgram(creator.id);

      const res = await request
        .put(`/api/programs/${program.id}`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: 'Updated Title', isPublished: true });

      expect(res.status).toBe(200);
      expect(res.body.title).toBe('Updated Title');
      expect(res.body.isPublished).toBe(true);
    });

    it('deletes a program', async () => {
      const creator = await createTestCreator();
      const token = await loginCreator(creator.email, creator.password);
      const program = await createTestProgram(creator.id);

      const delRes = await request
        .delete(`/api/programs/${program.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(delRes.status).toBe(200);

      const getRes = await request
        .get(`/api/programs/${program.id}`)
        .set('Authorization', `Bearer ${token}`);

      expect(getRes.status).toBe(404);
    });
  });

  describe('Tenant Isolation', () => {
    it('rejects cross-tenant program access', async () => {
      const creatorA = await createTestCreator({ email: 'a@test.com' });
      const creatorB = await createTestCreator({ email: 'b@test.com' });
      const tokenB = await loginCreator(creatorB.email, creatorB.password);

      const programA = await createTestProgram(creatorA.id, { title: "A's Program" });

      // Creator B tries to access Creator A's program
      const res = await request
        .get(`/api/programs/${programA.id}`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(res.status).toBe(404);
    });

    it('rejects cross-tenant program update', async () => {
      const creatorA = await createTestCreator({ email: 'a@test.com' });
      const creatorB = await createTestCreator({ email: 'b@test.com' });
      const tokenB = await loginCreator(creatorB.email, creatorB.password);

      const programA = await createTestProgram(creatorA.id);

      // Creator B tries to update Creator A's program
      const res = await request
        .put(`/api/programs/${programA.id}`)
        .set('Authorization', `Bearer ${tokenB}`)
        .send({ title: 'Hacked!' });

      expect(res.status).toBe(404);
    });

    it('rejects cross-tenant program delete', async () => {
      const creatorA = await createTestCreator({ email: 'a@test.com' });
      const creatorB = await createTestCreator({ email: 'b@test.com' });
      const tokenB = await loginCreator(creatorB.email, creatorB.password);

      const programA = await createTestProgram(creatorA.id);

      // Creator B tries to delete Creator A's program
      const res = await request
        .delete(`/api/programs/${programA.id}`)
        .set('Authorization', `Bearer ${tokenB}`);

      expect(res.status).toBe(404);
    });

    it('lists only own programs', async () => {
      const creatorA = await createTestCreator({ email: 'a@test.com' });
      const creatorB = await createTestCreator({ email: 'b@test.com' });
      const tokenA = await loginCreator(creatorA.email, creatorA.password);
      const tokenB = await loginCreator(creatorB.email, creatorB.password);

      await createTestProgram(creatorA.id, { title: "A's Program" });
      await createTestProgram(creatorB.id, { title: "B's Program" });

      const resA = await request
        .get('/api/programs')
        .set('Authorization', `Bearer ${tokenA}`);

      const resB = await request
        .get('/api/programs')
        .set('Authorization', `Bearer ${tokenB}`);

      expect(resA.body.data).toHaveLength(1);
      expect(resA.body.data[0].title).toBe("A's Program");
      expect(resB.body.data).toHaveLength(1);
      expect(resB.body.data[0].title).toBe("B's Program");
    });
  });
});
