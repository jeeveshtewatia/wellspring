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

describe('CSV Import Module', () => {
  const validCsv =
    'title,description,duration,instructorName,tags\n' +
    'Session One,First session,600,Alice,meditation\n' +
    'Session Two,Second session,900,Alice,yoga';

  it('imports sessions from valid CSV', async () => {
    const creator = await createTestCreator();
    const token = await loginCreator(creator.email, creator.password);
    const program = await createTestProgram(creator.id);

    const res = await request
      .post(`/api/programs/${program.id}/sessions/import`)
      .set('Authorization', `Bearer ${token}`)
      .send({ clientImportId: 'import-001', csvContent: validCsv });

    expect(res.status).toBe(201);
    expect(res.body.totalRows).toBe(2);
    expect(res.body.successRows).toBe(2);
    expect(res.body.failedRows).toBe(0);
  });

  it('returns errors for invalid rows', async () => {
    const creator = await createTestCreator();
    const token = await loginCreator(creator.email, creator.password);
    const program = await createTestProgram(creator.id);

    const csvWithErrors =
      'title,description,duration\n' +
      ',Missing title,600\n' +
      'Valid Session,Good,900\n' +
      'Bad Duration,Oops,notanumber';

    const res = await request
      .post(`/api/programs/${program.id}/sessions/import`)
      .set('Authorization', `Bearer ${token}`)
      .send({ clientImportId: 'import-002', csvContent: csvWithErrors });

    expect(res.status).toBe(201);
    expect(res.body.successRows).toBe(1);
    expect(res.body.failedRows).toBe(2);
    expect(res.body.errors).toHaveLength(2);
  });

  it('idempotent import does not duplicate rows', async () => {
    const creator = await createTestCreator();
    const token = await loginCreator(creator.email, creator.password);
    const program = await createTestProgram(creator.id);

    const res1 = await request
      .post(`/api/programs/${program.id}/sessions/import`)
      .set('Authorization', `Bearer ${token}`)
      .send({ clientImportId: 'idem-001', csvContent: validCsv });

    expect(res1.status).toBe(201);

    // Same clientImportId — should return cached result
    const res2 = await request
      .post(`/api/programs/${program.id}/sessions/import`)
      .set('Authorization', `Bearer ${token}`)
      .send({ clientImportId: 'idem-001', csvContent: validCsv });

    expect(res2.body.batchId).toBe(res1.body.batchId);

    // Verify only 2 sessions exist
    const sessions = await request
      .get(`/api/programs/${program.id}/sessions`)
      .set('Authorization', `Bearer ${token}`);
    expect(sessions.body).toHaveLength(2);
  });

  it('rejects import into another tenants program', async () => {
    const creatorA = await createTestCreator({ email: 'a@test.com' });
    const creatorB = await createTestCreator({ email: 'b@test.com' });
    const tokenB = await loginCreator(creatorB.email, creatorB.password);
    const programA = await createTestProgram(creatorA.id);

    const res = await request
      .post(`/api/programs/${programA.id}/sessions/import`)
      .set('Authorization', `Bearer ${tokenB}`)
      .send({ clientImportId: 'malicious', csvContent: validCsv });

    expect(res.status).toBe(404);
  });
});
