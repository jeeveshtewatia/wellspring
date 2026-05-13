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

describe('Audit Module', () => {
  it('creates audit entries on program write operations', async () => {
    const creator = await createTestCreator();
    const token = await loginCreator(creator.email, creator.password);

    // Create a program (generates CREATE audit log)
    await request
      .post('/api/programs')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Audit Test Program' });

    const res = await request
      .get('/api/audit')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeGreaterThanOrEqual(1);
    expect(res.body.data[0].action).toBe('CREATE');
    expect(res.body.data[0].resourceType).toBe('PROGRAM');
  });

  it('filters audit logs by action type', async () => {
    const creator = await createTestCreator();
    const token = await loginCreator(creator.email, creator.password);

    // Create then update a program
    const createRes = await request
      .post('/api/programs')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Filter Test' });

    await request
      .put(`/api/programs/${createRes.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated' });

    const res = await request
      .get('/api/audit?action=UPDATE')
      .set('Authorization', `Bearer ${token}`);

    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].action).toBe('UPDATE');
  });

  it('isolates audit logs per tenant', async () => {
    const creatorA = await createTestCreator({ email: 'a@test.com' });
    const creatorB = await createTestCreator({ email: 'b@test.com' });
    const tokenA = await loginCreator(creatorA.email, creatorA.password);
    const tokenB = await loginCreator(creatorB.email, creatorB.password);

    await request
      .post('/api/programs')
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ title: "A's Program" });

    await request
      .post('/api/programs')
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ title: "B's Program" });

    const resA = await request
      .get('/api/audit')
      .set('Authorization', `Bearer ${tokenA}`);

    const resB = await request
      .get('/api/audit')
      .set('Authorization', `Bearer ${tokenB}`);

    expect(resA.body.data).toHaveLength(1);
    expect(resB.body.data).toHaveLength(1);
  });
});
